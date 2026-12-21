#!/usr/bin/env node
/* E1 · 稳定性与响应时延汇总（只读真实测量文件，缺数据就写「样本不足」，不编数字）
 *
 * 数据源（scripts/eval/data/）：
 *   - ai_e2e_result.json      真实 Key 端到端各端点返回与耗时
 *   - ai_stream_result.json   真实 Key 流式输出（桌面进度 / 手机直连 SSE / 停止中断）
 *   - quality_samples.json    真实 Key 40 条生成抽样（成功率）
 *   - bench_lowend_result.json 桌面 Edge / 模拟器 WebView / CPU 4× 降速
 *
 * 用法：node scripts/eval/stability.js [--json]
 */
"use strict";
const fs = require("fs");
const path = require("path");
const DATA = path.join(__dirname, "data");

function rd(name) {
  const p = path.join(DATA, name);
  if (!fs.existsSync(p)) return null;
  try { return JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "")); } catch (e) { return null; }
}
function med(arr) {
  if (!arr.length) return null;
  const s = arr.slice().sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

const e2e = rd("ai_e2e_result.json");
const stream = rd("ai_stream_result.json");
const quality = rd("quality_samples.json");
const bench = rd("bench_lowend_result.json");

const EPS = [
  ["check", "知识点检验（2 题）"], ["remedy", "答错补讲 + 变式"], ["codeReview", "代码点评"],
  ["askSearch", "解答题追问（联网）"], ["solution", "解答题解法"], ["similar", "同型再练"],
  ["generate", "拍照解题 / 生成详解"], ["solve", "识图解题"], ["wrong", "识图收错题"]
];

const out = { generatedAt: new Date().toISOString(), sections: {} };

console.log("=== E1 · 真实 Key 端到端（ai_e2e_result.json） ===");
const rows = [];
if (e2e) {
  EPS.forEach(([k, label]) => {
    const x = e2e[k];
    if (!x) return;
    const ok = !!(x.j ? x.j.ok : x.ok);
    rows.push({ api: k, label: label, ok: ok, ms: Number(x.ms) || 0 });
  });
  const teach = e2e.teachRef ? !!(e2e.teachRef.ok) : null;
  const ms = rows.map(r => r.ms).filter(n => n > 0);
  const passN = rows.filter(r => r.ok).length;
  console.log("端点 通过/总数：" + passN + "/" + rows.length + "；耗时 中位 " + med(ms) + "ms · 最快 " + Math.min.apply(null, ms) + "ms · 最慢 " + Math.max.apply(null, ms) + "ms");
  rows.forEach(r => console.log("  " + (r.ok ? "✓" : "✗") + " " + r.label.padEnd(18, " ") + String(r.ms).padStart(5) + "ms"));
  if (teach !== null) console.log("  " + (teach ? "✓" : "✗") + " 网课索引 /api/teach-refs");
  out.sections.e2e = { pass: passN, total: rows.length, teachRefOk: teach, medianMs: med(ms), minMs: Math.min.apply(null, ms), maxMs: Math.max.apply(null, ms), rows: rows };
} else {
  console.log("样本不足：找不到 ai_e2e_result.json");
  out.sections.e2e = { sufficient: false, note: "样本不足：无 ai_e2e_result.json" };
}

console.log("\n=== 流式输出与停止（ai_stream_result.json） ===");
if (stream && stream.result) {
  const d = stream.result.desktop || {}, c = stream.result.direct || {};
  console.log("桌面链路：总耗时 " + d.ms + "ms · 进度更新 " + d.writeCount + " 次 · answer " + d.answerLen + " 字");
  console.log("手机直连：总耗时 " + c.directMs + "ms · 首片 " + c.firstChunkMs + "ms · SSE 增量 " + c.chunkUpdates + " 次 · 停止：" + ((c.stop && c.stop.msg) || "未记录"));
  out.sections.stream = { pass: stream.pass || null, desktopMs: d.ms, writeCount: d.writeCount, answerLen: d.answerLen, directMs: c.directMs, firstChunkMs: c.firstChunkMs, chunkUpdates: c.chunkUpdates, stopMsg: (c.stop && c.stop.msg) || "" };
} else {
  console.log("样本不足：找不到 ai_stream_result.json");
  out.sections.stream = { sufficient: false, note: "样本不足：无流式结果文件" };
}

console.log("\n=== 真实 Key 质量抽样成功率（quality_samples.json） ===");
if (quality && Array.isArray(quality.samples)) {
  const n = quality.samples.length;
  const ok = quality.samples.filter(s => s.ok).length;
  const okMs = quality.samples.filter(s => s.ok).map(s => s.ms);
  const byApi = {};
  quality.samples.forEach(s => {
    const b = byApi[s.api] || (byApi[s.api] = { n: 0, ok: 0, ms: [] });
    b.n++; if (s.ok) { b.ok++; b.ms.push(s.ms); }
  });
  console.log("成功 " + ok + "/" + n + "（" + (n ? (ok / n * 100).toFixed(1) : "0") + "%）；成功样本耗时 中位 " + med(okMs) + "ms · 最慢 " + Math.max.apply(null, okMs) + "ms");
  Object.keys(byApi).forEach(k => console.log("  " + k.padEnd(8) + " " + byApi[k].ok + "/" + byApi[k].n + " · 中位 " + med(byApi[k].ms) + "ms"));
  out.sections.quality = { n: n, ok: ok, rate: n ? +(ok / n * 100).toFixed(1) : null, medianMs: med(okMs), maxMs: Math.max.apply(null, okMs), byApi: byApi };
} else {
  console.log("样本不足：找不到 quality_samples.json");
  out.sections.quality = { sufficient: false, note: "样本不足：无质量抽样文件" };
}

console.log("\n=== 低端性能（bench_lowend_result.json，单位 ms） ===");
if (bench && bench.edge) {
  const keys = [["homeMs", "首页渲染"], ["buildBankMs", "题库建卷"], ["openBigSingleMs", "单题模式开 541 题大卷"], ["goToAvgMs", "单题翻页均耗"], ["profileMs", "画像渲染"], ["openBigAllMs", "多题模式开大卷"]];
  const e = bench.edge, n = (bench.device && bench.device.normal) || {}, t = (bench.device && bench.device.throttled) || {};
  console.log("指标".padEnd(24) + "桌面Edge".padStart(10) + "模拟器WebView".padStart(14) + "CPU4×".padStart(10));
  keys.forEach(([k, lab]) => console.log(lab.padEnd(24, " ") + String(e[k]).padStart(10) + String(n[k]).padStart(14) + String(t[k]).padStart(10)));
  out.sections.perf = { keys: keys.map(([k, lab]) => ({ key: k, label: lab, edge: e[k], device: n[k], throttled: t[k] })) };
} else {
  console.log("样本不足：找不到 bench_lowend_result.json");
  out.sections.perf = { sufficient: false, note: "样本不足：无性能基准文件" };
}

if (process.argv.indexOf("--json") >= 0) console.log("\n" + JSON.stringify(out, null, 1));
