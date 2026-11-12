/* 为「能独立算一遍」的题生成 verify 表达式，并当场核一遍。
 *
 * 思路：verify 不是给每道题硬写一个式子（8033 道题写不完），
 * 而是**认出题型 → 用规则算 → 与答案指向的选项比对**。
 * 认得出的题才算「可机器验证」，认不出的老实归入 unverifiable。
 *
 * 目前覆盖两个题型族：
 *   行列式 —— 给出矩阵字面量就能精确算（2×2 / 3×3 / 上三角 / 数乘）
 *   极限   —— 等价无穷小的常见闭式（sin ax/sin bx、tan ax/x、√(1+kx)−1 等）
 *
 * 用法：
 *   node scripts/build-verify.js           # 生成 verify.json
 *   node scripts/build-verify.js --check   # 只检查是否与题库同步（CI 用）
 *   node scripts/build-verify.js --report  # 打印每类命中数与不一致清单
 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { normalizeExpr, evalExpr, sameValue, parseNumber } = require("./lib/verify-eval.js");

const ROOT = path.resolve(process.env.PUBLISH_ROOT || path.resolve(__dirname, ".."));
const OUT = path.join(ROOT, "verify.json");

/* ---------- 题干规范化 ---------- */
function normStem(s) {
  return String(s == null ? "" : s)
    .replace(/\u2212/g, "-")           /* 数学减号 */
    .replace(/[−–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

/* ---------- 题型规则 ----------
   每条规则给出 { expr, note }；expr 交给求值器算，note 写清「按什么算的」。
   规则宁窄勿宽：只要有一条算错、报出假警报，这个功能就会被当成噪音关掉。
   下面每条都带「排除词」—— 题干里出现这些，说明问的不是这个量。 */

const RULES = [];

/* 题干里的矩阵字面量：|a b; c d| 这种带分号的多行写法。
   不能见到 |...| 就当行列式：它也可能是矩阵 A 本身、也可能是已知条件。 */
function matrixLits(text) {
  const out = [];
  const re = /\|\s*([-\d.\s]+(?:\s*;\s*[-\d.\s]+)+)\s*\|/g;
  let m;
  while ((m = re.exec(text))) out.push(m[1]);
  return out;
}
/* 一道题里出现这些，说明问的另有其物，一律不碰。
   这里每一个词都是被真实误报逼出来的：题干里有矩阵字面量，不代表在问行列式的值。
     · 代数余子式写成 A₁₂ 而不是「余子式」三个字 —— 只认汉字会漏
     · 迹写成 tr(A)、秩写成 r(A) —— 同理
     · 「化阶梯形 / 行最简 / 非零行数」是在问秩，不是求值 */
const NOT_DET_WORDS = [
  "余子式", "伴随", "逆矩阵", "特征值", "特征向量",
  "迹", "tr(", "秩", "r(A", "R(A",
  "阶梯形", "行最简", "非零行",
  "A₁", "A₂", "A₃", "A₁₁", "A₁₂", "A₁₃", "A₂₁", "A₂₂", "A₂₃", "A₃₁", "A₃₂", "A₃₃",
  "AB", "BA", "的(1", "的(2", "第一行第一列", "第二行第一列", "第二行第二列"
];
function notDetQuestion(text) {
  return NOT_DET_WORDS.some(w => text.indexOf(w) >= 0);
}
function litToRows(lit) {
  return lit.split(";").map(r => (r.match(/-?\d+(?:\.\d+)?/g) || []).map(Number));
}

/* 行列式：|a b; c d|（且整题只有这一个矩阵、问的确实是行列式的值） */
RULES.push(function det2x2(text) {
  if (notDetQuestion(text)) return null;
  const lits = matrixLits(text);
  if (lits.length !== 1) return null;           /* 两个矩阵 → 多半在问运算，不是求值 */
  const rows = litToRows(lits[0]);
  if (rows.length !== 2 || rows[0].length !== 2 || rows[1].length !== 2) return null;
  const [[a, b], [c, d]] = rows;
  return { expr: `(${a})*(${d})-(${b})*(${c})`, note: "2×2 行列式 ad−bc" };
});

/* 行列式：|a b c; d e f; g h i| */
RULES.push(function det3x3(text) {
  if (notDetQuestion(text)) return null;
  const lits = matrixLits(text);
  if (lits.length !== 1) return null;
  const rows = litToRows(lits[0]);
  if (rows.length !== 3 || rows.some(r => r.length !== 3)) return null;
  const [a, b, c] = rows[0], [d, e, f] = rows[1], [g, h, i] = rows[2];
  return {
    expr: `(${a})*((${e})*(${i})-(${f})*(${h}))-(${b})*((${d})*(${i})-(${f})*(${g}))+(${c})*((${d})*(${h})-(${e})*(${g}))`,
    note: "3×3 行列式按第一行展开"
  };
});

/* 上/下三角：主对角线元素依次为 a、b、c... */
RULES.push(function detTriangular(text) {
  if (!/三角行列式/.test(text)) return null;
  const m = text.match(/主对角线元素(?:依次)?为\s*([\d\s、,，和]+)/);
  if (!m) return null;
  const nums = m[1].match(/-?\d+(?:\.\d+)?/g);
  if (!nums || nums.length < 2) return null;
  return {
    expr: nums.map(n => `(${n})`).join("*"),
    note: "三角行列式 = 对角线元素之积"
  };
});

/* 数乘：(n 阶)方阵每个元素都乘以 k，|A| = v */
RULES.push(function detScaled(text) {
  const mn = text.match(/(\d+)\s*阶/);
  const mk = text.match(/每个元素都?乘以\s*(-?\d+(?:\.\d+)?)/);
  const mv = text.match(/\|A\|\s*=\s*(-?\d+(?:\.\d+)?)/);
  if (!mn || !mk || !mv) return null;
  const n = Number(mn[1]), k = Number(mk[1]), v = Number(mv[1]);
  if (!(n >= 1 && n <= 10)) return null;
  return { expr: `(${v})*(${k})^${n}`, note: `k 阶数乘：|kA| = k^${n}·|A|` };
});

/* 极限：sin ax / sin bx → a/b */
RULES.push(function limSinSin(text) {
  const m = text.match(/lim\s*\(\s*x\s*(?:→|->)\s*0\s*\)\s*sin\s*(\d*)\s*x\s*\/\s*sin\s*(\d*)\s*x/);
  if (!m) return null;
  const a = m[1] === "" ? 1 : Number(m[1]);
  const b = m[2] === "" ? 1 : Number(m[2]);
  if (!b) return null;
  return { expr: `(${a})/(${b})`, note: "sin ax ~ ax 后约去 x" };
});

/* 极限：tan ax / x → a */
RULES.push(function limTanX(text) {
  const m = text.match(/lim\s*\(\s*x\s*(?:→|->)\s*0\s*\)\s*tan\s*(\d*)\s*x\s*\/\s*x/);
  if (!m) return null;
  const a = m[1] === "" ? 1 : Number(m[1]);
  return { expr: `(${a})`, note: "tan ax ~ ax" };
});

/* 极限：tan ax / sin bx → a/b */
RULES.push(function limTanSin(text) {
  const m = text.match(/lim\s*\(\s*x\s*(?:→|->)\s*0\s*\)\s*tan\s*(\d*)\s*x\s*\/\s*sin\s*(\d*)\s*x/);
  if (!m) return null;
  const a = m[1] === "" ? 1 : Number(m[1]);
  const b = m[2] === "" ? 1 : Number(m[2]);
  if (!b) return null;
  return { expr: `(${a})/(${b})`, note: "tan ax ~ ax、sin bx ~ bx" };
});

/* 极限：(√(1+kx) − 1) / (mx) → k/(2m) */
RULES.push(function limSqrtLinear(text) {
  const m = text.match(/lim\s*\(\s*x\s*(?:→|->)\s*0\s*\)\s*\(\s*√\s*\(\s*1\s*\+\s*(-?\d+(?:\.\d+)?)\s*x\s*\)\s*-\s*1\s*\)\s*\/\s*\(?\s*(\d*)\s*x\s*\)?/);
  if (!m) return null;
  const k = Number(m[1]);
  const mm = m[2] === "" ? 1 : Number(m[2]);
  if (!mm) return null;
  return { expr: `(${k})/(2*(${mm}))`, note: "√(1+kx) − 1 ~ kx/2" };
});

/* 极限：(1 − cos kx)/x² → k²/2 */
RULES.push(function limOneMinusCos(text) {
  const m = text.match(/lim\s*\(\s*x\s*(?:→|->)\s*0\s*\)\s*\(\s*1\s*-\s*cos\s*(\d*)\s*x\s*\)\s*\/\s*x\s*(?:\^?\s*2|\u00b2)/);
  if (!m) return null;
  const k = m[1] === "" ? 1 : Number(m[1]);
  return { expr: `(${k})^2/2`, note: "1 − cos kx ~ (kx)²/2" };
});

/* 极限：有理式在 ∞ 处 → 最高次系数之比 */
RULES.push(function limRationalInf(text) {
  const m = text.match(/lim\s*\(\s*x\s*(?:→|->)\s*[+＋]?\s*[∞o]{1,2}\s*\)\s*\(\s*(-?\d+(?:\.\d+)?)\s*x\s*(?:\^?\s*2|\u00b2)?[^)]*\)\s*\/\s*\(\s*(-?\d+(?:\.\d+)?)\s*x\s*(?:\^?\s*2|\u00b2)?/);
  if (!m) return null;
  const a = Number(m[1]), c = Number(m[2]);
  if (!c) return null;
  return { expr: `(${a})/(${c})`, note: "同次有理式在 ∞ 处 = 最高次系数比" };
});

/* 极限：√(x²+kx) − x → k/2 */
RULES.push(function limSqrtMinusX(text) {
  const m = text.match(/lim\s*\(\s*x\s*(?:→|->)\s*[+＋]?\s*[∞o]{1,2}\s*\)\s*\(\s*√\s*\(\s*x\s*(?:\^?\s*2|\u00b2)\s*\+\s*(-?\d+(?:\.\d+)?)\s*x\s*\)\s*-\s*x\s*\)/);
  if (!m) return null;
  return { expr: `(${m[1]})/2`, note: "有理化后 = k/2" };
});

/* ---------- 主流程 ---------- */
function loadBank() {
  const bank = JSON.parse(fs.readFileSync(path.join(ROOT, "bank.json"), "utf8"));
  const out = [];
  Object.keys(bank).forEach(sub => (bank[sub] || []).forEach(p => {
    (p.questions || []).forEach((q, i) => {
      out.push({ sub: sub, paperId: p.id, code: "B_" + p.id, num: i + 1, q: q });
    });
  }));
  /* 内置套卷也一起 */
  const pctx = { console: { log() {} } };
  pctx.window = pctx;
  vm.createContext(pctx);
  ["papers_core.js", "papers_extra.js"].forEach(f => {
    const fp = path.join(ROOT, f);
    if (fs.existsSync(fp)) vm.runInContext(fs.readFileSync(fp, "utf8"), pctx, { filename: f });
  });
  Object.keys(pctx.PAPERS || {}).forEach(code => {
    (pctx.PAPERS[code].questions || []).forEach((q, i) => {
      out.push({ sub: "", paperId: code, code: code, num: i + 1, q: q });
    });
  });
  return out;
}

function build() {
  const items = loadBank();
  const entries = {};
  const hits = {};          /* 规则 → 命中数 */
  const mismatches = [];    /* 算出来和答案对不上 —— 这是本功能真正要抓的东西 */
  let verified = 0, skippedNoAnswer = 0;

  items.forEach(it => {
    const q = it.q;
    if (!q || !q.id) return;                    /* 没有稳定 ID 就没法锚定 verify */
    const ans = String(q.answer || "").trim();
    if (!ans) { skippedNoAnswer++; return; }
    const text = normStem(q.q);
    const opts = q.options || {};

    for (const rule of RULES) {
      let r = null;
      try { r = rule(text); } catch (e) { r = null; }
      if (!r || !r.expr) continue;

      let value;
      try { value = evalExpr(r.expr); } catch (e) { continue; }

      /* 答案可能多选（如 "AB"），verify 只对单选题有意义 */
      if (ans.length !== 1) continue;
      const picked = opts[ans];
      if (picked == null) continue;
      const expect = parseNumber(picked);
      if (expect == null) continue;             /* 选项不是纯数值，这套比不了 */

      const ruleName = rule.name;
      hits[ruleName] = (hits[ruleName] || 0) + 1;
      const entry = {
        id: q.id, code: it.code, num: it.num,
        rule: ruleName, expr: r.expr, note: r.note,
        value: value, expect: expect, answer: ans, picked: String(picked)
      };
      entries[q.id] = entry;
      verified++;
      if (!sameValue(value, expect)) mismatches.push(entry);
      break;                                     /* 一条规则命中就够 */
    }
  });

  return { entries, hits, mismatches, total: items.length, verified, skippedNoAnswer };
}

function main(argv) {
  const b = build();
  const out = {
    _说明: [
      "每道「能独立再算一遍」的题的 verify：expr 是生成规则给出的算式，value 是算出来的值。",
      "由 scripts/build-verify.js 生成，不要手改。",
      "value 必须等于 answer 指向的选项数值；不等就是在描述「题目很可能错了」。",
    ],
    version: 1,
    generatedAt: new Date().toISOString(),
    coverage: { total: b.total, verified: b.verified },
    /* 算出来和答案对不上的题。这不是机器的判决，是「值得人看一眼」的清单：
       可能是题库抄错，也可能是规则理解错了题型。两种都该被人看一眼。 */
    mismatches: b.mismatches.map(m => ({
      id: m.id, rule: m.rule, expr: m.expr, value: m.value,
      answer: m.answer, picked: m.picked, note: m.note
    })),
    entries: b.entries,
  };

  const strict = argv.includes("--strict");

  if (argv.includes("--check")) {
    if (!fs.existsSync(OUT)) { console.error("  ✗ verify.json 不存在，跑 node scripts/build-verify.js"); return 1; }
    const cur = JSON.parse(fs.readFileSync(OUT, "utf8"));
    if (JSON.stringify(cur.entries) !== JSON.stringify(out.entries)) {
      console.error("  ✗ verify.json 与题库不同步，跑 node scripts/build-verify.js"); return 1;
    }
    const bad = b.mismatches.length;
    console.log("  ✓ verify.json 与题库一致（" + b.verified + "/" + b.total + " 可验证" +
                (bad ? "，其中 " + bad + " 条算出来和答案不一致，见 verify.json 的 mismatches" : "") + "）");
    return (strict && bad) ? 1 : 0;
  }

  fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + "\n", "utf8");

  if (argv.includes("--report") || true) {
    console.log("=== verify 生成 ===");
    console.log("  题数 " + b.total + " / 可机器验证 " + b.verified +
                "（" + (b.verified / b.total * 100).toFixed(1) + "%）");
    const names = Object.keys(b.hits).sort((x, y) => b.hits[y] - b.hits[x]);
    if (names.length) {
      console.log("  命中规则：");
      names.forEach(n => console.log("    " + n.padEnd(18) + b.hits[n] + " 题"));
    } else {
      console.log("  没有任何规则命中");
    }
    if (b.mismatches.length) {
      console.log("\n  ⚠ 算出来和答案不一致 " + b.mismatches.length + " 条（这才是要看的）：");
      b.mismatches.slice(0, 15).forEach(m =>
        console.log("    " + m.id + "  算得 " + m.value + " / 答案选 " + m.answer +
                    " = " + m.picked + "  [" + m.rule + "]"));
    }
    console.log("\n  verify.json 体积 " + (fs.statSync(OUT).size / 1024).toFixed(1) + " KB");
  }
  return b.mismatches.length ? 1 : 0;
}

module.exports = { build, RULES };
if (require.main === module) process.exitCode = main(process.argv.slice(2));
