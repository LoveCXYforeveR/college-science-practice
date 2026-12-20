/* 性能优化回归（2026-12-20）：单题模式只渲染当前一张卡
 *   1) 541 题的大卷默认单题模式 DOM 里只有 1 张题卡（不再全建再藏）
 *   2) 判分/翻题/翻回来：状态正确、answerLog 不重复记
 *   3) 切到多题模式仍全渲染；goTo 用 class 切换
 *   4) light restore 不写日志
 * 跑法：node tests/test-single-render.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const ROOT = path.resolve(__dirname, "..");
let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
["papers_core.js", "papers_extra.js", "knowledge.js", "practice.js"].forEach(f => {
  html = html.replace('<script src="' + f + '"></script>', "<script>" + fs.readFileSync(path.join(ROOT, f), "utf8") + "</script>");
});
/* index.html 不直接引 bank.js（运行时 2.6s 后懒加载）；测试里追加在 </body> 前，boot 后手动 buildBankPapers() */
const _endBody = html.lastIndexOf("</body>");
html = html.slice(0, _endBody) + "<script>" + fs.readFileSync(path.join(ROOT, "bank.js"), "utf8") + "</script>" + html.slice(_endBody);
let pass = 0, fail = 0;
function ok(c, label, extra) { if (c) { pass++; console.log("  ✓ " + label); } else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); } }
const wait = ms => new Promise(r => setTimeout(r, ms));
(async function () {
  const dom = new JSDOM(html, {
    runScripts: "dangerously", url: "http://localhost:8080/", pretendToBeVisual: true,
    beforeParse(w) {
      w.scrollTo = function () {};
      w.requestAnimationFrame = cb => { cb(0); return 0; };
      if (!w.matchMedia) w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
      w.indexedDB = { open: () => ({}) };
    }
  });
  await wait(2700);
  const w = dom.window;
  w.eval("buildBankPapers()");
  const doc = w.document;
  const cards = () => doc.querySelectorAll("#questionsContainer .question-card");
  console.log("=== 1. 大卷默认单题模式：只渲染当前卡 ===");
  const info = w.eval("(function(){ clearSmart(); bankView='quiz'; curQ=0; singleMode=true; currentPaper='B_gs_limit'; loadPaper('B_gs_limit'); return {n:PAPERS['B_gs_limit'].questions.length, log:answerLog.length}; })()");
  ok(info.n > 400, "B_gs_limit 是大卷（" + info.n + " 题）");
  ok(cards().length === 1 && cards()[0].id === "qcard-1", "DOM 只有当前 1 张题卡（qcard-1）", cards().length);
  ok(doc.querySelectorAll("#questionsContainer .katex").length < 40, "KaTeX 节点不再成百上千", doc.querySelectorAll("#questionsContainer .katex").length);
  ok(/第 1 \/ /.test(doc.getElementById("pager").textContent), "翻页条仍显示 第 1 / N 题");

  console.log("\n=== 2. 判分 / 翻题 / 翻回来 ===");
  const log0 = w.eval("answerLog.length");
  w.eval("selectAnswer(1, 'A')");
  const log1 = w.eval("answerLog.length");
  ok(log1 === log0 + 1, "判分追加 1 条日志（" + log0 + "→" + log1 + "）");
  const st1 = w.eval("(function(){var q=PAPERS['B_gs_limit'].questions[0]; var ua=userAnswers[1]; return {ua:ua, ok:isCorrectAnswer('B_gs_limit',q,ua)};})()");
  ok(!!st1.ua, "作答写入内存", st1);
  ok(cards().length === 1 && cards()[0].classList.contains("answered"), "当前卡标为已答");
  w.eval("goTo(1)");
  ok(cards().length === 1 && cards()[0].id === "qcard-2", "翻到第 2 题 → 渲染 qcard-2");
  ok(w.eval("answerLog.length") === log1, "翻题不重复记日志");
  ok(/第 2 \/ /.test(doc.getElementById("pager").textContent), "翻页条更新 第 2 / N");
  w.eval("goTo(0)");
  ok(cards().length === 1 && cards()[0].id === "qcard-1", "翻回第 1 题");
  ok(cards()[0].classList.contains("answered") && !!doc.querySelector("#questionsContainer .explanation.show"), "翻回来仍显示已答状态与解析（light restore）");
  ok(w.eval("answerLog.length") === log1, "翻回来也不重复记日志");

  console.log("\n=== 3. 多题模式全渲染 + goTo 切 class ===");
  w.eval("singleMode=false; renderQuestions();");
  ok(cards().length === info.n, "多题模式渲染全部 " + info.n + " 张卡", cards().length);
  ok(w.eval("answerLog.length") === log1, "切开重渲染不写日志");
  ok(doc.querySelector("#qcard-1").classList.contains("answered"), "重渲染后已答题仍有作答样式");
  w.eval("goTo(3)");
  ok(cards().length === info.n && doc.querySelector("#qcard-4").classList.contains("current"), "多题模式 goTo 只切 current class");
  ok(w.eval("curQ") === 3, "curQ=3");

  console.log("\n=== 4. light restore 不写日志 / 不删提示进度 ===");
  const before = w.eval("JSON.stringify({log:answerLog.length, hp:hintProgress})");
  w.eval("hintProgress[1]={level:2,stuckAt:'concept',attempts:1}; restoreState(true);");
  ok(w.eval("answerLog.length") === log1, "restoreState(true) 不追加日志");
  ok(w.eval("hintProgress[1] && hintProgress[1].level === 2"), "restoreState(true) 不清提示进度");
  console.log("  （前后对比 " + before.slice(0, 40) + "…）");

  dom.window.close();
  console.log("\n" + (fail ? "✗ 有 " + fail + " 项失败（通过 " + pass + "）" : "✓ 全部通过（通过 " + pass + " 项）"));
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });
