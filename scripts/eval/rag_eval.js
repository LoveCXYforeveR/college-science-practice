#!/usr/bin/env node
/* R5 · RAG 检索抽查（固定 12 条查询 + 1 条负例；离线、确定、可复现）
 *
 * 验证：
 *   1. 考点能解析（显式 atom / 考点全名 / 题干关键词 / 别名）
 *   2. 六类证据（考点 / 先修 / 同类题 / 提示 / 讲解 / 网课）能命中且排序稳定
 *   3. 证据包 ≤8 条、≤1200 字（界面展示口径），payload 文本 ≤1500
 *   4. 查不到就空包，不编来源
 *
 * 用法：node scripts/eval/rag_eval.js [--json] [--out result.json]
 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ROOT = path.resolve(__dirname, "..", "..");

const ctx = { console, String, Math, Object, Array, Number, JSON, Date, RegExp };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
["knowledge.js", "prereq.js", "teach_refs.js", "hints_by_atom.js", "lessons_by_atom.js", "papers_core.js", "papers_extra.js", "bank.js"].forEach(f => {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) return;
  try { vm.runInContext(fs.readFileSync(p, "utf8"), ctx, { filename: f }); } catch (e) { console.error("加载失败 " + f + "：" + e.message); }
});
if (typeof ctx.buildBankPapers === "function") { try { ctx.buildBankPapers(); } catch (e) {} }
vm.runInContext(fs.readFileSync(path.join(ROOT, "retrieval.js"), "utf8"), ctx, { filename: "retrieval.js" });
const RAG = ctx.CoachRAG;

const QUERIES = [
  { id: "Q01", kind: "显式 atom", subject: "高等数学", atom: "equiv_inf", desc: "等价无穷小替换" },
  { id: "Q02", kind: "考点全名", subject: "高等数学", kp: "牛顿–莱布尼茨公式计算定积分", desc: "定积分计算" },
  { id: "Q03", kind: "题干关键词", subject: "高等数学", question: "求极限 lim(x→0) (e^x - 1 - x)/x^2，用洛必达法则", desc: "洛必达法则" },
  { id: "Q04", kind: "考点全名", subject: "线性代数", kp: "行列式的计算（对角线 / 降阶）", desc: "行列式计算" },
  { id: "Q05", kind: "显式 atom", subject: "线性代数", atom: "rank_calc", desc: "矩阵求秩" },
  { id: "Q06", kind: "题干关键词", subject: "线性代数", question: "求矩阵的特征值与特征向量", desc: "特征值" },
  { id: "Q07", kind: "考点全名", subject: "大学物理", kp: "匀变速速度公式 v = v₀ + at", desc: "匀变速速度" },
  { id: "Q08", kind: "显式 atom", subject: "大学物理", atom: "new_fma", desc: "牛顿第二定律" },
  { id: "Q09", kind: "题干关键词", subject: "大学物理", question: "光滑水平面上两球碰撞，满足动量守恒，求碰后速度", desc: "动量守恒" },
  { id: "Q10", kind: "考点全名", subject: "大学化学", kp: "物质的量与化学计量", desc: "物质的量" },
  { id: "Q11", kind: "显式 atom", subject: "大学化学", atom: "chem_equilibrium", desc: "化学平衡移动" },
  { id: "Q12", kind: "buildFor 模拟拍题补讲", subject: "高等数学", kp: "等价无穷小替换", question: "求 lim sin3x/sin5x", desc: "remedy 场景" },
  { id: "N01", kind: "负例（无此考点）", subject: "高等数学", question: "量子力学薛定谔方程的本征值怎么求", desc: "应返回空包" }
];

if (!RAG) { console.error("retrieval.js 未加载成功"); process.exit(1); }

const rows = [];
let pass = 0;
const t0 = Date.now();
QUERIES.forEach(q => {
  const input = { subject: q.subject, atom: q.atom || "", kp: q.kp || "", question: q.question || "", context: "" };
  const ev = RAG.build(input);
  const c = RAG.counts(ev);
  const isNeg = q.id === "N01";
  const payload = RAG.payload(ev);
  const html = RAG.evidenceHTML(ev);
  const checks = {
    resolved: isNeg ? ev.atom === "" : !!ev.atom,
    itemsOk: isNeg ? ev.items.length === 0 : ev.items.length > 0,
    sizeOk: ev.items.length <= 8 && ev.chars <= 1200,
    payloadOk: isNeg ? payload === null : (!!payload && payload.text.length <= 1500 && payload.items.length <= 8),
    htmlOk: isNeg ? html === "" : /class="ev-box"/.test(html),
    deterministic: JSON.stringify(ev) === JSON.stringify(RAG.build(input))
  };
  const ok = Object.keys(checks).every(k => checks[k]);
  if (ok) pass++;
  rows.push({
    id: q.id, kind: q.kind, desc: q.desc, subject: q.subject, atom: ev.atom || "",
    items: ev.items.length, chars: ev.chars, cats: c, first: ev.items[0] ? ev.items[0].label : "",
    ok: ok, checks: checks
  });
  console.log((ok ? "✓ " : "✗ ") + q.id + " " + q.desc.padEnd(12, " ") + " → " + (ev.atom || "（空）").padEnd(18, " ") +
    " 证据 " + ev.items.length + " 条 / " + ev.chars + " 字 · " + ev.items.map(x => x.type).join(",") + (ok ? "" : "  " + JSON.stringify(checks)));
});
const ms = Date.now() - t0;
const hit = rows.filter(r => r.id !== "N01" && r.ok).length;
const chars = rows.filter(r => r.id !== "N01").map(r => r.chars);
const catTotal = { atom: 0, prereq: 0, similar: 0, hint: 0, lesson: 0, course: 0 };
rows.forEach(r => Object.keys(catTotal).forEach(k => { if (r.cats && r.cats[k]) catTotal[k]++; }));
console.log("\n抽查通过 " + pass + "/" + QUERIES.length + "；正例命中率 " + hit + "/" + (QUERIES.length - 1) +
  "；平均 " + Math.round(chars.reduce((a, b) => a + b, 0) / chars.length) + " 字 / 最多 " + Math.max.apply(null, chars) +
  " 字；总耗时 " + ms + "ms（" + QUERIES.length + " 条）");
console.log("类别覆盖（命中的查询数）：" + Object.keys(catTotal).map(k => k + " " + catTotal[k]).join(" · "));

const out = { generatedAt: new Date().toISOString(), queries: QUERIES.length, pass: pass, hitRate: hit + "/" + (QUERIES.length - 1), avgChars: Math.round(chars.reduce((a, b) => a + b, 0) / chars.length), maxChars: Math.max.apply(null, chars), elapsedMs: ms, catCoverage: catTotal, rows: rows };
const outArg = process.argv.indexOf("--out");
if (outArg >= 0 && process.argv[outArg + 1]) fs.writeFileSync(process.argv[outArg + 1], JSON.stringify(out, null, 1));
if (process.argv.indexOf("--json") >= 0) console.log(JSON.stringify(out, null, 1));
process.exitCode = pass === QUERIES.length ? 0 : 1;
