#!/usr/bin/env node
/* E2 · AI 生成质量 rubric 抽评（30–50 条真实样本；规则自动评分 + 输出 CSV）
 *
 * 输入：scripts/eval/data/quality_samples.json（真实 Key 抽样；字段见 quality_sample_run 脚本）
 * 输出：scripts/eval/quality_rubric.csv（每条 5 维：结构合规 / 公式规范 / 内容完整 / 不照抄原题 / 长度适中）
 *
 * 口径：
 *   - 只评「能由规则客观判定」的维度；学科准确性需要人工复核（CSV 留空列，不冒充已评）
 *   - 样本 <30 条 → 汇总里明确写「样本不足」，不硬报通过率
 *
 * 用法：node scripts/eval/quality_sample.js [--in 其它样本.json] [--out 其它.csv]
 */
"use strict";
const fs = require("fs");
const path = require("path");
const DATA = path.join(__dirname, "data");

function arg(name, def) {
  const i = process.argv.indexOf(name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : def;
}
const IN = arg("--in", path.join(DATA, "quality_samples.json"));
const OUT = arg("--out", path.join(__dirname, "quality_rubric.csv"));

function norm(s) {
  return String(s == null ? "" : s).toLowerCase().replace(/[\s，。；：、,.!?！？（）()\[\]【】"'"'`:：]/g, "");
}
function str(s) { return typeof s === "string" ? s.trim() : ""; }
function balanced(s) {
  const t = String(s || "");
  if (/<script|<img\s|<b>/i.test(t)) return false;
  const dollars = (t.match(/\$/g) || []).length;
  if (dollars % 2 !== 0) return false;
  if (/\\frac/.test(t) && !/\$/.test(t)) return false;
  const opens = (t.match(/\\left(?![a-zA-Z])/g) || []).length, closes = (t.match(/\\right(?![a-zA-Z])/g) || []).length;
  if (opens !== closes) return false;
  return true;
}
function textsOf(o, out) {
  out = out || [];
  if (typeof o === "string") out.push(o);
  else if (Array.isArray(o)) o.forEach(x => textsOf(x, out));
  else if (o && typeof o === "object") Object.keys(o).forEach(k => textsOf(o[k], out));
  return out;
}

function judge(s) {
  const d = s.data || {};
  const input = s.input || {};
  const c = { struct: false, formula: false, complete: false, original: false, length: false };
  const notes = [];
  if (!s.ok || !d) { notes.push("调用失败：" + (s.error || "无返回")); return { c: c, notes: notes }; }
  const allTxt = textsOf(d).join("\n");
  c.formula = balanced(allTxt);
  if (!c.formula) notes.push("公式/标签检查未过");

  if (s.api === "check") {
    const items = Array.isArray(d.items) ? d.items : [];
    c.struct = items.length >= 1 && items.length <= 2 && items.every(it =>
      it && str(it.q) && it.options && typeof it.options === "object" && Object.keys(it.options).length >= 2 &&
      str(it.answer) && it.options[str(it.answer).toUpperCase()] != null && (it.kind === "concept" || it.kind === "calc"));
    c.complete = items.length > 0 && items.every(it => str(it.why).length >= 4) && items.some(it => it.kind === "concept") && items.some(it => it.kind === "calc");
    c.original = items.length > 0 && items.every(it => norm(it.q) !== norm(input) && norm(it.q).indexOf(norm(input)) < 0);
    c.length = items.every(it => str(it.q).length <= 600 && str(it.why).length <= 400 && Object.keys(it.options || {}).every(k => str(it.options[k]).length <= 300));
    if (!c.struct) notes.push("题目结构不完整");
    if (!c.complete) notes.push("缺少 why 或 concept/calc 未各 1 道");
    if (!c.original) notes.push("题干疑似照抄原题");
  } else if (s.api === "remedy") {
    const v = d.variant;
    const causeOk = ["knowledge", "concept", "method", "execution", "reading", ""].indexOf(str(d.cause)) >= 0;
    const vOk = v && str(v.q) && v.options && typeof v.options === "object" && Object.keys(v.options).length >= 2 && str(v.answer) && v.options[str(v.answer).toUpperCase()] != null;
    c.struct = causeOk && !!str(d.diagnosis) && !!str(d.lesson) && !!vOk;
    c.complete = str(d.diagnosis).length >= 6 && str(d.lesson).length >= 10 && !!vOk && str(v.why).length >= 2;
    c.original = vOk ? (norm(v.q) !== norm(input) && norm(v.q).indexOf(norm(input)) < 0) : false;
    c.length = str(d.diagnosis).length <= 300 && str(d.lesson).length <= 600 && (!v || str(v.q).length <= 600);
    if (!c.struct) notes.push("补讲结构不完整（诊断/补讲/合法变式）");
    if (!c.complete) notes.push("补讲内容偏少或变式缺 why");
    if (!c.original) notes.push("变式题干疑似照抄原题");
  } else if (s.api === "similar") {
    const o = d.options || {};
    const keys = Object.keys(o).sort().join("");
    c.struct = !!str(d.question) && keys === "ABCD" && Object.keys(o).every(k => str(o[k])) && str(d.answer) && o[str(d.answer).toUpperCase()] != null;
    c.complete = str(d.explanation).length >= 6;
    c.original = !!str(d.question) && norm(d.question) !== norm(input) && norm(d.question).indexOf(norm(input)) < 0 && norm(d.options ? Object.values(o).join("|") : "") !== norm(input);
    c.length = str(d.question).length <= 600 && str(d.explanation).length <= 800;
    if (!c.struct) notes.push("同类题缺 4 个选项或答案无效");
    if (!c.complete) notes.push("缺少解析");
    if (!c.original) notes.push("题干疑似照抄原题");
  } else if (s.api === "ask") {
    const a = str(d.answer);
    c.struct = a.length >= 15;
    c.complete = a.length >= 30 && /[\u4e00-\u9fa5]/.test(a);
    c.original = true;
    c.length = a.length <= 1500;
    if (!c.complete) notes.push("回答偏短或非中文");
  } else {
    notes.push("未知端点 " + s.api);
    return { c: c, notes: notes };
  }
  return { c: c, notes: notes };
}

function csvCell(v) {
  const s = String(v == null ? "" : v);
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

if (!fs.existsSync(IN)) {
  console.log("样本不足：找不到 " + IN + "（未做真实抽样；不编造样本）");
  process.exit(0);
}
const pack = JSON.parse(fs.readFileSync(IN, "utf8").replace(/^\uFEFF/, ""));
const samples = Array.isArray(pack.samples) ? pack.samples : [];
if (!samples.length) { console.log("样本不足：样本文档为空"); process.exit(0); }

const rows = [];
const dims = ["struct", "formula", "complete", "original", "length"];
const dimLabel = { struct: "结构合规", formula: "公式规范", complete: "内容完整", original: "不照抄原题", length: "长度适中" };
const dimPass = { struct: 0, formula: 0, complete: 0, original: 0, length: 0 };
const byApi = {};
let allPass = 0, okN = 0;

samples.forEach(s => {
  const r = judge(s);
  const pass = dims.every(k => r.c[k]);
  if (s.ok) okN++;
  if (pass) allPass++;
  dims.forEach(k => { if (r.c[k]) dimPass[k]++; });
  const b = byApi[s.api] || (byApi[s.api] = { n: 0, ok: 0, allPass: 0, ms: [] });
  b.n++; if (s.ok) { b.ok++; b.ms.push(s.ms || 0); } if (pass) b.allPass++;
  rows.push({
    id: s.id, api: s.api, subject: s.subject || "", kp: s.kp || "", ms: s.ms || 0,
    input: String(s.input || "").slice(0, 60).replace(/\s+/g, " "),
    c: r.c, pass: pass, notes: r.notes.join("；")
  });
});

const head = ["编号", "端点", "学科", "考点", "输入摘要", "耗时ms", "结构合规", "公式规范", "内容完整", "不照抄原题", "长度适中", "5维全过", "问题备注", "人工准确性复核(待填)"];
const lines = [head.join(",")];
rows.forEach(r => lines.push([
  r.id, r.api, r.subject, r.kp, r.input, r.ms,
  dimLabel.struct + ":" + (r.c.struct ? "1" : "0"),
  dimLabel.formula + ":" + (r.c.formula ? "1" : "0"),
  dimLabel.complete + ":" + (r.c.complete ? "1" : "0"),
  dimLabel.original + ":" + (r.c.original ? "1" : "0"),
  dimLabel.length + ":" + (r.c.length ? "1" : "0"),
  r.pass ? "是" : "否", r.notes, ""
].map(csvCell).join(",")));
fs.writeFileSync(OUT, "\uFEFF" + lines.join("\r\n") + "\r\n", "utf8");

const n = samples.length;
console.log("=== E2 · 生成质量 rubric（规则自动 5 维） ===");
console.log("样本 " + n + " 条（调用成功 " + okN + "/" + n + "）· 抽样时间 " + (pack.at || "未记") + " · 模型 " + (pack.model || "未记"));
console.log("5 维全部通过：" + allPass + "/" + n + "（" + (allPass / n * 100).toFixed(1) + "%）");
dims.forEach(k => console.log("  " + dimLabel[k] + "：" + dimPass[k] + "/" + n + "（" + (dimPass[k] / n * 100).toFixed(1) + "%）"));
Object.keys(byApi).forEach(k => {
  const b = byApi[k];
  const avg = b.ms.length ? Math.round(b.ms.reduce((a, x) => a + x, 0) / b.ms.length) : 0;
  console.log("  " + k.padEnd(8) + " " + b.allPass + "/" + b.n + " 全过 · 平均 " + avg + "ms");
});
const bad = rows.filter(r => !r.pass);
if (bad.length) {
  console.log("未全过明细：");
  bad.forEach(r => console.log("  " + r.id + " [" + r.api + "] " + r.notes));
}
console.log("样本量：" + (n >= 30 ? "达标（30–50）" : "样本不足（" + n + " < 30），结论仅作参考"));
console.log("人工准确性复核：0 条（CSV 末列留空待人工填；不冒充已复核）");
console.log("CSV → " + OUT);
