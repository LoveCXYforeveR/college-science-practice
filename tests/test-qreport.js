/* 题目反馈（「这题有问题」）的页面级验收：
   真实 index.html 里标记 → 存档 → 恢复 → 导出清单 的完整往返。
   跑法：node tests/test-qreport.js

   注意：jsdom 里 bank.json 加载不到（fetch 失败），PAPERS 只有内置的 5 套固定卷。
   所以 qid 解析用一张合成的卷来验，别依赖题库。
*/
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const DIR = path.resolve(__dirname, "..");

let html = fs.readFileSync(path.join(DIR, "index.html"), "utf8");
["papers_core.js", "papers_extra.js", "bank.js", "knowledge.js", "practice.js"].forEach(f => {
  html = html.replace('<script src="' + f + '"></script>',
    "<script>" + fs.readFileSync(path.join(DIR, f), "utf8") + "</script>");
});

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); }
}
const wait = ms => new Promise(r => setTimeout(r, ms));

(async function () {
  const dom = new JSDOM(html, {
    runScripts: "dangerously", url: "http://localhost:8080/", pretendToBeVisual: true,
    beforeParse(w) {
      w.scrollTo = function () {};
      w.requestAnimationFrame = cb => { cb(0); return 0; };
      if (!w.matchMedia) w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
      w.indexedDB = { open: function () { return {}; } };   // 卡住，逼它只用 localStorage
    }
  });
  const w = dom.window;
  await wait(1200);

  const code = w.paperCodes()[0];
  const paper = w.PAPERS[code];
  const q = paper.questions[0];
  const num = q.num;
  const key = code + "-" + num;

  console.log("=== 初始状态 ===");
  ok(typeof w.eval("qReports") === "object", "qReports 已初始化");
  ok(Object.keys(w.eval("qReports")).length === 0, "开工时没有反馈");

  console.log("\n=== 标记「答案错」 ===");
  w.setQuestionReport(code, num, "answer");
  ok(w.eval("qReports")[key] && w.eval("qReports")[key].r === "answer", "反馈落进 qReports");
  ok(w.eval("qReports")[key].at > 0, "带时间戳");

  console.log("\n=== 卡片底部同一行里能看见 ===");
  const row = w.renderNoteRow(code, num);
  ok(/data-report="/.test(row), "有「题目有问题」按钮");
  ok(/已报：答案错/.test(row), "报过之后按钮直接显示结论");
  ok(/data-note="/.test(row), "笔记入口还在同一行（没有把原功能挤掉）");
  ok(/class="q-acts"/.test(row), "两个动作共用一个动作行");

  console.log("\n=== 改口 / 撤销 ===");
  w.setQuestionReport(code, num, "solution");
  ok(w.eval("qReports")[key].r === "solution", "换个原因会覆盖");
  w.setQuestionReport(code, num, "solution");
  ok(w.eval("qReports")[key] === undefined, "同原因再点一次就撤销");

  console.log("\n=== 存档 → 恢复 ===");
  w.setQuestionReport(code, num, "stem");
  const snap = JSON.parse(JSON.stringify(w.snapshot()));
  ok(snap.qReports && snap.qReports[key], "快照里带着反馈（「导出记录」会一起带上）");
  snap.qReports["ZZZ-9"] = { r: "blank", at: 1 };        // 题库里已没有的题
  snap.qReports["BAD-1"] = { r: "不存在的类型", at: 1 };  // 脏数据
  w.applyState(snap);
  const restored = w.eval("qReports");
  ok(restored[key] && restored[key].r === "stem", "合法反馈被恢复");
  ok(restored["BAD-1"] === undefined, "非法原因被丢掉，不进列表");
  ok(!!restored["ZZZ-9"], "题库里已没有的题也保留反馈，不静默丢");

  console.log("\n=== 导出清单（含 qid 定位）===");
  // 合成一张带 id 的卷：验证 qid 能解析出来
  w.eval("PAPERS['__T'] = {id:'__T', label:'测试卷', questions:[{num:1, id:'__T_q1', question:'已知 $x^2+1=0$，求解。'}]};");
  w.setQuestionReport("__T", 1, "answer");
  let captured = null;
  w.saveTextFile = function (name, mime, text) { captured = { name: name, mime: mime, text: text }; };
  w.exportReportsFile();
  ok(!!captured, "导出被触发");
  ok(/^题目反馈-\d{8}\.txt$/.test(captured.name), "文件名带日期", captured && captured.name);
  ok(captured.mime === "text/plain", "以纯文本导出（能直接粘给我）");
  ok(/题目反馈清单 · 共 3 条/.test(captured.text), "标题带条数", captured.text.slice(0, 40));
  ok(captured.text.indexOf("__T_q1") >= 0, "带 id 的题输出了 qid");
  ok(/题干错/.test(captured.text), "原因出现在清单里");
  ok(/题库里已找不到这道题/.test(captured.text), "失效旧题标注出来而不是崩掉");
  ok(/测试卷 1/.test(captured.text), "带卷名与题号，人能对上");

  console.log("\n=== 「我的」里那一行 ===");
  w.refreshReportHint();
  const hint = w.document.getElementById("pmReportHint");
  const btn = w.document.getElementById("pmReportExport");
  ok(hint && hint.style.display !== "none", "有反馈时提示行出现");
  ok(/题目反馈 3 条/.test(btn.textContent), "按钮上带条数", btn.textContent);
  w.eval("qReports = {}");
  w.refreshReportHint();
  ok(hint.style.display === "none", "没有反馈时整行收起，不占地方");

  w.close();
  console.log("\n" + (fail ? "✗ 有 " + fail + " 项失败" : "✓ 全部通过（通过 " + pass + " 项）"));
  process.exitCode = fail ? 1 : 0;
})().catch((e) => {
  console.log("✗ 加载失败：" + (e && e.stack || e.message));
  process.exitCode = 1;
});
