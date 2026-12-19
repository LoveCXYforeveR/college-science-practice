/* D3 大化降权回归：大学化学不在课表。
 *   1) 默认「今日推荐」范围不含大学化学；显式勾上仍可出题
 *   2) 数据一题不删：题库/试卷/题量原样保留
 *   3) 首页：学科进度里大化行弱化标注但保留；今日待复习 / 教练召回不计大化
 * 跑法：node tests/test-demote.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); }
}

(async function () {
  let page = html;
  ["papers_core.js", "papers_extra.js", "knowledge.js", "practice.js"].forEach(f => {
    page = page.replace('<script src="' + f + '"></script>',
      "<script>" + fs.readFileSync(path.join(ROOT, f), "utf8") + "</script>");
  });
  /* 主页面的题库是运行时按需 fetch 的；这里把 bank.js 直接内联，离线也能验证真实题库 */
  const endBody = page.lastIndexOf("</body>");
  page = page.slice(0, endBody) +
    "<script>" + fs.readFileSync(path.join(ROOT, "bank.js"), "utf8") + "</script>" + page.slice(endBody);
  const dom = new JSDOM(page, {
    runScripts: "dangerously", url: "http://localhost:8080/", pretendToBeVisual: true,
    beforeParse(w) {
      w.scrollTo = function () {};
      w.requestAnimationFrame = cb => { cb(0); return 0; };
      if (!w.matchMedia) w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
      w.indexedDB = { open: () => ({}) };
    }
  });
  await new Promise(r => setTimeout(r, 2600));
  const w = dom.window;
  w.eval("buildBankPapers()");

  console.log("\n=== 1. 默认范围不含大学化学 ===");
  ok(w.eval("Array.isArray(DEMOTED_SUBJECTS) && DEMOTED_SUBJECTS.indexOf('大学化学') >= 0"), "降权名单里有大学化学");
  ok(w.eval("smartSubjects === null && smartSubjectOn('大学化学') === false"), "默认全部：大化不出现在推荐范围");
  ok(w.eval("smartSubjectOn('高等数学') && smartSubjectOn('线性代数') && smartSubjectOn('大学物理')"), "课表三科仍在推荐范围");

  console.log("\n=== 2. 今日推荐队列里没有大化 ===");
  const q = JSON.parse(w.eval("JSON.stringify(buildSmartQueue(80).map(function(x){return x.code;}))"));
  const chemInQueue = q.filter(c => w.eval("paperSubject(" + JSON.stringify(c) + ")") === "大学化学");
  ok(q.length > 0, "队列能正常出题", q.length);
  ok(chemInQueue.length === 0, "80 题队列里 0 道大化", chemInQueue);

  console.log("\n=== 3. 显式勾上仍可出题（开关没锁死） ===");
  ok(w.eval("(function(){ smartSubjects=['大学化学']; var r = smartSubjectOn('大学化学') && !smartSubjectOn('高等数学'); smartSubjects=null; return r; })()"),
     "只勾大化 → 只出大化");
  const chemQ = JSON.parse(w.eval(
    "(function(){ smartSubjects=['大学化学']; var r = buildSmartQueue(5); smartSubjects=null; return JSON.stringify(r.map(function(x){return x.code;})); })()"));
  ok(chemQ.length > 0 && chemQ.every(c => w.eval("paperSubject(" + JSON.stringify(c) + ")") === "大学化学"),
     "显式勾大化后队列里全是大化", chemQ);

  console.log("\n=== 4. 数据一题不删 ===");
  const chemPapers = w.eval("paperCodes().filter(function(c){ return paperSubject(c)==='大学化学'; }).length");
  const chemQs = w.eval("(function(){ var n=0; paperCodes().forEach(function(c){ if(paperSubject(c)==='大学化学') n += (PAPERS[c].questions||[]).length; }); return n; })()");
  ok(chemPapers > 0 && chemQs > 0, "大化的卷和题都还在", { chemPapers, chemQs });
  ok(w.eval("typeof ATOM_KB !== 'undefined' && Object.keys(ATOM_KB).some(function(k){ return ATOM_KB[k].subject==='大学化学'; })"),
     "大化的考点还在");

  console.log("\n=== 5. 首页：大化行弱化但保留 ===");
  w.eval("renderHomeSubjects()");
  const rows = w.document.querySelectorAll("#homeSubjects .hsub-row");
  ok(rows.length >= 4, "各学科进度仍是四科", rows.length);
  const chemRow = w.document.querySelector('#homeSubjects .hsub-row[data-subject="大学化学"]');
  ok(!!chemRow && chemRow.classList.contains("is-off"), "大化行带弱化样式 is-off");
  ok(!!chemRow && /不在课表/.test(chemRow.innerHTML), "大化行标注「不在课表」");
  const gsRow = w.document.querySelector('#homeSubjects .hsub-row[data-subject="高等数学"]');
  ok(!!gsRow && !gsRow.classList.contains("is-off"), "课表学科不带弱化样式");

  console.log("\n=== 6. 今日待复习 / 教练召回不计大化 ===");
  const chemCode = w.eval("paperCodes().filter(function(c){ return paperSubject(c)==='大学化学'; })[0]");
  const gsCode = w.eval("paperCodes().filter(function(c){ return paperSubject(c)==='高等数学'; })[0]");
  w.eval("reviewSchedule={}; coachByQid={}; solReview={}; coachRecallSkippedDay=''; smartSubjects=null;");
  w.eval("reviewSchedule[qKey(" + JSON.stringify(chemCode) + ",1)]={dueAt:Date.now()-DAY_MS,stage:0,lapses:0,last:0}");
  w.eval("reviewSchedule[qKey(" + JSON.stringify(gsCode) + ",1)]={dueAt:Date.now()-DAY_MS,stage:0,lapses:0,last:0}");
  ok(w.eval("dueReviewItems().length") === 2, "底层到期表两条都在（数据不动）");
  ok(w.eval("homeDueItems().length") === 1, "首页推荐只算课表学科那一条");
  w.eval("renderReviewStrip()");
  ok(/^1$/.test((w.document.getElementById("reviewDueNum").textContent || "").trim()), "首页待复习数字只算 1", w.document.getElementById("reviewDueNum").textContent);
  const pick = w.eval("JSON.stringify(coachRecallOne())");
  ok(/高等数学/.test(w.eval("paperSubject(" + JSON.stringify(JSON.parse(pick).code) + ")")), "教练召回不会挑中大化", pick);
  w.eval("reviewSchedule={}; coachByQid={}; solReview={};");

  dom.window.close();
  console.log("\n" + (fail ? "✗ 有 " + fail + " 项失败（通过 " + pass + "）" : "✓ 全部通过（通过 " + pass + " 项）") + "\n");
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });
