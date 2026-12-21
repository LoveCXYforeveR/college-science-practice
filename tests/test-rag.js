/* RAG 检索与证据包回归（2026-12-21）
 * 不联网：加载真实知识库数据（knowledge/prereq/hints/lessons/teach_refs）+ retrieval.js，
 * 验证：考点解析、先修/同类题/提示/讲解/网课六类证据、排序截断、无命中空包、
 *       buildFor 端点取字段、payload 白名单、evidenceHTML 转义与文案。
 * 跑法：node tests/test-rag.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra).slice(0, 260) : "")); }
}

/* 小样本 PAPERS：复用真实 Q_ATOM 映射，保证「同类题」检索走真路径 */
const ctx = { console, JSON, Object, Array, String, Number, Math, Date, RegExp, parseInt, isNaN };
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ["knowledge.js", "prereq.js", "hints_by_atom.js", "lessons_by_atom.js", "teach_refs.js"]) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, f), "utf8"), ctx, { filename: f });
}
ctx.PAPERS = {
  B_gs_limit: {
    subject: "高等数学", label: "函数与极限", bank: true,
    questions: [
      { num: 1, question: "求函数 f(x) = √(1 - x²) 的定义域。", options: { A: "[-1,1]", B: "(-1,1)", C: "[0,1]", D: "R" }, answer: "A" },
      { num: 2, question: "当 x→0 时，与 x 等价的无穷小是（ ）。", options: { A: "sin 2x", B: "tan x", C: "1 - cos x", D: "ln(1+x²)" }, answer: "B" },
      { num: 3, question: "求 lim(x→0) sin 3x / tan 5x。", options: { A: "3/5", B: "5/3", C: "1", D: "0" }, answer: "A" }
    ]
  }
};
vm.runInContext(fs.readFileSync(path.join(ROOT, "retrieval.js"), "utf8"), ctx, { filename: "retrieval.js" });
const RAG = ctx.CoachRAG;

console.log("=== 1. 考点解析（atom / kp / 别名 / 题干） ===");
ok(RAG.resolveAtom({ atom: "equiv_inf" }) === "equiv_inf", "显式 atom 直接命中");
ok(RAG.resolveAtom({ kp: "函数定义域、值域与函数概念" }) === "domain", "kp 全名 → domain", RAG.resolveAtom({ kp: "函数定义域、值域与函数概念" }));
ok(RAG.resolveAtom({ kp: "等价无穷小替换" }) === "equiv_inf", "kp 别名 → equiv_inf", RAG.resolveAtom({ kp: "等价无穷小替换" }));
ok(RAG.resolveAtom({ question: "求函数 y = ln x 的定义域" }) === "domain", "题干里含考点名/别名 → domain", RAG.resolveAtom({ question: "求函数 y = ln x 的定义域" }));
ok(RAG.resolveAtom({ kp: "完全不存在xyz" }) === "", "匹配不到 → 空串（不乱猜）");

console.log("\n=== 2. 六类证据与排序截断 ===");
const ev1 = RAG.build({ atom: "domain", subject: "高等数学", limit: 8 });
const types1 = ev1.items.map(x => x.type);
ok(ev1.atom === "domain" && ev1.items.length >= 3, "domain 检索到多条证据", { n: ev1.items.length, types: types1 });
ok(types1[0] === "atom", "第一条是考点本身", types1);
ok(types1.includes("similar"), "含同类题证据（来自题库 + Q_ATOM）", types1);
ok(ev1.items.some(x => x.type === "similar" && /B_gs_limit-1/.test(x.ref || "")), "同类题命中 B_gs_limit 第 1 题", ev1.items.map(x => x.ref));
ok(types1.includes("hint"), "含提示要点（L1/L2）");
ok(types1.includes("course"), "含网课分P（B 站外链）");
ok(ev1.items.some(x => x.type === "course" && /bilibili\.com\/video\/BV/.test(x.text)), "网课证据带 B 站链接");
ok(ev1.text.length <= RAG._internals.MAX_CHARS && ev1.items.length <= RAG._internals.MAX_ITEMS, "总字数 ≤1200、条数 ≤8", { chars: ev1.text.length, n: ev1.items.length });
ok(ev1.chars === ev1.text.length, "chars 与 text 长度一致");

const evPre = RAG.build({ atom: "limit_concept", subject: "高等数学" });
ok(evPre.items.some(x => x.type === "prereq" && /domain|定义域/.test(x.text)), "limit_concept 带先修 domain 证据", evPre.items.map(x => x.type + ":" + x.text));
const evLes = RAG.build({ atom: "equiv_inf", subject: "高等数学" });
ok(evLes.items.some(x => x.type === "lesson"), "equiv_inf 带讲解证据（LESSONS_BY_ATOM）", evLes.items.map(x => x.type));
ok(evLes.items.some(x => x.type === "similar" && /B_gs_limit-2/.test(x.ref || "")), "equiv_inf 同类题命中第 2 题", evLes.items.filter(x => x.type === "similar").map(x => x.ref));

console.log("\n=== 3. 无命中 / 不编造 ===");
const evNone = RAG.build({ subject: "高等数学", kp: "量子力学xyz", question: "薛定谔方程" });
ok(evNone.atom === "" && evNone.items.length === 0 && evNone.text === "", "查不到就空包，不编依据", evNone);

console.log("\n=== 4. buildFor / payload / evidenceHTML ===");
const evAsk = RAG.buildFor("ask", { subject: "高等数学", kp: "等价无穷小替换", question: "为什么 sin x 可以换成 x？" });
ok(evAsk.atom === "equiv_inf" && evAsk.items.length >= 3, "buildFor(ask) 从 kp 构建证据", evAsk.atom);
const pl = RAG.payload(evAsk);
ok(pl && Array.isArray(pl.items) && pl.items.length <= 8 && pl.text.length <= 1500, "payload 白名单字段且截断");
ok(pl.items.every(x => x.type && x.label && x.text && typeof x.ref === "string"), "payload 每条只含 type/label/text/ref");
const html = RAG.evidenceHTML(evAsk);
ok(/class="ev-box"/.test(html) && /<summary>/.test(html) && /依据/.test(html), "evidenceHTML 输出可展开证据条");
ok(/考点 1/.test(html) && /网课 1|网课 2/.test(html), "证据条摘要带分类计数", html.slice(0, 160));
const evil = RAG.evidenceHTML({ atom: "", subject: "", text: "", items: [{ type: "atom", label: "<b>x</b>", text: "<script>alert(1)</script>" }] });
ok(!/<script>/.test(evil) && /&lt;script&gt;/.test(evil), "evidenceHTML 转义 HTML（防注入）", evil.slice(0, 180));
ok(RAG.evidenceHTML(null) === "" && RAG.evidenceText(null) === "" && RAG.payload(null) === null, "空证据返回空串/null");

console.log("\n=== 5. 性能与稳定 ===");
const t0 = Date.now();
for (let i = 0; i < 20; i++) RAG.build({ subject: "高等数学", atom: "equiv_inf", question: "sin x / x" });
const ms = Date.now() - t0;
ok(ms < 800, "20 次检索 " + ms + "ms（单次 <40ms）", ms);
const a = JSON.stringify(RAG.build({ atom: "domain", subject: "高等数学" }));
const b = JSON.stringify(RAG.build({ atom: "domain", subject: "高等数学" }));
ok(a === b, "同一输入结果确定（可复现）");

console.log("\n" + (fail ? "✗ 有 " + fail + " 项失败（通过 " + pass + " 项）" : "✓ RAG 检索回归全部通过（" + pass + " 项）"));
process.exitCode = fail ? 1 : 0;
