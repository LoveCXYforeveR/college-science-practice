/* 为每个原子考点挑一道「诊断题」。
 *
 * 为什么需要：考点掌握度是从答题记录算的，没做过的考点就是「未知」。
 * 但用户点一个没做过的考点时，直接开练十道太慢——先做一道诊断题，
 * 对了就说明基础还在，错了才值得练。这和参考项目每个知识点内嵌
 * diagnostic_question 是同一个思路。
 *
 * 挑选规则（不做难度预测，只看能不能当「代表」）：
 *   1. 该考点下必须有题
 *   2. 有解析（没解析的诊断题，错了也不知道为什么）
 *   3. 题干长度 24–220 字（太短没信息量，太长不适合快速判断）
 *   4. 优先单选题（最标准，不会被多选/判断题的格式干扰）
 *   5. 同分时取题干长度最接近 70 字的（接近常见题的体量）
 *
 * 用法：node scripts/build-diagnostic.js [--check]
 *   --check  只检查 diagnostic.json 是否与题库同步，不写文件（CI 用）
 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(process.env.PUBLISH_ROOT || path.resolve(__dirname, ".."));
const OUT = path.join(ROOT, "diagnostic.json");
const OUT_JS = path.join(ROOT, "diagnostic.js");

function loadKnowledge() {
  const ctx = { console: { log() {} } };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "knowledge.js"), "utf8"), ctx, { filename: "knowledge.js" });
  if (!ctx.ATOM_KB || !ctx.Q_ATOM) throw new Error("knowledge.js 缺少 ATOM_KB / Q_ATOM");
  return { ATOM_KB: ctx.ATOM_KB, Q_ATOM: ctx.Q_ATOM };
}

/* "B_gs_limit-12" → { code: "B_gs_limit", num: 12 } */
function splitKey(k) {
  const i = k.lastIndexOf("-");
  if (i <= 0) return null;
  const num = Number(k.slice(i + 1));
  if (!Number.isFinite(num)) return null;
  return { code: k.slice(0, i), num: num };
}

function collect() {
  const { ATOM_KB, Q_ATOM } = loadKnowledge();
  const bank = JSON.parse(fs.readFileSync(path.join(ROOT, "bank.json"), "utf8"));

  /* 题库有两批：bank.json（44 个知识点卷）+ papers_core/extra（5 个内置套卷）。
     Q_ATOM 里两者都有映射（如 B-4 是内置卷 B 的第 4 题），
     只读 bank.json 会让「题挂在套卷上」的考点一个候选都找不到。 */
  const pctx = { console: { log() {} } };
  pctx.window = pctx;
  vm.createContext(pctx);
  ["papers_core.js", "papers_extra.js"].forEach(f => {
    const p = path.join(ROOT, f);
    if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, "utf8"), pctx, { filename: f });
  });
  const PAPERS = pctx.PAPERS || {};

  /* 建 code → { num → question } 的查找表。
     两个坑都在这里：
     ① bank.json 里卷 id 是裸的 gs_limit，而 Q_ATOM / 页面的 code 是 B_gs_limit
        （buildBankPapers 统一加了 B_ 前缀），两个都登记；
     ② bank.json 的题**没有 num 字段** —— num 是运行时按数组下标赋的
        （见 index.html buildBankPapers 的 num: i+1）。这里必须自己按下标算，
        不能读 q.num，否则整张表都落在 undefined 上。 */
  const byCode = {};
  Object.keys(bank).forEach(sub => (bank[sub] || []).forEach(p => {
    const m = {};
    (p.questions || []).forEach((q, i) => { m[i + 1] = q; });
    byCode[p.id] = m;
    byCode["B_" + p.id] = m;
  }));
  /* 内置套卷：code 就是 A / B / C / D / G1，不加前缀 */
  Object.keys(PAPERS).forEach(code => {
    const m = {};
    (PAPERS[code].questions || []).forEach((q, i) => { m[i + 1] = q; });
    byCode[code] = m;
  });

  /* 每个考点下所有候选题 */
  const pool = {};
  Object.keys(Q_ATOM).forEach(k => {
    const atom = Q_ATOM[k];
    if (!atom) return;
    const sp = splitKey(k);
    if (!sp) return;
    const q = byCode[sp.code] && byCode[sp.code][sp.num];
    if (!q) return;
    /* OCR 碎片题（题干是解析/答案键）不能当诊断题：它与 disabled 过滤保持一致 */
    if (q.disabled) return;
    (pool[atom] = pool[atom] || []).push({ code: sp.code, num: sp.num, q: q });
  });

  function score(it) {
    const q = it.q;
    const len = String(q.q || "").length;
    const hasExp = String(q.explanation || "").trim().length >= 8;
    const isSingle = (q.type || "single") === "single";
    const lenOk = len >= 24 && len <= 220;
    /* 硬条件不满足直接出局 */
    if (!hasExp || !lenOk) return -1;
    let s = 0;
    if (isSingle) s += 10;
    s += Math.max(0, 10 - Math.abs(len - 70) / 12);   /* 越接近 70 字越高 */
    return s;
  }

  const pick = {};
  const missing = [];
  const atoms = Object.keys(ATOM_KB).filter(id => id !== "general");
  atoms.forEach(atom => {
    const list = (pool[atom] || []).slice();
    if (!list.length) { missing.push(atom); return; }

    /* 三级挑选。为什么要有回退：题少的考点（比如 limit_one_side 只有 1 道题）
       用严格条件会一个都选不出，覆盖率掉到 97%——而「每个考点都有诊断题」
       这件事本身是硬要求，宁可退一步选一道差一点的，
       也不能让某个考点在「诊断」这个入口上直接缺席。 */
    const strict = list.map(it => ({ it: it, s: score(it) }))
                      .filter(x => x.s >= 0)
                      .sort((a, b) => b.s - a.s);
    let best = strict.length ? strict[0].it : null;

    if (!best) {
      /* 二级：只要有题有解析就收 */
      const loose = list.filter(it =>
        String(it.q.q || "").trim().length >= 8 &&
        String(it.q.explanation || "").trim().length >= 4);
      best = loose.length ? loose[0] : null;
    }
    if (!best) best = list[0];          /* 三级：兜底，总比空着强 */

    pick[atom] = { code: best.code, num: best.num, qid: best.q.id || "" };
  });

  return { atoms: atoms, pick: pick, missing: missing, pool: pool };
}

function build() {
  const r = collect();
  const out = {
    _说明: [
      "每个原子考点的诊断题：先做这一道，对了说明基础还在，错了才值得开练。",
      "由 scripts/build-diagnostic.js 生成，不要手改。",
    ],
    version: 1,
    generatedAt: new Date().toISOString(),
    picks: r.pick,
  };
  return { out: out, stats: { atoms: r.atoms.length, picked: Object.keys(r.pick).length, missing: r.missing } };
}

function main(argv) {
  const { out, stats } = build();
  if (argv.includes("--check")) {
    if (!fs.existsSync(OUT)) { console.error("  ✗ diagnostic.json 不存在，跑 node scripts/build-diagnostic.js"); return 1; }
    const cur = JSON.parse(fs.readFileSync(OUT, "utf8"));
    const a = JSON.stringify(cur.picks), b = JSON.stringify(out.picks);
    if (a !== b) { console.error("  ✗ diagnostic.json 与题库不同步，跑 node scripts/build-diagnostic.js"); return 1; }
    console.log("  ✓ diagnostic.json 与题库一致（" + stats.picked + "/" + stats.atoms + "）");
    return stats.missing.length ? 1 : 0;
  }
  fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + "\n", "utf8");
  /* 运行时形态：APK 里是 file://，fetch 不通，做成 <script> 最稳 */
  fs.writeFileSync(OUT_JS,
    "/* 由 scripts/build-diagnostic.js 生成，不要手改。数据源同 diagnostic.json */\n" +
    "var DIAGNOSTIC = " + JSON.stringify(out) + ";\n" +
    "if (typeof window !== \"undefined\") { window.DIAGNOSTIC = DIAGNOSTIC; }\n", "utf8");
  console.log("diagnostic.json 已生成");
  console.log("  考点 " + stats.atoms + " / 选到诊断题 " + stats.picked +
              " / 没选到 " + stats.missing.length);
  if (stats.missing.length) {
    console.log("  没选到的考点（该考点下没有满足条件的题）：");
    stats.missing.slice(0, 20).forEach(id => console.log("    - " + id));
  }
  console.log("  体积 " + (fs.statSync(OUT).size / 1024).toFixed(1) + " KB");
  return stats.missing.length ? 1 : 0;
}

module.exports = { build, collect };
if (require.main === module) process.exitCode = main(process.argv.slice(2));
