#!/usr/bin/env node
/* E5 · 提交前脱敏扫描（只读；发现即列出，不打印完整敏感值）
 *
 * 检查两类：
 *   A. 凭据 / 个人数据文件是否出现在提交候选目录：ai_key.bin、ai_config.json、cloud.json、
 *      我的记录.json、ai_default.js、记录快照/ 等
 *   B. 文本里的敏感模式：sk- 开头的模型 Key、云端 secretKey、手机号、身份证号、本机绝对路径
 *
 * 用法：node scripts/eval/secret_scan.js [--json]
 * 退出码：0 = 无高风险/中风险；1 = 有（需清理或确认排除后再提交）
 */
"use strict";
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "..", "..");
const PROJ = path.resolve(ROOT, "..");

const SKIP_DIR = new Set(["node_modules", ".git", "dist", ".workbuddy", "_ota", "__pycache__", "soak", ".github"]);
const FORBIDDEN = [
  { re: /^ai_key\.bin$/i, type: "凭据文件", level: "high" },
  { re: /^ai_config\.json$/i, type: "AI 配置（可能含端点/Key 线索）", level: "high" },
  { re: /^cloud\.json$/i, type: "云存储密钥配置", level: "high" },
  { re: /^ai_default\.js$/i, type: "可能含本机 Key 的默认配置", level: "high" },
  { re: /^我的记录\.json$/i, type: "个人学习记录", level: "high" },
  { re: /^记录快照$/i, type: "个人记录快照目录", level: "high" }
];
const TEXT_EXT = /\.(js|html|css|json|md|py|txt|csv|bat|cmd|sh|spec|yml|yaml)$/i;
const RULES = [
  { type: "模型 API Key（sk-…）", level: "high", re: /(?<![A-Za-z0-9])sk-[A-Za-z0-9_-]{16,}/g },
  { type: "云端 secretKey 字段", level: "high", re: /"secretKey"\s*:\s*"[A-Za-z0-9]{20,}"/g },
  { type: "Bearer Token", level: "high", re: /Bearer\s+[A-Za-z0-9._-]{24,}/g },
  { type: "手机号", level: "medium", re: /(?<!\d)1[3-9]\d{9}(?!\d)/g },
  { type: "身份证号", level: "medium", re: /(?<!\d)[1-9]\d{5}(19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx](?!\d)/g },
  { type: "本机绝对路径（含用户名）", level: "info", re: /[A-Za-z]:[\\/]+Users[\\/]+[A-Za-z0-9_.\-]+/g }
];

const roots = [];
roots.push({ dir: ROOT, label: "作品/" });
[path.join(PROJ, "作品-桌面版", "app.py"), path.join(PROJ, "作品-桌面版", "webroot"), path.join(PROJ, "作品-桌面版", "使用说明.txt"), path.join(PROJ, "手机端")].forEach(p => {
  if (fs.existsSync(p)) roots.push({ dir: p, label: path.relative(PROJ, p).replace(/\\/g, "/") });
});

const files = [];
function walk(p, baseDir, prefix) {
  let st;
  try { st = fs.statSync(p); } catch (e) { return; }
  if (st.isDirectory()) {
    if (SKIP_DIR.has(path.basename(p))) return;
    fs.readdirSync(p).forEach(f => walk(path.join(p, f), baseDir, prefix));
  } else if (st.isFile()) {
    files.push({ p: p, rel: prefix + "/" + path.relative(baseDir, p).replace(/\\/g, "/") });
  }
}
roots.forEach(r => {
  if (fs.statSync(r.dir).isFile()) files.push({ p: r.dir, rel: r.label });
  else walk(r.dir, r.dir, r.label.replace(/\/$/, ""));
});

function mask(s) {
  s = String(s);
  if (s.length <= 8) return s[0] + "***";
  return s.slice(0, 4) + "…" + s.slice(-2) + "（长 " + s.length + "）";
}

const findings = [];
const seenFile = new Set();
files.forEach(f => {
  if (seenFile.has(f.p)) return;
  seenFile.add(f.p);
  const bn = path.basename(f.p);
  FORBIDDEN.forEach(rule => {
    if (rule.re.test(bn)) findings.push({ level: rule.level, type: rule.type, file: f.rel, line: 0, snippet: "文件：" + bn });
  });
  if (!TEXT_EXT.test(bn)) return;
  let st;
  try { st = fs.statSync(f.p); } catch (e) { return; }
  if (st.size > 12 * 1024 * 1024) return;
  let txt;
  try { txt = fs.readFileSync(f.p, "utf8"); } catch (e) { return; }
  if (txt.indexOf("\u0000") >= 0) return;
  /* 跳过本扫描脚本自身（规则字面量会自命中） */
  if (/secret_scan\.js$/.test(f.p)) return;
  const lines = txt.split(/\r?\n/);
  lines.forEach((line, i) => {
    if (line.length > 4000) return;
    RULES.forEach(rule => {
      rule.re.lastIndex = 0;
      let m;
      while ((m = rule.re.exec(line))) {
        findings.push({ level: rule.level, type: rule.type, file: f.rel, line: i + 1, snippet: mask(m[0]) });
        if (rule.re.global && m.index === rule.re.lastIndex) break;
        if (!rule.re.global) break;
      }
    });
  });
});

const high = findings.filter(x => x.level === "high");
const med = findings.filter(x => x.level === "medium");
const info = findings.filter(x => x.level === "info");
const out = { scannedFiles: files.length, high: high.length, medium: med.length, info: info.length, findings: findings };

if (process.argv.indexOf("--json") >= 0) {
  console.log(JSON.stringify(out, null, 1));
} else {
  console.log("=== E5 · 提交前脱敏扫描 ===");
  console.log("扫描文件 " + files.length + " 个（目录：作品/ + 作品-桌面版/app.py + webroot + 手机端）");
  console.log("高风险 " + high.length + " · 中风险 " + med.length + " · 提示 " + info.length);
  const show = findings.filter(x => x.level !== "info" || process.argv.indexOf("--all") >= 0).slice(0, 60);
  show.forEach(x => console.log("  [" + x.level + "] " + x.type + " · " + x.file + (x.line ? ":" + x.line : "") + " · " + x.snippet));
  if (!show.length) console.log("  ✓ 未发现 Key / 手机号 / 身份证号 / 凭据文件");
  if (info.length && process.argv.indexOf("--all") < 0) console.log("  （另有 " + info.length + " 处本机路径提示，加 --all 查看；打包提交时请改为相对路径）");
}
process.exitCode = (high.length || med.length) ? 1 : 0;
