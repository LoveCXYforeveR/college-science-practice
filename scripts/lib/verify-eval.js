/* verify 表达式的求值器（零依赖）。
 *
 * 为什么需要它：题库里每道题的答案是人工/模型给的，没有独立算过一遍。
 * 一个数字抄错、一个符号写反，页面照跑、用户照错，而且没有任何现象。
 * verify 就是「同一件事换一条路再算一次」——算出来的值和答案对不上，
 * 说明有一边错了，至少值得人看一眼。
 *
 * 安全：verify 目前全部由 scripts/build-verify.js 生成，不是用户输入；
 * 但仍然只放行白名单字符，再交给 Function。手写表达式写错时会直接抛错，
 * 而不是悄悄算出个奇怪的值。
 */
"use strict";

const ALLOWED = /^[0-9eE+\-*/^().,\s]+$/;

/* 把题面里的排版符号转成可计算的写法：
   − 是数学减号（U+2212）、× ÷ 是全角乘除、² ³ 是上标。 */
function normalizeExpr(s) {
  return String(s == null ? "" : s)
    .replace(/\u2212/g, "-")     /* − 数学减号 */
    .replace(/\u00d7/g, "*")     /* × */
    .replace(/\u00f7/g, "/")     /* ÷ */
    .replace(/\u00b2/g, "^2")    /* ² */
    .replace(/\u00b3/g, "^3")    /* ³ */
    .replace(/\u2074/g, "^4")
    .replace(/[（）]/g, m => (m === "（" ? "(" : ")"))
    .replace(/\s+/g, "");
}

function evalExpr(expr) {
  const e = normalizeExpr(expr);
  if (!e) throw new Error("空表达式");
  if (!ALLOWED.test(e)) {
    const bad = e.split("").filter(ch => !/[0-9eE+\-*/^().,\s]/.test(ch));
    throw new Error("表达式含不允许的字符：" + bad.join(""));
  }
  /* ^ 不是 JS 运算符，换成 ** */
  const js = e.replace(/\^/g, "**");
  /* Function 构造在严格模式下跑，拿不到外部变量 */
  const fn = new Function('"use strict"; return (' + js + ");");
  const v = fn();
  if (typeof v !== "number" || !Number.isFinite(v)) {
    throw new Error("结果不是有限数值：" + String(v));
  }
  return v;
}

/* 两个数是否「算同一个答案」。浮点直接比会误伤，
   但也不能放太松——题目选项通常差得远，1e-6 足够。 */
function sameValue(a, b, eps) {
  const e = eps == null ? 1e-6 : eps;
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  return Math.abs(a - b) <= e * Math.max(1, Math.abs(a), Math.abs(b));
}

/* 选项文字 → 数值。认不出来返回 null（比如 "以上都不对"）。
   支持：整数、小数、负号、a/b 分数、百分数。 */
function parseNumber(text) {
  let s = normalizeExpr(text);
  if (!s) return null;
  let pct = false;
  if (/%$/.test(s)) { pct = true; s = s.slice(0, -1); }
  if (!/^-?\d+(\.\d+)?(\/\d+(\.\d+)?)?$/.test(s)) return null;
  try {
    const v = evalExpr(s);
    return pct ? v / 100 : v;
  } catch (e) { return null; }
}

module.exports = { normalizeExpr, evalExpr, sameValue, parseNumber };
