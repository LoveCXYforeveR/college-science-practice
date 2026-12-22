/* 把网页版（作品/）同步到桌面版（作品-桌面版/webroot/）。
 *
 * 为什么要有这个脚本：桌面版的 webroot 是**复制**而不是软链，一直靠手抄，
 * 2026-11-29 检查时它已经停在 11/12（17 天前的逻辑），连带 update.js 都是旧版。
 * 手抄必然漏，所以改成一条命令 + 漂移检查。
 *
 * 用法：
 *   node scripts/sync-desktop.js           # 同步
 *   node scripts/sync-desktop.js --check   # 只报告差异
 *
 * 规则：
 *   · 以 webroot 现有文件清单为准镜像过去（启动.bat 等桌面专属文件不动）；
 *   · 补齐页面真正引用、但 webroot 里缺的文件（以前漏过 bank_extra_pack/szu/fixes）；
 *   · 同步后再按 index.html 的 <script src>/<link href> 逐一核对，缺一个就报错 ——
 *     桌面版是 file:// 加载，缺脚本不会报错，只会静默少功能。
 */
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");                    // 作品/
const WEB = path.resolve(ROOT, "..", "作品-桌面版", "webroot");
const CHECK = process.argv.includes("--check");

if (!fs.existsSync(WEB)) {
  console.error("找不到桌面版 webroot：" + WEB);
  process.exit(1);
}

let copied = 0, same = 0, drift = 0, missing = 0;
const drifted = [], newFiles = [];

function rel(p) { return path.relative(ROOT, p).replace(/\\/g, "/"); }
function put(relPath) {
  const from = path.join(ROOT, relPath);
  const to = path.join(WEB, relPath);
  if (!fs.existsSync(from)) { missing++; console.log("  · 源里没有（跳过）：" + relPath); return; }
  const a = fs.readFileSync(from);
  const exists = fs.existsSync(to);
  if (exists && a.equals(fs.readFileSync(to))) { same++; return; }
  if (CHECK) {
    console.log("  " + (exists ? "≠ 有差异 " : "+ 缺文件 ") + relPath);
    drifted.push(relPath); if (!exists) newFiles.push(relPath); drift++;
    return;
  }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.writeFileSync(to, a);
  console.log("  " + (exists ? "已更新 " : "已新增 ") + relPath);
  copied++;
}

/* 1) 镜像：遍历 webroot 现有文件，同名文件从源码覆盖 */
function walk(dir, base) {
  fs.readdirSync(dir).forEach(function (f) {
    const fp = path.join(dir, f);
    const st = fs.statSync(fp);
    const r = base ? base + "/" + f : f;
    if (st.isDirectory()) { walk(fp, r); return; }
    put(r);
  });
}
console.log("\n  同步桌面版 webroot" + (CHECK ? "（只检查）" : "") + "：");
console.log("  源: " + ROOT + "\n  目标: " + WEB + "\n");
walk(WEB, "");

/* 2) 补齐：页面引用了、但 webroot 里没有的文件（walk 只覆盖已存在的） */
const known = ["bank_extra_pack.js", "bank_extra_szu.js", "bank_fixes.js",
               "bank_extra_a2.js", "solutions_a2.js",
               "hints_by_atom.js", "c_atoms.js", "lessons_by_atom.js", "teach_refs.js",
               "retrieval.js", "kt_model.js", "school.js", "school_stats.js", "privacy.html",
               "teacher.html", "teacher.js"];
known.forEach(function (f) {
  if (!fs.existsSync(path.join(WEB, f))) put(f);
});

/* 3) 收口校验：index.html 引用的本地脚本/样式必须在 webroot 里存在 */
const html = fs.readFileSync(path.join(WEB, "index.html"), "utf8");
const refs = [];
html.replace(/<script\s+src="([^"]+)"[^>]*>/g, function (m, s) { if (!/^https?:/i.test(s)) refs.push(s.replace(/^\.\//, "")); return m; });
html.replace(/<link\s+[^>]*href="([^"]+)"[^>]*>/g, function (m, h) { if (!/^https?:|^data:/i.test(h)) refs.push(h.replace(/^\.\//, "")); return m; });
const absent = refs.filter(function (r) { return !fs.existsSync(path.join(WEB, r)); });

console.log("\n  引用核对：" + refs.length + " 个本地引用，" +
  (absent.length ? "缺 " + absent.length + " 个 ✗" : "全部就位 ✓"));
absent.forEach(function (a) { console.log("    缺：" + a); });

console.log("\n  合计：" + (CHECK ? "差异 " + drift + " 个" : "写入 " + copied + " 个") +
  "，已一致 " + same + " 个");
if (CHECK && drift) {
  console.log("  有差异：确认后跑一次不带 --check 的同步。");
  process.exitCode = 1;
} else if (absent.length) {
  process.exitCode = 1;
} else {
  console.log("  下一步：启动桌面版（作品.exe / 启动.bat）自查一遍首屏与「我的」。\n");
}
