/* 作答日志的**页面级**集成回归：真实 index.html 里跑 snapshot → saveState →
 * 刷新 → applyState 的完整往返。
 * 跑法：node tests/test_replay_integration.js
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

/* 页面时钟固定在本用例存档所属那一周（2026-11-09 ~ 11-15）的周中。
   原因：旧存档里的历史正确率落在 2026-11-10，一旦这一周滑进「过去 8 周」，
   启动时的 maybeArchiveWeeks() 会补一份周报 → 顺手 saveState() → 把
   logBaseline 提前播种，「v3 尚未迁移」的断言就随日历漂移（2026-11-16 之后必挂）。
   固定时钟，语义才是「从 v3 原样起步」，本用例才与跑测试的日期无关。 */
const FROZEN_NOW = new Date(2026, 10, 12, 10, 0, 0).getTime();
function freezeClock(w) {
  const RealDate = w.Date;
  function FakeDate() {
    if (!new.target) return new RealDate(FROZEN_NOW).toString();
    return arguments.length ? new RealDate(...arguments) : new RealDate(FROZEN_NOW);
  }
  FakeDate.now = () => FROZEN_NOW;
  FakeDate.parse = RealDate.parse;
  FakeDate.UTC = RealDate.UTC;
  FakeDate.prototype = RealDate.prototype;
  w.Date = FakeDate;
}

function common(w) {
  w.scrollTo = function () {};
  w.requestAnimationFrame = cb => { cb(0); return 0; };
  if (!w.matchMedia) w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  w.indexedDB = { open: function () { return {}; } };   // 卡住，逼它只用 localStorage
  freezeClock(w);
}

/* v3 旧存档：有派生状态、有不可重放的用户数据、没有 answerLog */
function oldState() {
  return {
    app: "sd-math-quiz", version: 3,
    answers: { A: { "1": "A", "2": "B" } }, submitted: {}, customPapers: {},
    answerOverrides: {}, diffOverrides: {}, daily: {},
    nickname: "Alex", dailyGoal: 10,
    reviewSchedule: { "A-1": { dueAt: 1800000000000, stage: 2, lapses: 0, last: 1799000000000 } },
    masteredAt: { "A-1": 1799000000000 },
    dailyAcc: { "2026-11-10": { right: 3, judged: 4 } },
    favorites: { "A-2": true },
    notes: { "A-1": "这里总记混" },
    wrongReasons: { "A-2": "concept" },
    currentPaper: "A", currentSubject: "高等数学",
    updatedAt: 1799000000000
  };
}

async function boot(stateText) {
  const dom = new JSDOM(html, {
    runScripts: "dangerously", url: "http://localhost:8080/", pretendToBeVisual: true,
    beforeParse(w) {
      common(w);
      if (stateText) w.localStorage.setItem("sd_math_practice", stateText);
    }
  });
  await wait(2600);
  return dom;
}

(async function () {
  console.log("=== 页面 1：从 v3 旧存档启动 ===");
  const d1 = await boot(JSON.stringify(oldState()));
  const w1 = d1.window;
  ok(w1.eval("stateReady") === true, "stateReady=true");
  ok(w1.eval("answerLog.length") === 0, "v3 存档没有日志，answerLog 为空");
  ok(w1.eval("logBaseline === null"), "v3 存档 logBaseline 为 null（尚未迁移）");
  /* 上面那条断言成立的前提：启动过程不写盘。这里把它锁住，免得以后有人在
     init 里加一次「顺手保存」，又把迁移时机悄悄提前。 */
  ok(w1.localStorage.getItem("sd_math_practice") === JSON.stringify(oldState()),
     "启动过程没有写盘：v3 存档原样留着，等第一次真保存才迁移");
  ok(w1.eval("Object.keys(reviewSchedule).length") === 1, "旧复习排程完整恢复");
  ok(w1.eval("!!masteredAt['A-1']"), "旧「已攻克」标记完整恢复");
  ok(w1.eval("dailyAcc['2026-11-10'].judged") === 4, "旧正确率完整恢复");
  ok(w1.eval("notes['A-1']") === "这里总记混", "不可重放的用户笔记没丢");

  console.log("\n=== 触发一次保存 → v3 迁移到 v4（播种基线） ===");
  w1.eval("saveState()");
  const snap1 = JSON.parse(w1.localStorage.getItem("sd_math_practice"));
  ok(snap1.version === 4, "快照版本升到 4");
  ok(Array.isArray(snap1.answerLog) && snap1.answerLog.length === 0, "answerLog 字段已写入");
  ok(snap1.logBaseline && snap1.logBaseline.reviewSchedule &&
     Object.keys(snap1.logBaseline.reviewSchedule).length === 1,
     "迁移播种：旧派生状态被固化为 logBaseline");
  ok(snap1.logBaseline.dailyAcc["2026-11-10"].judged === 4, "基线里带着历史正确率");
  ok(snap1.notes["A-1"] === "这里总记混", "迁移没有动用户笔记");

  console.log("\n=== 模拟两次判分（走真实判分点的两个动作） ===");
  w1.eval("appendAnswerLog('A', 3, false, 'A_q3'); recordReviewResult('A', 3, false);");
  w1.eval("appendAnswerLog('A', 4, true, 'A_q4'); recordReviewResult('A', 4, true);");
  w1.eval("saveState()");
  const snap2 = JSON.parse(w1.localStorage.getItem("sd_math_practice"));
  ok(snap2.answerLog.length === 2, "两条判分事件进了日志");
  ok(snap2.answerLog[0].qid === "A_q3", "事件带题目稳定 ID");
  const live = {
    reviewSchedule: w1.eval("JSON.stringify(reviewSchedule)"),
    masteredAt: w1.eval("JSON.stringify(masteredAt)"),
    dailyAcc: w1.eval("JSON.stringify(dailyAcc)")
  };
  d1.window.close();

  console.log("\n=== 页面 2：用新快照冷启动（等价于刷新） ===");
  const d2 = await boot(JSON.stringify(snap2));
  const w2 = d2.window;
  ok(w2.eval("stateReady") === true, "新页面 stateReady=true");
  ok(w2.eval("answerLog.length") === 2, "日志被恢复");
  ok(w2.eval("logBaseline !== null"), "基线被恢复");
  ok(w2.eval("JSON.stringify(reviewSchedule)") === live.reviewSchedule,
     "刷新后 reviewSchedule 与刷新前逐字一致（replay 重建）");
  ok(w2.eval("JSON.stringify(masteredAt)") === live.masteredAt,
     "刷新后 masteredAt 逐字一致");
  ok(w2.eval("JSON.stringify(dailyAcc)") === live.dailyAcc,
     "刷新后 dailyAcc 逐字一致");
  ok(w2.eval("notes['A-1']") === "这里总记混", "刷新后用户笔记仍在");
  ok(w2.eval("favorites['A-2'] === true"), "刷新后收藏仍在");
  ok(typeof w2.eval("window.replayDerivedState") === "function",
     "排障入口 replayDerivedState 可用");

  console.log("\n=== 派生状态可从日志独立重建（结构升级免疫） ===");
  const rebuilt = w2.eval("JSON.stringify(window.replayDerivedState().reviewSchedule)");
  ok(rebuilt === live.reviewSchedule,
     "只给 logBaseline + answerLog 就能算出与实时状态完全相同的派生表");

  console.log("\n=== 回归：空日志 + 旧基线，不得冲掉已恢复的派生状态 ===");
  /* 真实踩过的 bug：snapshot() 产出的快照带 answerLog:[] 和旧 logBaseline，
     若无条件用基线重放，会把 applyState 上半段按内容哈希重映射出来的
     复习排程冲掉（test_round3「复习排程按内容重映射」曾因此挂掉）。 */
  const artificial = JSON.parse(JSON.stringify(snap2));
  artificial.answerLog = [];
  artificial.logBaseline = { reviewSchedule: {}, masteredAt: {}, dailyAcc: {} };
  artificial.reviewSchedule = {
    "A-9": { dueAt: 1800000000000, stage: 3, lapses: 0, last: 1799000000000 }
  };
  w2.eval("window.__art = " + JSON.stringify(artificial) + "; applyState(window.__art);");
  ok(w2.eval("!!reviewSchedule['A-9'] && reviewSchedule['A-9'].stage === 3"),
     "空日志时以快照里的派生状态为准，没被空基线冲掉");
  ok(w2.eval("answerLog.length") === 0, "空日志被正确恢复");
  d2.window.close();

  console.log("\n=== 回归（12-19 模拟器验收发现）：题库懒加载前恢复存档，B_* 作答不能丢 ===");
  /* 真实运行时 BANK 是启动 2.6 秒后才加载的：applyState 时 PAPERS 里只有核心卷。
     以前 `if (PAPERS[c])` 会把 B_* 卷的作答直接丢掉 → 刷新后作答消失、下次保存还覆盖旧档。 */
  const d3 = await boot(JSON.stringify(snap2));
  const w3 = d3.window;
  const lazyState = {
    app: "sd-math-quiz", version: 4, nickname: "Alex", dailyGoal: 10,
    answers: { A: { "1": "A" }, B_gs_limit: { "1": "B", "2": "C" } },
    answerLog: [], logBaseline: { reviewSchedule: {}, masteredAt: {}, dailyAcc: {} },
    currentPaper: "A", currentSubject: "高等数学", updatedAt: 1799000000000
  };
  w3.eval("delete PAPERS['B_gs_limit']; allAnswers = {}; deferredAnswers = {};");
  w3.eval("window.__lazy = " + JSON.stringify(lazyState) + "; applyState(window.__lazy);");
  ok(w3.eval("!allAnswers['B_gs_limit']"), "题库未加载时：B_gs_limit 还不进 allAnswers（模拟真实启动时序）");
  ok(w3.eval("deferredAnswers['B_gs_limit'] && deferredAnswers['B_gs_limit']['1'] === 'B'"),
     "被暂存进 deferredAnswers，而不是被丢掉");
  const snapLazy = JSON.parse(w3.eval("JSON.stringify(snapshot())"));
  ok(snapLazy.answers.B_gs_limit && snapLazy.answers.B_gs_limit["2"] === "C",
     "题库未加载时保存快照：暂存的 B_* 作答一起写回去，不会被覆盖");
  w3.eval("saveState()");
  const savedLazy = JSON.parse(w3.localStorage.getItem("sd_math_practice"));
  ok(savedLazy.answers.B_gs_limit && savedLazy.answers.B_gs_limit["1"] === "B",
     "题库未加载时 saveState 落盘也保留 B_* 作答");
  /* 模拟 ensureBank 完成、题库建卷 → buildBankPapers 末尾会调 mergeDeferredAnswers */
  w3.eval("PAPERS['B_gs_limit'] = { subject: '高等数学', label: '函数与极限', bank: true, questions: [{ num: 1, id: 'gs_limit_q1', type: 'single', question: 'x', options: {A:'1',B:'2'}, answer: 'A' }, { num: 2, id: 'gs_limit_q2', type: 'single', question: 'y', options: {A:'1',B:'2'}, answer: 'B' }] };");
  ok(w3.eval("mergeDeferredAnswers() === true"), "题库到位：mergeDeferredAnswers 合并并返回 true");
  ok(w3.eval("allAnswers['B_gs_limit'] && allAnswers['B_gs_limit']['1'] === 'B' && allAnswers['B_gs_limit']['2'] === 'C'"),
     "B_* 作答合并回 allAnswers（刷新后记录恢复）");
  ok(w3.eval("Object.keys(deferredAnswers).length") === 0, "暂存清空（幂等：再调一次返回 false）");
  ok(w3.eval("mergeDeferredAnswers() === false"), "二次调用不重复合并");
  ok(w3.eval("allAnswers['A']['1'] === 'A'"), "核心卷作答同时完好");
  d3.window.close();

  console.log("\n" + (fail ? "✗ 有 " + fail + " 项失败" : "✓ 全部通过（通过 " + pass + " 项）") + "\n");
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });
