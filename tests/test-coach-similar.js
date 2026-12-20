/* 教练层：难度代理 + L4 同考点选题 + 历史降速 回归。
 * 补 2026-12-11 发现的三个数据缺口（variant.js 只覆盖 6 考点、题库无难度字段、规则无历史层）。
 * 从真实 index.html 抽函数执行，不复制实现。
 * 跑法：node tests/test-coach-similar.js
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

/* difficultyScore / pickSimilarQuestion / buildSimilarIndex / adjustHintByHistory
   都在 hintContent 结尾到 appendAnswerLog 之间；decideHint 在更前面，一起切。 */
const SRC = [
  slice("function decideHint(state){", "function hintContent("),
  slice("function difficultyScore(q){", "function appendAnswerLog("),
  "var PAPERS = {}; var currentPaper = 'B_x';",
  "var ATOM_KB = { a1: { name: '极限' } };",
  "function atomLabel(id){ return (ATOM_KB[id] && ATOM_KB[id].name) || id; }",
  "function atomOf(code, num){ var p = PAPERS[code]; if(!p) return null; var q = (p.questions||[]).filter(function(x){return x.num===num})[0]; return q ? q.kp : null; }",
  "function hintContent(){ return ''; }"
].join("\n");

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); }
}
const ctx = { console, String, Math, Object, Array, Number, JSON, isFinite };
vm.createContext(ctx);
vm.runInContext(SRC, ctx);

console.log("\n=== 1. 难度代理 difficultyScore ===");
{
  const ds = ctx.difficultyScore;
  const short = ds({ q: "求 1+1", options: { A: "1", B: "2" } });
  const long = ds({ q: "设函数 f(x) 在闭区间 [a,b] 上连续，在开区间 (a,b) 内可导，且 f(a)=f(b)，证明存在 ξ 使 f'(ξ)=0，并讨论其几何意义", options: { A: "1", B: "2", C: "3", D: "4" } });
  ok(long > short, "长题干+多选项 → 分更高", { short, long });
  ok(ds({ diff: 8 }) === 8, "有 diff 字段时优先用它");
  ok(ds(null) === 50, "null → 中位 50，不崩");
  ok(ds({ q: "证明存在性", options: { A: "1" } }) > ds({ q: "求值", options: { A: "1" } }),
     "含「证明」等词 → 加分");
  ok(ds({ q: "x".repeat(1000) }) <= 100, "分数上限 100，不溢出");
}

console.log("\n=== 2. L4 同考点选题 pickSimilarQuestion ===");
{
  const c = ctx;
  c.PAPERS = {
    "B_x": { questions: [
      { num: 1, id: "x_q1", type: "single", kp: "a1", q: "这是当前题，很难很难很难很难很难很难", options: { A: "1", B: "2" } },
      { num: 2, id: "x_q2", type: "single", kp: "a1", q: "短题一", options: { A: "1", B: "2" } },
      { num: 3, id: "x_q3", type: "single", kp: "a1", q: "中等长度题目题干", options: { A: "1", B: "2" } }
    ] },
    "B_y": { questions: [
      { num: 1, id: "y_q1", type: "single", kp: "a1", q: "另一卷的短题", options: { A: "1", B: "2" } }
    ] }
  };
  c._simIndexCache = null;
  const sim = c.pickSimilarQuestion("a1", "single", 1);
  ok(!!sim, "能找到同考点题");
  ok(!(sim.code === "B_x" && sim.num === 1), "跳过本题", sim && sim.code + "#" + sim.num);
  /* 应选最短的：x_q2「短题一」或 y_q1「另一卷的短题」 */
  ok(sim.q.q.length <= 8, "选中更短（≈更简单）的题", sim.q.q);
  /* 同题型优先 */
  c._simIndexCache = null;
  const sim2 = c.pickSimilarQuestion("a1", "single", 1);
  ok(sim2.type === "single", "同题型优先");
  /* 不存在的考点 → null */
  ok(c.pickSimilarQuestion("nope", "single", 1) === null, "无此考点 → null，不崩");
  ok(c.pickSimilarQuestion(null, "single", 1) === null, "atom 为空 → null");
}

console.log("\n=== 3. L4 空池不硬编 ===");
{
  const c = ctx;
  c.PAPERS = { "B_z": { questions: [{ num: 1, id: "z_q1", type: "solve", kp: "a1", q: "孤题" }] } };
  c._simIndexCache = null;
  const sim = c.pickSimilarQuestion("a1", "solve", 1, "z_q1");
  ok(sim === null, "考点下只有本题 → null（按 id 排除，界面走「暂时找不到」分支）");
}

console.log("\n=== 3b. B4 修正：不比当前题简单就不给；残题不进候选 ===");
{
  const c = ctx;
  c.PAPERS = {
    "B_x": { questions: [
      { num: 1, id: "x_q1", type: "single", kp: "a1", q: "最短的题", options: { A: "1", B: "2" } },
      { num: 2, id: "x_q2", type: "single", kp: "a1", q: "这是一道明显更长更难一点的题干用来当更难的选项", options: { A: "1", B: "2" } },
      { num: 3, id: "x_q3", type: "single", kp: "a1", q: "上题中绳的张力为（　　）", options: { A: "1", B: "2" } }
    ] },
    "B_y": { questions: [
      { num: 1, id: "y_q1", type: "single", kp: "a1", q: "如图所示，求这个小球的速度大小", options: { A: "1", B: "2" } }
    ] }
  };
  c._simIndexCache = null;
  /* 当前题已是最简 → 不给更难的充数 */
  ok(c.pickSimilarQuestion("a1", "single", 1, "x_q1") === null, "当前题已是最简 → null（不拿更难的充数）");
  /* 当前题是长题 → 给最简的那道 */
  const s = c.pickSimilarQuestion("a1", "single", 2, "x_q2");
  ok(!!s && s.num === 1, "当前题偏难 → 给最简的同类题", s && s.num);
  /* 残题（上题 / 如图）不进候选索引 */
  ok(!(c._simIndexCache["a1"] || []).some(it => /上题|如图/.test(it.q.question)), "「上题中…」「如图所示…」不进候选索引");
  ok(c.stemNeedsContext("上题中绳的张力为") && c.stemNeedsContext("如图所示，求速度") && !c.stemNeedsContext("求极限 lim(x→0) sinx/x"), "残题判定：指向上文/图表才算");
  /* 传入 curQ 时以它为准（当前卷找不到也能比） */
  ok(c.pickSimilarQuestion("a1", "single", 99, "zz", { q: "很短的题" }) === null, "传 curQ：比它不简单的都不给");
}

console.log("\n=== 3c. 12-20 质量补强：粗粒度考点宁可不给，不跨主题乱配 ===");
{
  const c = ctx;
  c.PAPERS = {
    "B_chem_misc": { questions: [
      { num: 1, id: "c1", type: "single", kp: "chem_misc", q: "日本水俣病事件是由哪种重金属污染引起的", options: { A: "1", B: "2" } },
      { num: 2, id: "c2", type: "single", kp: "chem_misc", q: "有效碰撞是指", options: { A: "1", B: "2" } },
      { num: 3, id: "c3", type: "single", kp: "chem_misc", q: "水俣病是由哪种重金属污染引起的", options: { A: "1", B: "2" } }
    ] }
  };
  c.currentPaper = "B_chem_misc";
  c._simIndexCache = null;
  const sim = c.pickSimilarQuestion("chem_misc", "single", 1, "c1");
  ok(!!sim && sim.num === 3, "粗粒度考点优先挑题干相近的同主题题（水俣病 → 水俣病）", sim && sim.num);
  c._simIndexCache = null;
  const sim2 = c.pickSimilarQuestion("chem_misc", "single", 1, "c1", { q: "日本水俣病事件是由哪种重金属污染引起的", options: { A: "1", B: "2" } });
  ok(!!sim2 && sim2.num === 3, "传 curQ 时同样按题干相近优先", sim2 && sim2.num);
  /* 只有不相关题时：粗粒度考点返回 null，不拿「有效碰撞」配「水俣病」 */
  c.PAPERS["B_chem_misc"].questions = c.PAPERS["B_chem_misc"].questions.filter(x => x.num !== 3);
  c._simIndexCache = null;
  ok(c.pickSimilarQuestion("chem_misc", "single", 1, "c1") === null, "粗粒度考点无相近题 → null（不跨主题乱配）");
}

console.log("\n=== 4. 历史降速 adjustHintByHistory ===");
{
  const adj = ctx.adjustHintByHistory;
  const base = { action: "hint", level: 3 };
  ok(adj(base, ["revealed", "failed", "hinted"]).level === 2, "近3次≥2次失败 → 降一档", adj(base, ["revealed", "failed", "hinted"]));
  ok(adj(base, ["revealed", "failed", "hinted"]).say === "这块我们慢慢来。", "降速附一句安抚文案");
  ok(adj(base, ["independent", "independent", "independent"]).level === 3, "三次独立 → 不降档");
  ok(adj(base, ["revealed"]).level === 3, "只有1次失败 → 不降档");
  ok(adj({ action: "ask", level: 0 }, ["revealed", "failed"]).action === "ask", "非 hint 动作不受影响（ask 不动）");
  ok(adj({ action: "reveal", level: 5 }, ["revealed", "failed"]).action === "reveal", "reveal 动作不受影响");
  ok(adj(base, []).level === 3, "空历史 → 原样");
  ok(adj(base, null).level === 3, "null 历史 → 原样，不崩");
  /* 降级不低于 1 */
  ok(adj({ action: "hint", level: 1 }, ["revealed", "failed"]).level === 1, "降速不低于 L1");
}

console.log("\n=== 5. 接入后决定仍正确（history 不影响静态判定语义） ===");
{
  const d = ctx.decideHint;
  const a = d({ hintLevel: 0, stuckAt: "unknown", history: ["failed", "failed"] });
  ok(a.action === "ask", "先问卡点优先于历史降速");
  const b = d({ hintLevel: 1, stuckAt: "concept", history: ["failed", "failed", "failed"] });
  ok(b.action === "hint" && b.level <= 2, "概念卡点+差历史 → 给提示且被降速", b);
}

console.log("\n" + (fail === 0 ? "✓ 全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败"));
process.exit(fail === 0 ? 0 : 1);
