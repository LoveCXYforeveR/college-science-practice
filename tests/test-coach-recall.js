/* 教练层召回回归（大纲 ⑤）。
 * jsdom 加载真实 index.html，在页面上下文里构造 reviewSchedule / coachByQid，
 * 验证：三态优先级、独立稳定不打扰、每天只一条、错太多次改问讲解、
 *       跳过当天不再提、首页真的渲染出召回条。
 * 跑法：node tests/test-coach-recall.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.resolve(__dirname, "..");
let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
["papers_core.js", "papers_extra.js", "knowledge.js", "practice.js", "solutions.js"]
  .forEach(f => {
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
    w.scrollTo = () => {};
    w.requestAnimationFrame = cb => { cb(0); return 0; };
    if (!w.matchMedia) w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  }
});
const w = dom.window;

setTimeout(() => {
  try {
    /* 工具：把某题设为"已到期"，并给一段历史 mode */
    const setup = (code, num, modes, opt) => {
      const o = opt || {};
      w.eval(`(function(){
        var code=${JSON.stringify(code)}, num=${num};
        var p=PAPERS[code]; var q=p.questions.filter(function(x){return x.num===num})[0];
        reviewSchedule[qKey(code,num)]={dueAt:Date.now()-${o.overdueDays || 1}*DAY_MS,stage:${o.stage || 0},lapses:${o.lapses || 0},last:0};
        var ck = (q && q.id) ? q.id : (code + "-" + num);
        coachByQid[ck]={modes:${JSON.stringify(modes)},events:[],last:${JSON.stringify(modes[modes.length - 1] || "")},at:Date.now()};
      })()`);
    };
    const firstQ = () => {
      const code = w.eval("currentPaper");
      const num = w.eval("(PAPERS[currentPaper]&&PAPERS[currentPaper].questions[0]||{}).num||1");
      const id = w.eval(`(function(){var p=PAPERS[${JSON.stringify(code)}];var q=p.questions.filter(function(x){return x.num===${num}})[0];return q&&q.id||""})()`);
      return { code, num, id };
    };
    /* 清空所有到期，保证每个用例互不影响 */
    const reset = () => w.eval("reviewSchedule={}; coachByQid={}; coachRecallSkippedDay='';");

    console.log("\n=== 1. 无到期 → 不打扰 ===");
    {
      reset();
      ok(w.eval("coachRecallOne()") === null, "没有到期项 → null（不硬造一条）");
    }

    console.log("\n=== 2. 三态优先级：看过答案/没做对 > 提示后 > 独立 ===");
    {
      reset();
      const q = firstQ();
      setup(q.code, q.num, ["independent"]);
      const indep = JSON.parse(w.eval("JSON.stringify(coachRecallOne())"));
      ok(indep && indep.mode === "independent", "只有独立记录时选它", indep && indep.mode);
      ok(/应该还记得|回头看一眼/.test(indep.text), "独立到期用平淡口吻", indep.text);

      reset();
      setup(q.code, q.num, ["revealed"]);
      const rev = JSON.parse(w.eval("JSON.stringify(coachRecallOne())"));
      ok(rev.mode === "revealed", "看过答案被识别");
      ok(/看了答案才过/.test(rev.text), "看过答案的文案点明这一点", rev.text);
      ok(rev.score > indep.score, "看过答案优先级高于普通到期", { rev: rev.score, indep: indep.score });

      reset();
      setup(q.code, q.num, ["hinted"]);
      const hin = JSON.parse(w.eval("JSON.stringify(coachRecallOne())"));
      ok(hin.mode === "hinted" && /借了点提示/.test(hin.text), "提示后做对的文案", hin.text);
      ok(hin.score < rev.score, "提示后优先级低于看答案", { hin: hin.score, rev: rev.score });
    }

    console.log("\n=== 3. 独立稳定的不打扰（连续3次独立且间隔已高） ===");
    {
      reset();
      const q = firstQ();
      setup(q.code, q.num, ["independent", "independent", "independent"], { stage: 3 });
      ok(w.eval("coachRecallOne()") === null, "连续三次独立且 stage>=3 → 今天不喊它");
      /* 同样三次独立但 stage 低 → 仍然该喊 */
      reset();
      setup(q.code, q.num, ["independent", "independent", "independent"], { stage: 1 });
      const low = JSON.parse(w.eval("JSON.stringify(coachRecallOne())"));
      ok(!!low, "间隔还低时仍然提醒", low && low.mode);
    }

    console.log("\n=== 4. 反复错 → 改问要不要看讲解 ===");
    {
      reset();
      const q = firstQ();
      setup(q.code, q.num, ["failed"], { lapses: 3 });
      const bad = JSON.parse(w.eval("JSON.stringify(coachRecallOne())"));
      ok(bad.needExplain === true, "连错≥3 标记 needExplain", bad.lapses);
      ok(/讲解/.test(bad.text), "文案改成问要不要看讲解", bad.text);
      ok(!/该复习/.test(bad.text), "不用「该复习了」这种审判语气");
    }

    console.log("\n=== 5. 每天只推一条（不是全部） ===");
    {
      reset();
      const code = w.eval("currentPaper");
      const nums = w.eval(`(PAPERS[${JSON.stringify(code)}].questions||[]).slice(0,5).map(function(x){return x.num})`);
      nums.forEach(n => setup(code, n, ["failed"], { lapses: 1 }));
      const picked = JSON.parse(w.eval("JSON.stringify(coachRecallOne())"));
      ok(picked && typeof picked.num === "number", "只返回单个对象（一条）");
      ok(w.eval("dueReviewItems().length") >= 5, "但到期项确实有 5 条以上", w.eval("dueReviewItems().length"));
      ok(w.eval("Array.isArray(coachRecallOne())") === false, "返回值不是数组（不批量推）");
    }

    console.log("\n=== 6. 首页真的渲染出召回条 ===");
    {
      reset();
      const q = firstQ();
      setup(q.code, q.num, ["revealed"]);
      w.eval("renderReviewStrip()");
      const el = w.document.getElementById("coachRecall");
      ok(el && !el.hidden, "召回容器可见");
      ok(/今天先看这一道/.test(el.innerHTML), "有「今天先看这一道」标题");
      ok(/data-coach-recall/.test(el.innerHTML), "有「就看这道」按钮");
      ok(/data-coach-skip/.test(el.innerHTML), "有「今天先不看了」");
      ok(/看了答案才过/.test(el.innerHTML), "文案真的渲染出来");
    }

    console.log("\n=== 7. 跳过当天不再提 ===");
    {
      w.eval("coachRecallSkip()");
      const el = w.document.getElementById("coachRecall");
      ok(el.hidden === true, "点过「今天先不看了」→ 当天隐藏");
      ok(w.eval("coachRecallSkippedDay") !== "", "记住了今天是哪天跳过的");
      /* 不惩罚：到期项本身不动 */
      ok(w.eval("dueReviewItems().length") > 0, "跳过不扣分、不改到期状态");
    }

    console.log("\n=== 8. 「就看这道」真的切到那道题 ===");
    {
      reset();
      const q = firstQ();
      setup(q.code, q.num, ["revealed"]);
      w.eval("coachRecallGo(" + JSON.stringify(q.code) + "," + q.num + ")");
      ok(w.eval("currentPaper") === q.code, "当前卷切到该题所在卷", w.eval("currentPaper"));
      ok(w.eval("smartActive") === true, "进入练习态");
      const qlen = w.eval("smartQueue.length");
      ok(qlen === 1, "队列只有这一道（不铺开一整队）", qlen);
      ok(w.eval("smartQueue[0].num") === q.num, "队列里正是被喊的那道");
      /* 不存在的卷：不崩、不跳 */
      const before = w.eval("currentPaper");
      w.eval('coachRecallGo("B_nonexist", 1)');
      ok(w.eval("currentPaper") === before, "卷不存在时原地不动，不崩");
    }

    console.log("\n=== 9. 空/脏数据不崩 ===");
    {
      reset();
      const q = firstQ();
      setup(q.code, q.num, []);
      ok(w.eval("coachRecallOne() !== undefined"), "无 coach 记录也能返回对象或 null，不抛错");
      reset();
      w.eval("reviewSchedule={'B_nonexist-1':{dueAt:1,stage:0,lapses:0,last:0}}");
      ok(w.eval("coachRecallOne()") === null, "指向不存在的卷 → null，不崩");
    }

  } catch (e) {
    fail++;
    console.log("  ✗ 运行异常: " + e.message);
    console.log(e.stack.split("\n").slice(0, 4).join("\n"));
  }

  console.log("\n" + (fail === 0 ? "✓ 全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败"));
  process.exit(fail === 0 ? 0 : 1);
}, 2000);
