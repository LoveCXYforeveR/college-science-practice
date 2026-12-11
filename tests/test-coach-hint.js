/* 教练层作答前提示策略回归。
 * 从真实 index.html 抽取 decideHint / hintContent 执行，验证决策规则与降级出口。
 * 跑法：node tests/test-coach-hint.js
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

const SRC = [
  slice("function decideHint(state){", "function appendAnswerLog("),
  "var ATOM_KB = { a1: { name: '测试考点' } };",
  "function atomLabel(id){ return (ATOM_KB[id] && ATOM_KB[id].name) || id; }",
  "var HINTS_BY_ATOM = { a1: { 1: '方向提示', 2: '知识提示', 3: '第一步' } };"
].join("\n");

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); }
}
const ctx = { console, String, Math, Object, Array, Number };
vm.createContext(ctx);
vm.runInContext(SRC, ctx);
const D = ctx.decideHint;
const H = ctx.hintContent;

console.log("\n=== 1. 先问后给（不给白食） ===");
{
  ok(D({ hintLevel: 0, stuckAt: "unknown" }).action === "ask", "没暴露卡点 → 先问，不给提示");
  ok(D({ hintLevel: 0, stuckAt: "concept" }).action === "hint", "说了概念卡住 → 直接给提示");
}

console.log("\n=== 2. 按卡点给最小帮助 ===");
{
  ok(D({ hintLevel: 0, stuckAt: "approach" }).level === 1, "不知从哪下手 → L1 指方向");
  ok(D({ hintLevel: 0, stuckAt: "concept" }).level === 2, "概念没懂 → L2 提醒知识");
  ok(D({ hintLevel: 0, stuckAt: "step2" }).level === 3, "卡在某步 → L3 给第一步");
  ok(D({ hintLevel: 1, stuckAt: "step2" }).level === 3, "已有 L1 仍需 → 跳到 L3");
}

console.log("\n=== 3. 降级出口（改进的关键） ===");
{
  ok(D({ hintLevel: 2, attempts: 3, stuckAt: "concept" }).action === "rephrase",
     "连试3次仍卡 → 换讲法，不再堆提示");
  ok(D({ hintLevel: 2, attempts: 4, stuckAt: "concept" }).action === "fallback",
     "连试4次 → 降级补前置");
  ok(D({ hintLevel: 1, stuckAt: "concept", stuckPrereq: true }).action === "fallback",
     "明确说基础不会 → 直接降级补前置");
}

console.log("\n=== 4. 升级到例题/完整解答 ===");
{
  ok(D({ hintLevel: 3, stuckAt: "step2" }).action === "example", "L3 后仍要 → 类似例题 L4");
  ok(D({ hintLevel: 4, stuckAt: "step2" }).action === "reveal", "L4 后坚持 → 完整解答 L5");
}

console.log("\n=== 5. 提示内容分级，不泄露答案 ===");
{
  ok(H({}, "a1", 1) === "方向提示", "L1 取考点模板");
  ok(H({}, "a1", 2) === "知识提示", "L2 取考点模板");
  ok(H({ explanation: "先求导。再令导数为零。得答案A。" }, "a1", 3) === "第一步", "L3 有模板用模板");
  const q = { explanation: "先求导再令其为零。最后得结果。" };
  const noTpl = H(q, "unknown_atom", 3);
  ok(noTpl.indexOf("先走这一步") === 0, "L3 无模板 → 从解析取首句当第一步", noTpl);
  ok(noTpl.indexOf("最后得结果") < 0, "L3 兜底不含后半段结论，避免泄露答案");
  const l2 = H({}, "a1_unknown", 2);
  ok(l2.indexOf("想想它的定义") >= 0 || l2.indexOf("测试考点") >= 0, "L2 无模板 → 提示考点名与定义");
}

console.log("\n=== 6. 边界 ===");
{
  ok(D({}).action === "ask", "空输入不崩，走先问");
  ok(H({}, null, 1).length >= 0, "考点为空不崩");
}

console.log("\n" + (fail === 0 ? "✓ 全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败"));
process.exit(fail === 0 ? 0 : 1);
