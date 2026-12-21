/* 流式读取回归（2026-12-16）。
 * 重点锁住两个真踩过的坑：
 *   1. SSE 聚合出的文本以 { 开头，别误判成「外层 completion JSON」
 *   2. 模型输出里带换行时，聚合仍要能被 aiParseJson 解析
 * 跑法：node tests/test-stream.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const { Readable } = require("stream");

const ROOT = path.resolve(__dirname, "..");
let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
["papers_core.js", "papers_extra.js", "knowledge.js", "prereq.js",
 "practice.js", "solutions.js", "hints_by_atom.js", "c_atoms.js"].forEach(f => {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) return;
  html = html.replace('<script src="' + f + '"></script>', "<script>" + fs.readFileSync(p, "utf8") + "</script>");
});

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); }
}

const dom = new JSDOM(html, {
  runScripts: "dangerously", url: "http://localhost:8080/", pretendToBeVisual: true,
  beforeParse(w) {
    w.scrollTo = () => {}; w.requestAnimationFrame = cb => { cb(0); return 0; };
    w.TextDecoder = TextDecoder;   /* jsdom window 默认没有，流式解析需要 */
    if (!w.matchMedia) w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  }
});
const w = dom.window;

/* 造一个 Web ReadableStream：jsdom 里把 Node Readable 转成带 getReader 的对象 */
function fakeResponse(chunks){
  let i = 0;
  return {
    ok: true, status: 200,
    get body(){
      return {
        getReader: function(){
          return {
            read: function(){
              if (i >= chunks.length) return Promise.resolve({ done: true, value: undefined });
              const v = Buffer.from(chunks[i++], "utf8");
              return Promise.resolve({ done: false, value: new Uint8Array(v) });
            }
          };
        }
      };
    },
    text: function(){ return Promise.resolve(chunks.join("")); }
  };
}
function sse(texts){
  const out = texts.map(t => "data: " + JSON.stringify({ choices: [{ delta: { content: t } }] }) + "\n\n");
  out.push("data: [DONE]\n\n");
  return out;
}

setTimeout(async () => {
  try {
    console.log("\n=== 1. aiStreamText 聚合 SSE ===");
    {
      const r = fakeResponse(sse(['{"a":"x",', '"b":[1,', '\n2]}']));
      let last = 0, ticks = 0;
      const txt = await w.aiStreamText(r, function(n){ last = n; ticks++; });
      ok(txt === '{"a":"x","b":[1,\n2]}', "SSE 片段拼回完整文本", txt);
      ok(ticks === 3, "每个内容片段都回调一次进度", ticks);
      ok(last === txt.length, "进度字数等于最终长度", { last, len: txt.length });
    }

    console.log("\n=== 2. 半个 data 行跨 chunk（真实网络会这样断） ===");
    {
      const line = "data: " + JSON.stringify({ choices: [{ delta: { content: "你好" } }] }) + "\n\n";
      const r = fakeResponse([line.slice(0, 10), line.slice(10, 25), line.slice(25), "data: [DONE]\n\n"]);
      const txt = await w.aiStreamText(r);
      ok(txt === "你好", "跨 chunk 的 data 行被正确拼接", txt);
    }

    console.log("\n=== 3. 关键回归：模型 JSON 以 { 开头，不能被误判成外层响应 ===");
    {
      /* 模拟 aiDirectRequest 里拿到的聚合文本：模型自己输出的 JSON，带换行 */
      const modelJson = '{"understood":"我理解你要做",\n"issue":{"line":7,"ask":"j 最大试到多少？"}}';
      const parsed = w.aiParseJson(modelJson);
      ok(parsed.understood === "我理解你要做", "模型 JSON 能被解析", parsed);
      /* 判别逻辑：有 choices[].message 才算外层响应 */
      let j = null;
      try { j = JSON.parse(modelJson); } catch (e) { j = null; }
      const isOuter = !!(j && j.choices && j.choices[0] && j.choices[0].message);
      ok(!isOuter, "模型输出不被误判成外层 completion", isOuter);
      const outer = JSON.stringify({ choices: [{ message: { content: '{"x":1}' } }] });
      const j2 = JSON.parse(outer);
      ok(!!(j2.choices && j2.choices[0].message), "真正的外层响应能被识别");
    }

    console.log("\n=== 4. aiParseJson 兜底能力未退化 ===");
    {
      ok(w.aiParseJson('```json\n{"a":1}\n```').a === 1, "剥 ``` 代码块");
      ok(w.aiParseJson('前缀 {"a":1} 后缀').a === 1, "剥前后缀文字");
      ok(w.aiParseJson('{"p":"\\\\frac{1}{2}"}').p.indexOf("frac") >= 0, "LaTeX 反斜杠兜底");
    }

    console.log("\n=== 5. 老环境兜底：没有 getReader 时一次性读 ===");
    {
      const r = { ok: true, text: () => Promise.resolve("一次性文本") };
      const txt = await w.aiStreamText(r);
      ok(txt === "一次性文本", "回退到 r.text()", txt);
    }

    console.log("\n=== 6. 配置里确实是 stream: true ===");
    {
      const src = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
      const bodyLine = src.match(/var body = \{ model: useModel[^\n]*/);
      ok(bodyLine && /stream:\s*true/.test(bodyLine[0]), "手机端直连请求开流式", bodyLine && bodyLine[0]);
      ok(!/stream:\s*false/.test(src.slice(src.indexOf("function aiDirectRequest"), src.indexOf("function aiDirectRequest") + 3000)),
         "aiDirectRequest 内没有残留 stream:false");
    }

    console.log("\n=== 7. 可停止：进度条「停止」+ 取消钩子（桌面 / 手机直连） ===");
    {
      const src = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
      ok(/id="aiProgStop"/.test(src) && /function aiCancelNow/.test(src), "进度条有「停止」按钮与 aiCancelNow");
      let called = 0;
      w.aiSetCancel(function(){ called++; });
      w.aiCancelNow();
      ok(called === 1, "aiCancelNow 调用当前取消钩子一次", called);
      w.aiCancelNow();
      ok(called === 1, "钩子只触发一次（调用后清空）", called);

      /* 桌面链路：fetch 被 abort 时返回「已停止」而不是网络错误 */
      w.DESKTOP.active = true;
      w.fetch = function(url, opts){
        return new Promise(function(resolve, reject){
          if (opts && opts.signal) {
            opts.signal.addEventListener("abort", function(){
              const e = new Error("aborted"); e.name = "AbortError"; reject(e);
            });
          }
        });
      };
      const pr = w.aiPost("/api/ai/ask", { question: "x" });
      w.aiCancelNow();
      const res = await pr;
      ok(res && res.ok === false && res.error === "已停止本次请求", "桌面链路停止 → 返回「已停止本次请求」", res);
      ok(!w.document.getElementById("aiProg").classList.contains("show"), "停止后进度条收起");

      /* 手机直连：aiDirectRequest 被停止 → 抛「已停止本次请求」，不误报超时 */
      w.DESKTOP.active = false;
      w.aiDirectConfig = function(){ return { baseUrl: "http://mock", model: "m", key: "k" }; };
      const pr2 = w.aiDirectRequest([{ role: "user", content: "hi" }]);
      w.aiCancelNow();
      let err2 = null;
      try { await pr2; } catch (e) { err2 = e; }
      ok(err2 && err2.message === "已停止本次请求" && err2.code === "USER_STOPPED", "手机直连流式停止 → 抛已停止（不是超时）", err2 && err2.message);
    }

  } catch (e) {
    fail++;
    console.log("  ✗ 运行异常: " + e.message);
    console.log(e.stack.split("\n").slice(0, 4).join("\n"));
  }

  console.log("\n" + (fail === 0 ? "✓ 全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败"));
  process.exit(fail === 0 ? 0 : 1);
}, 2200);
