#!/usr/bin/env node
/* 一键复现全部离线评测（不联网、不读 Key）：
 *   1. RAG 检索抽查（13 条固定查询）
 *   2. 知识追踪校准（读作品-桌面版真实记录；样本不足会如实标注）
 *   3. 生成质量 rubric（读 data/quality_samples.json 真实抽样）
 *   4. 稳定性与性能汇总（读 data/ 真实测量）
 *   5. 脱敏扫描（提交前检查）
 * 用法：node scripts/eval/run_all.js
 */
"use strict";
const { spawnSync } = require("child_process");
const path = require("path");
const SCRIPTS = [
  ["RAG 检索抽查", "rag_eval.js"],
  ["知识追踪校准", "kt_calibrate.js"],
  ["生成质量 rubric", "quality_sample.js"],
  ["稳定性与时延汇总", "stability.js"],
  ["脱敏扫描", "secret_scan.js"]
];
let bad = 0;
SCRIPTS.forEach(([name, f]) => {
  console.log("\n──────────────────────────────────────────────");
  console.log("▶ " + name + "（scripts/eval/" + f + "）");
  const r = spawnSync(process.execPath, [path.join(__dirname, f)], { stdio: "inherit" });
  if (r.status !== 0) { bad++; console.log("  （退出码 " + r.status + "；见上方输出）"); }
});
console.log("\n══════════════════════════════════════════════");
console.log(bad ? "有 " + bad + " 个评测脚本返回非 0（脱敏扫描有发现属预期，需按清单清理）" : "全部离线评测完成");
process.exitCode = 0;
