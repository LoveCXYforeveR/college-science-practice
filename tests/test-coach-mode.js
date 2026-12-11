/* 教练层三态判定专项回归。
 * 从真实 index.html 抽取函数体执行，不复制实现；
 * 重点验证：三态判定正确、revealed 吸收态、老数据兼容、回放一致性、历史零损失。
 * 跑法：node tests/test-coach-mode.js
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

/* 抽取真实代码：三态判定 + 日志追加 + 回放。
   deriveMode 在 appendAnswerLog 前的注释块里，一起切进来。 */
const SRC = [
  slice("function deriveMode(e){", "/* 从基线重放日志"),
  slice("/* 从基线重放日志", "/* 排障入口"),
  "var answerLog=[]; var logSince=0; var ANSWER_LOG_MAX=5000;",
  "var reviewSchedule={}; var masteredAt={}; var dailyAcc={}; var coachByQid={};",
  "function qKey(c,n){return String(c)+'-'+n;}",
  "function bumpAccuracyAt(){}",
  "function applyReviewEvent(st,code,num,ok,at){ return st; }",
  "var window={};"
].join("\n");

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); }
}
function makeCtx() {
  const ctx = { console, Date, Math, Object, Array, Number, String, JSON };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  return ctx;
}

console.log("\n=== 1. deriveMode 三态判定 ===");
{
  const c = makeCtx();
  const D = e => c.deriveMode(e);
  ok(D({ ok: true }) === "independent", "无 coach、答对 → independent");
  ok(D({ ok: false }) === "failed", "无 coach、答错 → failed");
  ok(D({ ok: true, coach: { h: 2 } }) === "hinted", "h=2 答对 → hinted");
  ok(D({ ok: false, coach: { h: 3 } }) === "failed", "有提示但答错 → failed（先看 ok）");
  ok(D({ ok: true, coach: { r: true, h: 2 } }) === "revealed", "看了完整解答 → revealed（吸收态优先）");
  ok(D({ ok: false, coach: { r: true } }) === "revealed", "看了解答还答错 → revealed");
  ok(D({ ok: true, coach: { h: 0, r: false } }) === "independent", "h=0 r=false → independent");
  ok(D({ ok: true, coach: { h: 4 } }) === "hinted", "h=4（类似例题）→ hinted，不算看答案");
  ok(D(null) === "failed", "null 事件 → failed，不崩");
}

console.log("\n=== 2. appendAnswerLog 向后兼容 ===");
{
  const c = makeCtx();
  c.appendAnswerLog("B_gs", 1, true, "gs_q1");
  ok(c.answerLog.length === 1 && !c.answerLog[0].coach, "老调用不传 coach → 无 coach 字段");
  c.appendAnswerLog("B_gs", 2, true, "gs_q2", { h: 2, r: false, c: "concept", x: true });
  const e = c.answerLog[1];
  ok(e.coach && e.coach.h === 2 && e.coach.c === "concept" && e.coach.x === true,
     "传 coach → 字段完整写入", e.coach);
  c.appendAnswerLog("B_gs", 3, false, "gs_q3", { h: "abc", r: "yes" });
  const e3 = c.answerLog[2].coach;
  ok(e3.h === 0 && e3.r === true, "coach 字段做类型归一（h 非数字→0，r 字符串→true）", e3);
}

console.log("\n=== 3. replay 派生 coachByQid，不落盘 ===");
{
  const c = makeCtx();
  const log = [
    { at: 1000, code: "B_gs", num: 1, ok: true, qid: "gs_q1" },
    { at: 2000, code: "B_gs", num: 2, ok: true, qid: "gs_q2", coach: { h: 1 } },
    { at: 3000, code: "B_gs", num: 2, ok: true, qid: "gs_q2", coach: { r: true } },
    { at: 4000, code: "B_gs", num: 3, ok: false, qid: "gs_q3" }
  ];
  const st = c.replayAnswerLog(log, {});
  ok(st.coachByQid && Object.keys(st.coachByQid).length === 3, "按 qid 派生 3 组");
  ok(st.coachByQid["gs_q1"].last === "independent", "q1 老事件 → independent");
  ok(st.coachByQid["gs_q2"].modes.join(",") === "hinted,revealed", "q2 两次模式序列正确",
     st.coachByQid["gs_q2"].modes);
  ok(st.coachByQid["gs_q2"].last === "revealed", "q2 末态 revealed");
  ok(st.coachByQid["gs_q3"].last === "failed", "q3 答错 → failed");
  ok(st.coachByQid["gs_q2"].at === 3000, "时间戳取最大值");
  /* 基线不被修改 */
  ok(!st.coachByQid["gs_q1"].hasOwnProperty("x"), "派生视图只含约定字段");
}

console.log("\n=== 4. 回放一致性（同日志两次结果相同） ===");
{
  const c = makeCtx();
  const log = [
    { at: 1, code: "B_a", num: 1, ok: true, qid: "a1" },
    { at: 2, code: "B_a", num: 1, ok: true, qid: "a1", coach: { h: 3 } },
    { at: 3, code: "B_b", num: 9, ok: false, qid: "b9", coach: { h: 1, r: false } }
  ];
  const a = c.replayAnswerLog(log, {});
  const b = c.replayAnswerLog(log, {});
  ok(JSON.stringify(a.coachByQid) === JSON.stringify(b.coachByQid), "两次回放 coach 视图逐字节相同");
}

console.log("\n=== 5. 历史数据零损失（纯函数不改输入） ===");
{
  const c = makeCtx();
  const log = [{ at: 1, code: "B_a", num: 1, ok: true, qid: "a1", coach: { h: 1, c: "read" } }];
  const baseline = { reviewSchedule: { "B_a-1": { stage: 2 } }, masteredAt: { "B_a-1": 5 },
                     dailyAcc: { "2026-1-1": { right: 1, judged: 2 } } };
  const logBefore = JSON.stringify(log);
  const baseBefore = JSON.stringify(baseline);
  const st = c.replayAnswerLog(log, baseline);
  ok(JSON.stringify(log) === logBefore, "回放不改日志数组");
  ok(JSON.stringify(baseline) === baseBefore, "回放不改基线对象");
  ok(st.masteredAt["B_a-1"] === 5, "基线 masteredAt 被保留");
}

console.log("\n" + (fail === 0 ? "✓ 全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败"));
process.exit(fail === 0 ? 0 : 1);
