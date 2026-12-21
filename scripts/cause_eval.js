#!/usr/bin/env node
/* B6 · 错因自动推断误判率评估（等 B2 真实数据后一键出数）
 *
 * 数据来源：state JSON（桌面版 我的记录.json / 记录快照/*.json，或导出的记录 JSON）
 * 能算的：
 *   1) 自动推断覆盖率：teachingProgress 里有 cause 的条数 / 总数、causeSrc 分布
 *   2) 误判率：用户改过错因的记录（causeSrc=user 且留了 causeAi）里，最终 cause 与 AI 原判 causeAi 不一致的比例
 *      - 用户点了同一类 = 确认 AI 判对（计入 agree）
 *      - 用户没碰过的记录（causeSrc=ai）不算标注，不硬算准确率
 *   3) 五类分布与误判明细（考点 / AI 原判 / 用户改判）
 *
 * 用法：
 *   node scripts/cause_eval.js                     # 自动读 作品-桌面版/我的记录.json + 最近快照
 *   node scripts/cause_eval.js 某个导出.json ...
 */
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const DEF = [];
const desk = path.join(ROOT, "..", "作品-桌面版");
if (fs.existsSync(path.join(desk, "我的记录.json"))) DEF.push(path.join(desk, "我的记录.json"));
const snapDir = path.join(desk, "记录快照");
if (fs.existsSync(snapDir)) {
  fs.readdirSync(snapDir).filter(f => /\.json$/i.test(f)).sort().slice(-10).forEach(f => DEF.push(path.join(snapDir, f)));
}
const files = process.argv.slice(2).length ? process.argv.slice(2) : DEF;
if (!files.length) { console.error("找不到记录文件；请传入导出的记录 JSON 路径"); process.exit(1); }

const CAUSES = { knowledge: "知识缺失", concept: "概念混淆", method: "方法错误", execution: "执行失误", reading: "审题问题" };
const seen = new Set();
const entries = [];

files.forEach(fp => {
  let d;
  try { d = JSON.parse(fs.readFileSync(fp, "utf8").replace(/^\uFEFF/, "")); } catch (e) { console.error("跳过（读不了）: " + fp + " — " + e.message); return; }
  const tp = d && d.teachingProgress;
  if (!tp || typeof tp !== "object") return;
  Object.keys(tp).forEach(k => {
    const t = tp[k];
    if (!t || typeof t !== "object") return;
    /* 同一份记录出现在 我的记录 + 多个快照里：按考点+时间+题面去重，避免重复计票 */
    const sig = [k, t.at || 0, t.kp || "", t.cause || "", t.causeAi || "", t.causeSrc || ""].join("|");
    if (seen.has(sig)) return;
    seen.add(sig);
    entries.push({ key: k, subject: t.subject || "", kp: t.kp || "", cause: t.cause || "", causeAi: t.causeAi || "", causeSrc: t.causeSrc || "" });
  });
});

const withCause = entries.filter(e => CAUSES[e.cause]);
const bySrc = {};
withCause.forEach(e => { const s = e.causeSrc || "unknown"; bySrc[s] = (bySrc[s] || 0) + 1; });
const dist = {};
withCause.forEach(e => { dist[e.cause] = (dist[e.cause] || 0) + 1; });
const labeled = withCause.filter(e => e.causeSrc === "user" && CAUSES[e.causeAi]);
const wrong = labeled.filter(e => e.cause !== e.causeAi);
const agree = labeled.length - wrong.length;

const out = {
  记录文件数: files.length,
  检验记录总数: entries.length,
  有错因的记录: withCause.length,
  错因来源分布: bySrc,
  五类分布: dist,
  已标注样本数_用户确认或改判: labeled.length,
  判对: agree,
  判错: wrong.length,
  误判率: labeled.length ? +(wrong.length / labeled.length * 100).toFixed(1) + "%" : "样本不足",
  结论: labeled.length >= 5
    ? (wrong.length / labeled.length <= 0.3 ? "自动推断可用（误判率 ≤30%）" : "自动推断误判偏高，建议按明细调 prompt/规则")
    : "样本不足（已标注 " + labeled.length + " 条，至少 5 条再评）——不硬算",
  误判明细: wrong.slice(0, 20).map(e => ({ 考点: e.kp || e.key, AI原判: CAUSES[e.causeAi], 用户改判: CAUSES[e.cause], 学科: e.subject }))
};
console.log(JSON.stringify(out, null, 1));
