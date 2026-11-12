/* verify（可机器复算）+ 知识域归属 的回归。
 *
 * 这组测试最要紧的不是「能算对」，而是「不误报」。
 * 一个会叫假警报的检查，用不了三天就会被无视——那时真错题也一起被无视了。
 * 所以每个「应该不命中」的用例，都是从真实误报里挑出来的题型。
 */
"use strict";
const fs = require("fs");
const path = require("path");
const os = require("os");
const { evalExpr, sameValue, parseNumber, normalizeExpr } = require("../scripts/lib/verify-eval.js");
const { build, RULES } = require("../scripts/build-verify.js");
const { validate } = require("../scripts/validate-prereq.js");

const DIR = path.resolve(__dirname, "..");
let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); }
}

/* ---------------- 1. 求值器 ---------------- */
console.log("\n=== verify 求值器 ===");
{
  ok(evalExpr("1+2*3") === 7, "四则运算");
  ok(evalExpr("2^10") === 1024, "^ 当作乘方（不是异或）");
  ok(evalExpr("(1+3)/2") === 2, "括号");
  ok(sameValue(evalExpr("1/3"), 1 / 3), "分数求值");
  ok(normalizeExpr("−3×2") === "-3*2", "数学符号 − × 会被规范化");
  ok(normalizeExpr("x\u00b2") === "x^2", "上标 ² 转成 ^2");

  let threw = false;
  try { evalExpr("alert(1)"); } catch (e) { threw = true; }
  ok(threw, "含函数调用/非法字符 → 抛错，不会执行");

  threw = false;
  try { evalExpr("1/0"); } catch (e) { threw = true; }
  ok(threw, "结果非有限值 → 抛错");

  ok(parseNumber("3/5") === 0.6, "选项 3/5 解析成 0.6");
  ok(parseNumber("-21") === -21, "负数");
  ok(parseNumber("50%") === 0.5, "百分数");
  ok(parseNumber("以上都不对") === null, "非数值选项 → null（不猜）");
}

/* ---------------- 2. 规则：该命中的命中 ---------------- */
console.log("\n=== 规则命中（正向） ===");
{
  const det2 = RULES.find(r => r.name === "det2x2");
  const det3 = RULES.find(r => r.name === "det3x3");
  const limSin = RULES.find(r => r.name === "limSinSin");

  let r = det2("行列式 |1 2; 3 4| 的值为（ ）");
  ok(r && sameValue(evalExpr(r.expr), -2), "det2x2：|1 2; 3 4| = -2", r && evalExpr(r.expr));

  r = det2("行列式 |7 0; 0 -3| 的值为（ ）");
  ok(r && sameValue(evalExpr(r.expr), -21), "det2x2：对角阵 = 对角元之积");

  r = det3("三阶行列式 |1 2 3; 0 1 4; 5 6 0| 的值为（ ）");
  ok(r && sameValue(evalExpr(r.expr), 1), "det3x3：|1 2 3; 0 1 4; 5 6 0| = 1", r && evalExpr(r.expr));

  r = limSin("lim(x→0) sin3x/sin5x =（ ）");
  ok(r && sameValue(evalExpr(r.expr), 0.6), "limSinSin：sin3x/sin5x → 3/5", r && evalExpr(r.expr));
}

/* ---------------- 3. 规则：不该命中的别命中（防假警报） ---------------- */
console.log("\n=== 规则不该命中（这些全是真实误报挑出来的） ===");
{
  const det2 = RULES.find(r => r.name === "det2x2");
  const det3 = RULES.find(r => r.name === "det3x3");

  ok(det3("行列式 |2 3 1; 4 1 5; 0 2 3| 按第一行展开，A₁₁+A₁₂+A₁₃ 等于（ ）") === null,
     "问代数余子式之和（写成 A₁₁ 而非「余子式」）→ 不碰");
  ok(det3("行列式 |1 2 0; 2 4 1; 0 1 3| 按第一行展开，A₁₂ 等于（ ）") === null,
     "问单个代数余子式 → 不碰");
  ok(det2("设A=|3 1; 2 4|，则tr(A)=（ ）") === null,
     "问迹（写成 tr(A)）→ 不碰");
  ok(det2("设 A = |1 2; 2 4|，则 r(A) =（ ）") === null,
     "问秩（写成 r(A)）→ 不碰");
  ok(det2("设 A=|1 2; 2 4|，则 r(AᵀA)=（ ）") === null,
     "问 r(AᵀA) → 不碰");
  ok(det3("矩阵 A 的行最简形为 |1 0 2; 0 1 3; 0 0 0|，则 r(A)=（ ）") === null,
     "问行最简形的秩 → 不碰");
  ok(det2("设 A = |1 0; 2 3|，B = |2 1; 0 1|，则 AB 的第二行第一列元素是（ ）") === null,
     "两个矩阵 + 问乘积某元素 → 不碰");
  ok(det2("若二阶行列式 |1 2; 3 4| = -2，则 |2 4; 6 8| = （ ）") === null,
     "给了已知条件的两个矩阵 → 不碰（算的是另一个）");
}

/* ---------------- 4. 真实数据 ---------------- */
console.log("\n=== 真实题库跑一遍 ===");
{
  const b = build();
  ok(b.total > 8000, "题库题数 " + b.total);
  ok(b.verified > 50, "可机器验证 " + b.verified + " 题（规则覆盖到的题型）");
  ok(b.verified / b.total < 0.2,
     "覆盖率低是正常的：" + (b.verified / b.total * 100).toFixed(1) +
     "% —— 我们 100% 选择题、以概念判断为主，能独立复算的天然少");

  /* 不一致的必须是「题目真错」，不是规则乱咬。这里逐条钉死。 */
  const known = b.mismatches.map(m => m.id).sort();
  ok(known.length <= 5, "不一致的只有 " + known.length + " 条（多了说明规则在乱咬）", known);

  const expectBad = {
    la_det_q62: { value: 25, picked: 11 },
    la_det_q235: { value: -12, picked: 96 }
  };
  Object.keys(expectBad).forEach(id => {
    const m = b.mismatches.find(x => x.id === id);
    ok(!!m, id + " 被 verify 抓到（算得 " + expectBad[id].value +
       "，答案给的是 " + expectBad[id].picked + "）");
    if (m) ok(sameValue(m.value, expectBad[id].value),
      "  " + id + " 的复算值稳定为 " + expectBad[id].value);
  });

  /* verify.json 必须与当前题库同步 */
  const onDisk = JSON.parse(fs.readFileSync(path.join(DIR, "verify.json"), "utf8"));
  ok(JSON.stringify(onDisk.entries) === JSON.stringify(build().entries),
     "verify.json 与题库同步（改了题要重跑 build-verify）");
  ok(Array.isArray(onDisk.mismatches) && onDisk.mismatches.length === b.mismatches.length,
     "不一致清单已写进 verify.json，人能直接看");
}

/* ---------------- 5. 知识域归属 ---------------- */
console.log("\n=== 知识域归属 ===");
{
  const sd = JSON.parse(fs.readFileSync(path.join(DIR, "standards.json"), "utf8"));
  ok(Object.keys(sd.domains || {}).length > 0, "定义了 " + Object.keys(sd.domains).length + " 个知识域");
  ok(Object.keys(sd.chapterToDomain || {}).length === 44,
     "44 个章节全部有归属（" + Object.keys(sd.chapterToDomain).length + "）");
  ok(sd.framework && /内部/.test(sd.framework.name),
     "框架名明确写了「内部」，不冒充官方课标对齐");
  ok(sd.external && sd.external.atoms && Object.keys(sd.external.atoms).length === 0,
     "外部对齐位置留着但为空 —— 没有官方文件就不编课标号");

  const r = validate();
  ok(!r.problems.some(p => p.rule.startsWith("std.")),
     "真实数据上知识域校验全过", r.problems.filter(p => p.rule.startsWith("std.")).slice(0, 3));
  ok(r.stats.standards.atoms === 151,
     "151 个考点全部归属到知识域（" + r.stats.standards.atoms + "）");
  ok(r.stats.standards.unmapped.length === 0, "没有章节漏掉归属");

  /* 删一条映射必须被抓到 */
  const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "zp-std-"));
  try {
    fs.copyFileSync(path.join(DIR, "knowledge.js"), path.join(TMP, "knowledge.js"));
    fs.copyFileSync(path.join(DIR, "prereq.json"), path.join(TMP, "prereq.json"));
    const broken = JSON.parse(JSON.stringify(sd));
    delete broken.chapterToDomain["常微分方程"];
    fs.writeFileSync(path.join(TMP, "standards.json"), JSON.stringify(broken));
    const r2 = validate(TMP);
    ok(r2.problems.some(p => p.rule === "std.unmapped"),
       "删掉一条章节映射 → 报「章节没有归属」");
    ok(r2.problems.some(p => p.rule === "std.orphanDomain"),
       "同时报「知识域成孤儿」（calc-ode 没人归入）");
  } finally {
    fs.rmSync(TMP, { recursive: true, force: true });
  }
}

console.log("\n" + (fail ? "✗ 有 " + fail + " 项失败" : "✓ 全部通过（通过 " + pass + " 项）") + "\n");
process.exitCode = fail ? 1 : 0;
