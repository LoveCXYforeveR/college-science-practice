#!/usr/bin/env node
/* K4 · 知识追踪校准与规则基线对比（只读真实学习记录；样本不足就明说，不编 Brier）
 *
 * 数据来源（按顺序读取并去重）：
 *   - 作品-桌面版/我的记录.json
 *   - 作品-桌面版/记录快照/*.json（最近 10 份）
 *   - 或命令行传入的记录 JSON：node scripts/eval/kt_calibrate.js a.json b.json
 *
 * 指标（真实日志 ≥20 条才计算；70% 训练 / 30% 时间切分验证）：
 *   - 概率模型 Brier（BKT 掌握度 × 遗忘衰减）
 *   - 规则基线 Brier（三态：known 0.85 / shaky 0.5 / unknown 0.15）
 *   - improvement = baselineBrier - modelBrier（正数表示概率模型更准）
 *
 * 用法：node scripts/eval/kt_calibrate.js [--json] [记录.json ...]
 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ROOT = path.resolve(__dirname, "..", "..");
const DESK = path.join(ROOT, "..", "作品-桌面版");

const files = process.argv.slice(2).filter(a => !/^--/.test(a));
const SRC = [];
if (files.length) files.forEach(f => SRC.push(f));
else {
  const main = path.join(DESK, "我的记录.json");
  if (fs.existsSync(main)) SRC.push(main);
  const snapDir = path.join(DESK, "记录快照");
  if (fs.existsSync(snapDir)) fs.readdirSync(snapDir).filter(f => /\.json$/i.test(f)).sort().slice(-10).forEach(f => SRC.push(path.join(snapDir, f)));
}

const ctx = { console, String, Math, Object, Array, Number, JSON, Date, RegExp };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
["knowledge.js"].forEach(f => {
  const p = path.join(ROOT, f);
  if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, "utf8"), ctx, { filename: f });
});
vm.runInContext(fs.readFileSync(path.join(ROOT, "kt_model.js"), "utf8"), ctx, { filename: "kt_model.js" });
const KT = ctx.CoachKT;
if (!KT) { console.error("kt_model.js 加载失败"); process.exit(1); }

const seen = new Set();
const events = [];
let usedFiles = 0;
SRC.forEach(fp => {
  let d;
  try { d = JSON.parse(fs.readFileSync(fp, "utf8").replace(/^\uFEFF/, "")); } catch (e) { console.error("跳过（读不了）: " + fp + " — " + e.message); return; }
  usedFiles++;
  (Array.isArray(d && d.answerLog) ? d.answerLog : []).forEach(e => {
    if (!e || typeof e !== "object") return;
    const sig = [e.at || 0, e.code || "", e.num, e.ok ? 1 : 0, e.qid || "", e.coach ? [e.coach.h || 0, e.coach.r ? 1 : 0, e.coach.c || "", e.coach.x ? 1 : 0].join("/") : ""].join("|");
    if (seen.has(sig)) return;
    seen.add(sig);
    events.push(e);
  });
});
events.sort((a, b) => (Number(a.at) || 0) - (Number(b.at) || 0));
const valid = events.filter(e => { const a = ctx.CoachKT._internals.atomOfEvent(e); return !!a && !e.skipped; });

const fit = KT.fit(valid);
const atoms = Object.keys(fit.byAtom || {});
const preds = KT.predictAll(fit, "", Date.now(), 5);
const cal = KT.calibrate(valid);
const calendarSpan = valid.length ? ((Number(valid[valid.length - 1].at) || 0) - (Number(valid[0].at) || 0)) / 86400000 : 0;

const out = {
  generatedAt: new Date().toISOString(),
  数据文件: SRC.length, 可读文件: usedFiles,
  日志条数: events.length, 有效事件: valid.length, 涉及考点: atoms.length,
  时间跨度天数: +calendarSpan.toFixed(2),
  校准: cal,
  预测示例_最可能忘: preds.map(p => ({ atom: p.atom, 掌握: p.pMastered, 能想起: p.pRecall, 下次复习: p.nextReviewAt ? new Date(p.nextReviewAt).toISOString().slice(0, 10) : null, due: p.due }))
};

if (process.argv.indexOf("--json") >= 0) console.log(JSON.stringify(out, null, 1));
else {
  console.log("=== K4 · 知识追踪校准（真实日志） ===");
  console.log("读取记录文件 " + usedFiles + "/" + SRC.length + " 个（已去重）；日志 " + events.length + " 条 → 有效事件 " + valid.length + " 条 → 涉及考点 " + atoms.length + " 个；跨度 " + out.时间跨度天数 + " 天");
  if (!cal.sufficient) {
    console.log("校准结论：样本不足 —— " + cal.note);
    console.log("不展示 Brier / 准确率对比（真实样本不足 20 条；不构造指标）。");
  } else {
    console.log("校准（70/30 时间切分，训练 " + cal.trainN + " / 验证 " + cal.testN + "）：");
    console.log("  概率模型 Brier = " + cal.modelBrier + "；规则基线 Brier = " + cal.baselineBrier + "；improvement = " + cal.improvement);
    console.log("  结论：" + cal.note);
  }
  if (preds.length) {
    console.log("预测示例（当前最可能忘的 " + preds.length + " 个考点）：");
    preds.forEach(p => console.log("  " + p.atom + " · 掌握 " + Math.round(p.pMastered * 100) + "% · 能想起 " + Math.round(p.pRecall * 100) + "% · " + (p.due ? "已到复习点" : "下次约 " + new Date(p.nextReviewAt).toISOString().slice(0, 10))));
  }
}
