/* 产物新鲜度检查：确认发出去的四端和仓库里的源码是同一版。
 *
 * 为什么要有这个：2026-12-01 我连续犯过两次「产物比源码旧」——
 *   ① 把 8743 题的包一直留着，而题库已经重录到 8769；
 *   ② 刚重建完四端，紧接着改了界面，产物立刻又过期，白烧一个构建周期。
 * 这个脚本把「版本号是否一致」「产物是否比题库旧」变成一眼可见的结论。
 *
 * 用法：
 *   node scripts/check-artifacts.js            # 报告 + 版本不一致时退出码 1
 *   node scripts/check-artifacts.js --strict    # 任何过期都算失败（发版前用）
 */
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");          // 作品/
const WS = path.resolve(ROOT, "..");                 // 工作区根
const STRICT = process.argv.includes("--strict");

function readText(p) { try { return fs.readFileSync(p, "utf8"); } catch (e) { return ""; } }
function stat(p) { try { return fs.statSync(p); } catch (e) { return null; } }

const manifest = (function () {
  try { return JSON.parse(readText(path.join(ROOT, "version.json"))); } catch (e) { return null; }
})();
if (!manifest) {
  console.error("读不到 作品/version.json");
  process.exit(1);
}
const APP = String(manifest.app || "");
console.log("\n  产物新鲜度检查   仓库版本 = " + APP + "   sw = " + manifest.sw + "\n");

const rows = [];
function add(name, ver, extra) {
  const ok = ver === APP;
  rows.push({ name, ver: ver || "（读不到）", ok, extra: extra || "" });
}

/* 1) 单文件版 */
const single = path.join(WS, "作品-手机版.html");
let m = readText(single).match(/id="pmVerText">([^<]+)</);
add("单文件版 作品-手机版.html", m ? m[1].trim() : "", fs.existsSync(single) ? "" : "文件不存在");

/* 2) 单文件版的副本（手机端 / dist） */
[["手机端/作品-手机版.html", path.join(WS, "手机端", "作品-手机版.html")],
 ["作品/dist/作品-手机版.html", path.join(ROOT, "dist", "作品-手机版.html")]].forEach(function (pair) {
  const p = pair[1];
  if (!fs.existsSync(p)) return;
  const mm = readText(p).match(/id="pmVerText">([^<]+)</);
  add("副本 " + pair[0], mm ? mm[1].trim() : "");
});

/* 3) 桌面版 */
const deskHtml = path.join(WS, "作品-桌面版", "webroot", "index.html");
m = readText(deskHtml).match(/id="pmVerText">([^<]+)</);
add("桌面版 webroot/index.html", m ? m[1].trim() : "");

/* 4) APK：没有 Node 自带解压，用「时间戳 + 体积」判断是否比题库旧 */
const apk = path.join(WS, "_android_build", "作品.apk");
const apkCopy1 = path.join(ROOT, "作品-安卓版.apk");
const apkCopy2 = path.join(WS, "作品-安卓版.apk");
const bankStat = stat(path.join(ROOT, "bank.json"));
const apkStat = stat(apk);

if (apkStat && bankStat) {
  const stale = apkStat.mtimeMs < bankStat.mtimeMs;
  rows.push({
    name: "APK _android_build/作品.apk",
    ver: Math.round(apkStat.size / 1024) + " KB",
    ok: !stale,
    extra: stale ? "比 bank.json 旧（题库改过但没重打包）" : "晚于 bank.json"
  });
} else if (!apkStat) {
  rows.push({ name: "APK", ver: "（未构建）", ok: true, extra: "跳过" });
}

/* 5) 两个 APK 副本是否与构建产物一致 */
if (apkStat) {
  [[apkCopy1, "作品/作品-安卓版.apk"], [apkCopy2, "作品-安卓版.apk"]].forEach(function (pair) {
    const s = stat(pair[0]);
    if (!s) { rows.push({ name: pair[1], ver: "（缺）", ok: false, extra: "findApk 会拿到旧包或没得拿" }); return; }
    const same = s.size === apkStat.size;
    rows.push({ name: pair[1], ver: Math.round(s.size / 1024) + " KB", ok: same, extra: same ? "与构建产物同大小" : "与构建产物大小不同" });
  });
}

/* 输出 */
let bad = 0;
rows.forEach(function (r) {
  const mark = r.ok ? "✓" : "✗";
  if (!r.ok) bad++;
  console.log("  " + mark + " " + r.name.padEnd(34, " ") + r.ver.padEnd(20, " ") + r.extra);
});

const versionBad = rows.filter(function (r) { return !r.ok && r.ver && r.ver !== "（未构建）" && r.ver !== "（缺）"; }).length;
console.log("");
if (bad === 0) {
  console.log("  ✓ 四端与仓库同版本，且都不比题库旧\n");
  process.exit(0);
}
console.log("  ✗ 有 " + bad + " 项不对：按 §7 的顺序重建（packaging/restore → build.sh → 单文件 → sync-desktop）\n");
if (versionBad === 0 && !STRICT) {
  console.log("  （只是产物偏旧；不是发版就不必急着重打，--strict 会让它失败）\n");
  process.exit(0);
}
process.exit(1);
