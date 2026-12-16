/* 联网搜索回归（2026-12-16）。
 * 锁住：
 *   1. shouldWebSearch 只在需要时触发（概念/来源/时效/明说），解题步骤不触发
 *   2. webSearch 调 DeepSeek Search API 并解析成 {title,url,summary}
 *   3. 搜索失败/无 Key 静默降级，不影响正常回答
 *   4. ask 流程：触发时带参考资料+来源，不触发时不搜
 * 跑法：node tests/test-search.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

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

/* 可控的 fetch mock：记录请求，按需返回 */
let fetchCalls = [];
let fetchImpl = null;
function mockFetch(url, opts){
  fetchCalls.push({ url: String(url), opts: opts || {} });
  return fetchImpl ? fetchImpl(url, opts) : Promise.resolve({
    ok: true, status: 200, text: () => Promise.resolve(""), json: () => Promise.resolve({})
  });
}

const dom = new JSDOM(html, {
  runScripts: "dangerously", url: "http://localhost:8080/", pretendToBeVisual: true,
  beforeParse(w) {
    w.scrollTo = () => {}; w.requestAnimationFrame = cb => { cb(0); return 0; };
    w.TextDecoder = TextDecoder;
    w.fetch = mockFetch;
    if (!w.matchMedia) w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  }
});
const w = dom.window;

setTimeout(async () => {
  try {
    console.log("\n=== 1. 触发判定 shouldWebSearch ===");
    {
      const f = w.shouldWebSearch;
      ok(f("傅里叶级数是什么") === true, "问概念 → 触发");
      ok(f("拉普拉斯变换的定义") === true, "问定义 → 触发");
      ok(f("这个公式哪来的") === true, "问来源 → 触发");
      ok(f("2026年最新的教材版本") === true, "问时效 → 触发");
      ok(f("帮我搜一下费马引理") === true, "明说搜一下 → 触发");
      ok(f("这一步为什么可以等价替换") === false, "问解题步骤 → 不触发");
      ok(f("为什么想到用洛必达") === false, "问思路 → 不触发");
      ok(f("怎么算这个积分") === false, "问怎么算 → 不触发");
      ok(f("嗯") === false, "太短 → 不触发");
      ok(f("") === false, "空 → 不触发");
    }

    console.log("\n=== 2. webSearch 解析与参数 ===");
    {
      w.localStorage.setItem("sd_ai_direct_v1", JSON.stringify({
        baseUrl: "https://api.deepseek.com/v1", model: "deepseek-chat", visionModel: "deepseek-chat", key: "test-key"
      }));
      fetchCalls = [];
      fetchImpl = (url, opts) => {
        if (String(url).indexOf("/tools/search") >= 0) {
          return Promise.resolve({
            ok: true, status: 200,
            json: () => Promise.resolve({ results: [
              { title: "傅里叶级数 - 百科", url: "https://example.com/a", summary: "很长的摘要" },
              { title: "傅里叶级数 - 教程", url: "https://example.com/b", snippet: "短摘要" }
            ] })
          });
        }
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) });
      };
      const res = await w.webSearch("傅里叶级数是什么", 3);
      ok(res.length === 2, "解析出 2 条结果", res.length);
      ok(res[0].title === "傅里叶级数 - 百科" && res[0].url === "https://example.com/a", "字段正确", res[0]);
      ok(res[1].summary === "短摘要", "snippet 兜底 summary", res[1]);
      const call = fetchCalls.filter(c => c.url.indexOf("/tools/search") >= 0)[0];
      ok(!!call, "调了 Search API");
      const body = JSON.parse(call.opts.body);
      ok(body.query === "傅里叶级数是什么" && body.count === 3, "请求体正确", body);
      ok(/Bearer test-key/.test(call.opts.headers.Authorization) || /Bearer/.test(call.opts.headers.Authorization), "带 Authorization");
      ok(call.url === "https://api.deepseek.com/v1/tools/search", "端点正确", call.url);
    }

    console.log("\n=== 3. 失败降级 ===");
    {
      fetchImpl = () => Promise.reject(new Error("network down"));
      const r1 = await w.webSearch("测试", 3);
      ok(Array.isArray(r1) && r1.length === 0, "网络异常 → 返回空数组（不抛错）", r1);
      fetchImpl = () => Promise.resolve({ ok: false, status: 429, json: () => Promise.resolve({}) });
      const r2 = await w.webSearch("测试", 3);
      ok(Array.isArray(r2) && r2.length === 0, "429 → 返回空数组", r2);
      fetchImpl = null;
    }

    console.log("\n=== 4. ask 流程：触发时带参考资料 + 来源 ===");
    {
      fetchCalls = [];
      let seenBody = null;
      fetchImpl = (url, opts) => {
        if (String(url).indexOf("/tools/search") >= 0) {
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ results: [
            { title: "百科条目", url: "https://example.com/wiki", summary: "傅里叶级数是一种展开" }
          ] }) });
        }
        if (String(url).indexOf("/chat/completions") >= 0) {
          seenBody = JSON.parse(opts.body);
          return Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify({
            choices: [{ message: { content: '{"answer":"据联网资料，傅里叶级数是一种展开。"}' } }]
          })) });
        }
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) });
      };
      const out = await w.aiDirect("ask", { question: "傅里叶级数是什么", subject: "高等数学" });
      ok(out && /傅里叶级数/.test(out.answer), "回答正常", out && out.answer);
      ok(Array.isArray(out.sources) && out.sources.length === 1, "返回 sources", out.sources);
      ok(out.sources[0].url === "https://example.com/wiki", "来源 url 正确", out.sources[0]);
      const userMsg = seenBody.messages[seenBody.messages.length - 1].content;
      ok(/参考资料（来自联网搜索/.test(userMsg), "参考资料拼进 prompt", userMsg.slice(0, 50));
      ok(/example\.com\/wiki/.test(userMsg), "链接在参考资料里");
      ok(/不要冒充自己的知识/.test(userMsg), "要求标明来自联网资料");
    }

    console.log("\n=== 5. ask 流程：不触发时不搜（省调用、不污染） ===");
    {
      fetchCalls = [];
      fetchImpl = (url, opts) => {
        if (String(url).indexOf("/chat/completions") >= 0) {
          return Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify({
            choices: [{ message: { content: '{"answer":"因为这里用了等价无穷小。"}' } }]
          })) });
        }
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ results: [] }) });
      };
      const out = await w.aiDirect("ask", { question: "这一步为什么可以等价替换", subject: "高等数学" });
      ok(out && /等价无穷小/.test(out.answer), "回答正常");
      ok(fetchCalls.filter(c => c.url.indexOf("/tools/search") >= 0).length === 0, "没有调搜索", fetchCalls.length);
      ok(Array.isArray(out.sources) && out.sources.length === 0, "sources 为空数组");
    }

  } catch (e) {
    fail++;
    console.log("  ✗ 运行异常: " + e.message);
    console.log(e.stack.split("\n").slice(0, 4).join("\n"));
  }

  console.log("\n" + (fail === 0 ? "✓ 全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败"));
  process.exit(fail === 0 ? 0 : 1);
}, 2200);
