/* 把 packaging/ 里的打包素材还原到构建目录。
 *
 * 背景：APK 的构建链原来散在工作区根和 _android_build/ 里，两个位置都不在
 * git 仓库中（仓库是 作品/.git）。换一台电脑就等于发不出包，而 keystore 一旦
 * 丢失，所有老用户只能卸载重装（练习记录全丢）。所以把「能重建出包的最小集合」
 * 收进仓库，这里是还原入口。
 *
 * 用法：
 *   node packaging/restore.js           # 还原（keystore 只在缺失时补，绝不覆盖）
 *   node packaging/restore.js --check   # 只报告工作副本与仓库副本是否漂移，不写文件
 *
 * 不包含的东西（体积大且各机不同，见 README）：
 *   _android_build/{sdk,jdk,build,app/assets}、_android_build/ai_default.js
 */
"use strict";
const fs = require("fs");
const path = require("path");

const PKG = __dirname;                       // 作品/packaging
const REPO = path.resolve(PKG, "..");        // 作品
const WS = path.resolve(REPO, "..");         // 工作区根
const ANDROID = path.join(WS, "_android_build");
const CHECK = process.argv.includes("--check");

let changed = 0, same = 0, drift = 0, skipped = 0;

function ensureDir(p) { fs.mkdirSync(p, { recursive: true }); }

function put(src, dst, opts) {
  const opt = opts || {};
  const exists = fs.existsSync(dst);
  const srcBuf = fs.readFileSync(src);
  if (opt.neverOverwrite && exists) {
    const dstBuf = fs.readFileSync(dst);
    if (!srcBuf.equals(dstBuf)) {
      console.log("  ! " + rel(dst) + " 与仓库副本不同，按规则不覆盖（keystore 换过就会这样）");
      drift++;
    } else { same++; }
    return;
  }
  if (exists && srcBuf.equals(fs.readFileSync(dst))) { same++; return; }
  if (CHECK) {
    console.log("  · 漂移：" + rel(dst) + (exists ? " 与仓库副本不一致" : " 不存在"));
    drift++;
    return;
  }
  ensureDir(path.dirname(dst));
  fs.writeFileSync(dst, srcBuf);
  console.log("  " + (exists ? "已更新 " : "已写入 ") + rel(dst));
  changed++;
}

function rel(p) {
  const r = path.relative(WS, p);
  return r.startsWith("..") ? p : r.replace(/\\/g, "/");
}

console.log("\n  打包素材还原" + (CHECK ? "（只检查）" : "") + "：");
console.log("  仓库素材: " + PKG);

/* 1) 安卓工程骨架（不碰 app/assets，那是构建产物） */
put(path.join(PKG, "android", "app", "AndroidManifest.xml"), path.join(ANDROID, "app", "AndroidManifest.xml"));
put(path.join(PKG, "android", "app", "java", "com", "zuopin", "app", "MainActivity.java"),
    path.join(ANDROID, "app", "java", "com", "zuopin", "app", "MainActivity.java"));
put(path.join(PKG, "android", "app", "res", "mipmap-xxxhdpi", "ic_launcher.png"),
    path.join(ANDROID, "app", "res", "mipmap-xxxhdpi", "ic_launcher.png"));

/* 2) 打包脚本 */
put(path.join(PKG, "android", "build.sh"), path.join(ANDROID, "build.sh"));
put(path.join(PKG, "android", "gen_ai_default.py"), path.join(ANDROID, "gen_ai_default.py"));
put(path.join(PKG, "_build_apk_assets.js"), path.join(WS, "_build_apk_assets.js"));
put(path.join(PKG, "_gen_bank_json.js"), path.join(WS, "_gen_bank_json.js"));
put(path.join(PKG, "_build_mobile.js"), path.join(WS, "_build_mobile.js"));

/* 3) 签名密钥：只在缺失时补。覆盖它等于让老用户无法升级。 */
put(path.join(PKG, "android", "keystore.jks"), path.join(ANDROID, "keystore.jks"), { neverOverwrite: true });

/* 4) 环境体检：SDK/JDK 不在仓库里，缺了也打不出包 */
const bt = path.join(ANDROID, "sdk", "build-tools", "34.0.0", "apksigner.bat");
const jdk = path.join(ANDROID, "jdk", "bin", "javac.exe");
console.log("\n  构建环境：");
console.log("  " + (fs.existsSync(jdk) ? "✓" : "✗") + " JDK      " + jdk);
console.log("  " + (fs.existsSync(bt) ? "✓" : "✗") + " build-tools " + path.dirname(bt));
if (!fs.existsSync(jdk) || !fs.existsSync(bt)) {
  console.log("    ⚠ 缺 JDK / Android build-tools：需要自备 android-34 平台与 build-tools 34.0.0");
}
const bash = "C:/Program Files/Git/bin/bash.exe";
console.log("  " + (fs.existsSync(bash) ? "✓" : "✗") + " git bash  " + bash);

console.log("\n  合计：写入/更新 " + changed + "，一致 " + same + "，漂移 " + drift + "，跳过 " + skipped);
if (CHECK && drift) {
  console.log("  ✗ 有漂移：先确认改动应该落在哪边，再跑一次不带 --check 的还原。");
  process.exitCode = 1;
} else {
  console.log("  下一步：bash _android_build/build.sh（构建前确认版本号已 bump）\n");
}
