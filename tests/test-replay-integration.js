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

  console.log("\n" + (fail ? "✗ 有 " + fail + " 项失败" : "✓ 全部通过（通过 " + pass + " 项）") + "\n");
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });
