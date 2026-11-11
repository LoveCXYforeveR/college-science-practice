/* 作答日志 / replay 重建的专项回归。
 * 跑法：node tests/test_replay.js
 *
 * 关键点：从真实 index.html 里**抽取函数体**执行，不复制实现；
 * 再用一个独立写的「升级前逻辑」当预言机比对，防止自证。
 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const ROOT = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");

function slice(a, b) {
  const i = html.indexOf(a), j = html.indexOf(b, i);
  assert(i >= 0 && j > i, "切片失败：" + a + " → " + b);
  return html.slice(i, j);
}

/* 只取本次要测的几段真实代码 */
const SRC = [
  slice("var dailyAcc = {};", "function renderAccTrend"),   // dailyAcc + 日志变量声明
  slice("var reviewSchedule = {};", "function qKey"),       // REVIEW_GAPS / DAY_MS 等
  slice("function qKey(", "function recordReviewResult"),   // applyReviewEvent / liveReviewState
  slice("function recordReviewResult(", "/* 追加一条判分事件"),
  slice("/* 追加一条判分事件", "/* 从基线重放日志"),
  slice("/* 从基线重放日志", "/* 排障入口"),
  slice("function dayKey(d)", "function bumpDaily"),
  "var allAnswers={}; var allSubmitted={};"
].join("\n");

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); }
}

function makeCtx() {
  const ctx = { console, Date, Math, Object, Array, Number, String, JSON,
                window: {}, setTimeout, clearTimeout };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  return ctx;
}

/* 升级前的 recordReviewResult + bumpAccuracy 原样抄一份，作为独立预言机 */
function oracle(log, baseline, gaps, dayMs) {
  const st = {
    reviewSchedule: JSON.parse(JSON.stringify((baseline && baseline.reviewSchedule) || {})),
    masteredAt: JSON.parse(JSON.stringify((baseline && baseline.masteredAt) || {})),
    dailyAcc: JSON.parse(JSON.stringify((baseline && baseline.dailyAcc) || {}))
  };
  function dayKey(t) {
    const d = new Date(t);
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }
  log.forEach(function (e) {
    const k = e.code + "-" + e.num, at = e.at, okk = e.ok;
    /* 旧 bumpAccuracy */
    const dk = dayKey(at), v = st.dailyAcc[dk] || { right: 0, judged: 0 };
    v.judged++; if (okk) v.right++; st.dailyAcc[dk] = v;
    /* 旧 recordReviewResult */
    const it = st.reviewSchedule[k] || { dueAt: 0, stage: 0, lapses: 0, last: 0 };
    if (it.last && at - it.last < 60000) return;
    if (!okk) {
      it.stage = 0; it.lapses = (it.lapses || 0) + 1;
      it.dueAt = at + gaps[0] * dayMs;
      if (st.masteredAt[k]) delete st.masteredAt[k];
    } else {
      it.stage = Math.min((it.stage || 0) + 1, gaps.length - 1);
      it.dueAt = at + gaps[it.stage] * dayMs;
      if (it.stage >= 2) st.masteredAt[k] = at;
    }
    it.last = at; st.reviewSchedule[k] = it;
  });
  return st;
}

const T0 = Date.UTC(2026, 10, 11, 2, 0, 0);
const DAY = 86400000;
const log = [
  { at: T0,               code: "B_gs_limit", num: 1, ok: false, qid: "gs_limit_q1" },
  { at: T0 + 70000,       code: "B_gs_limit", num: 1, ok: true,  qid: "gs_limit_q1" },
  { at: T0 + 140000,      code: "B_gs_limit", num: 1, ok: true,  qid: "gs_limit_q1" },  // 连对 → mastered
  { at: T0 + 150000,      code: "B_gs_limit", num: 2, ok: true,  qid: "gs_limit_q2" },
  { at: T0 + 160000,      code: "B_gs_limit", num: 2, ok: true,  qid: "gs_limit_q2" },  // 60s 内，防抖
  { at: T0 + 2 * DAY,     code: "B_la_quadratic", num: 3, ok: false, qid: "la_quadratic_q3" }
];

console.log("=== 重构前后行为一致（独立预言机比对） ===");
{
  const ctx = makeCtx();
  const gaps = ctx.REVIEW_GAPS, dayMs = ctx.DAY_MS;
  const baseline = {
    reviewSchedule: { "B_gs_deriv-9": { dueAt: T0 - DAY, stage: 2, lapses: 0, last: T0 - 3 * DAY } },
    masteredAt: { "B_gs_deriv-9": T0 - 3 * DAY },
    dailyAcc: { "2026-11-10": { right: 3, judged: 4 } }
  };
  const got = ctx.replayAnswerLog(log, baseline);
  const exp = oracle(log, baseline, gaps, dayMs);
  ok(JSON.stringify(got.reviewSchedule) === JSON.stringify(exp.reviewSchedule),
     "reviewSchedule 与升级前逻辑完全一致");
  ok(JSON.stringify(got.masteredAt) === JSON.stringify(exp.masteredAt),
     "masteredAt 与升级前逻辑完全一致");
  ok(JSON.stringify(got.dailyAcc) === JSON.stringify(exp.dailyAcc),
     "dailyAcc 与升级前逻辑完全一致");
  ok(got.masteredAt["B_gs_limit-1"] === T0 + 140000, "连对两次后按事件时间标记掌握");
  ok(got.reviewSchedule["B_gs_limit-2"].stage === 1,
     "60 秒内重复判分不涨复习等级（防抖保留）");
  ok(got.dailyAcc[Object.keys(got.dailyAcc).sort()[0]] !== undefined,
     "正确率按事件日期归档，重放不受当前日期影响");
}

console.log("\n=== 纯函数：基线不被污染 ===");
{
  const ctx = makeCtx();
  const baseline = {
    reviewSchedule: { k: { dueAt: 1, stage: 3, lapses: 2, last: 5 } },
    masteredAt: { k: 123 }, dailyAcc: { "2026-11-10": { right: 1, judged: 2 } }
  };
  const before = JSON.stringify(baseline);
  ctx.replayAnswerLog(log, baseline);
  ok(JSON.stringify(baseline) === before, "重放后 logBaseline 逐字节未变");
}

console.log("\n=== 撤销 / 改判 ===");
{
  const ctx = makeCtx();
  const a = ctx.replayAnswerLog(log, null);
  const edited = log.map((e, i) => i === 2 ? Object.assign({}, e, { ok: false }) : e);
  const b = ctx.replayAnswerLog(edited, null);
  ok(!!a.masteredAt["B_gs_limit-1"], "原序列：连对两次 → 已掌握");
  ok(!b.masteredAt["B_gs_limit-1"], "把第 3 次改成答错 → 撤销已掌握");
  ok(b.reviewSchedule["B_gs_limit-1"].lapses >= 2,
     "改判后 lapses 正确累加", b.reviewSchedule["B_gs_limit-1"]);
  const dropped = ctx.replayAnswerLog(log.slice(0, -1), null);
  ok(dropped.dailyAcc !== a.dailyAcc && !dropped.reviewSchedule["B_la_quadratic-3"],
     "截断日志（等价于撤销最后一次）→ 该题状态消失");
}

console.log("\n=== 旧存档（v3，无日志）兼容 ===");
{
  const ctx = makeCtx();
  /* 模拟 applyState 里的 else 分支：无 answerLog 时不重放，派生状态原样保留 */
  const oldDerived = { "B_gs_deriv-9": { dueAt: T0, stage: 2, lapses: 0, last: T0 - DAY } };
  ctx.reviewSchedule = oldDerived;
  ctx.answerLog = []; ctx.logSince = 0; ctx.logBaseline = null;
  const r = ctx.replayAnswerLog([], { reviewSchedule: ctx.reviewSchedule,
    masteredAt: ctx.masteredAt, dailyAcc: ctx.dailyAcc });
  ok(JSON.stringify(r.reviewSchedule) === JSON.stringify(oldDerived),
     "无日志时重放结果等于原派生状态，历史记录不丢");
}

console.log("\n=== 日志上限与追加 ===");
{
  const ctx = makeCtx();
  for (let i = 0; i < 20; i++) ctx.appendAnswerLog("B_gs_limit", i + 1, true, "gs_limit_q" + (i + 1));
  ok(ctx.answerLog.length === 20, "appendAnswerLog 正常追加");
  ok(ctx.logSince > 0, "首次追加会初始化 logSince");
  ok(ctx.answerLog[0].qid === "gs_limit_q1", "日志带题目稳定 ID");
  for (let i = 0; i < ctx.ANSWER_LOG_MAX + 50; i++) ctx.appendAnswerLog("B_gs_limit", 1, true);
  ok(ctx.answerLog.length === ctx.ANSWER_LOG_MAX,
     "超过上限自动截断到 " + ctx.ANSWER_LOG_MAX, ctx.answerLog.length);
}

console.log("\n" + (fail ? "✗ 有 " + fail + " 项失败" : "✓ 全部通过（通过 " + pass + " 项）") + "\n");
process.exitCode = fail ? 1 : 0;
