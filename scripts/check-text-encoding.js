/* 文本文件编码守门：所有源码必须是合法 UTF-8。
 *
 * 为什么要有这个：2026-12-01 我用 PowerShell 的 Get-Content/Set-Content 改版本号，
 * 它按系统代码页读写，把 index.html 写成了非法 UTF-8（中文全废）。当时是靠
 * git diff 行数暴增才发现的 —— 这种错必须机器拦，不能靠人看。
 *
 * 用法：
 *   node scripts/check-text-encoding.js        # 全量检查（npm test 会跑）
 *   node scripts/check-text-encoding.js --fix  # 只报不修：编码损坏无法自动修，留给 git
 */
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "_ota", "_ota_cloud", ".history", "vendor"]);
const EXT = new Set([".html", ".css", ".js", ".json", ".md", ".txt"]);

/* 这些文件本身就是二进制或有意为之，别拦 */
const SKIP_FILES = new Set(["ai_default.js", "bank.json"]);   /* bank.json 3MB，单独快速校验 */

const bad = [];
let checked = 0;

function isUtf8(buf) {
  /* 合法 UTF-8 解码后再编码应与原字节完全一致；
     非法序列会被替换成 U+FFFD，回不来。 */
  return Buffer.from(buf.toString("utf8"), "utf8").equals(buf);
}

function walk(dir) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (ent) {
    const fp = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (SKIP_DIRS.has(ent.name)) return;
      walk(fp);
      return;
    }
    if (!EXT.has(path.extname(ent.name).toLowerCase())) return;
    if (SKIP_FILES.has(ent.name)) return;
    const buf = fs.readFileSync(fp);
    checked++;
    if (!isUtf8(buf)) bad.push(path.relative(ROOT, fp).replace(/\\/g, "/"));
  });
}

console.log("\n  文本编码检查（UTF-8）");
walk(ROOT);

/* bank.json 单独：只读头部与尾部各 64KB 判一次，避免每次全量读 3MB */
const bankPath = path.join(ROOT, "bank.json");
if (fs.existsSync(bankPath)) {
  const fd = fs.openSync(bankPath, "r");
  const size = fs.fstatSync(fd).size;
  const head = Buffer.alloc(Math.min(65536, size));
  fs.readSync(fd, head, 0, head.length, 0);
  const tail = Buffer.alloc(Math.min(65536, size));
  fs.readSync(fd, tail, 0, tail.length, Math.max(0, size - tail.length));
  fs.closeSync(fd);
  checked++;
  if (!isUtf8(head) || !isUtf8(tail)) bad.push("bank.json");
}

console.log("  检查 " + checked + " 个文件");

if (bad.length) {
  console.error("\n  ✗ 以下文件不是合法 UTF-8（多半是被按系统代码页写过）：");
  bad.slice(0, 20).forEach(function (f) { console.error("      " + f); });
  if (bad.length > 20) console.error("      …还有 " + (bad.length - 20) + " 个");
  console.error("\n  修复：git checkout -- <文件>，或从备份恢复后重改。");
  console.error("  预防：文本文件只用编辑工具/Node 脚本改，别用 PowerShell 的 Get/Set-Content。\n");
  process.exit(1);
}
console.log("  ✓ 全部是合法 UTF-8\n");
