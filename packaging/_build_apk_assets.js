/* 生成 APK 用的 assets：分包版（不内联题库与字体）
 *
 * 为什么不再用单文件：
 *   单文件把题库(3MB)、详解(1.2MB)、20 个字体内联，页面 6.1MB，
 *   WebView 必须先把整块 HTML 解析完才有首屏，冷启动 2 秒多。
 *   分包后 index.html 只有 ~550KB，题库由 ensureBank() 在首屏之后按需加载，
 *   字体按需下载，首屏能立刻出来。
 *
 * 产物：_android_build/app/assets/
 *   index.html / *.js / vendor/(katex.min.css, katex.min.js, fonts/) / icons/ / ai_default.js
 */
const fs = require("fs");
const path = require("path");

const SRC = "C:/Users/L/WorkBuddy/2026-11-04-15-01-13/作品";
const DEST = "C:/Users/L/WorkBuddy/2026-11-04-15-01-13/_android_build/app/assets";

function rmrf(p) {
  if (!fs.existsSync(p)) return;
  fs.readdirSync(p).forEach(function (f) {
    const fp = path.join(p, f);
    if (fs.lstatSync(fp).isDirectory()) rmrf(fp);
    else fs.unlinkSync(fp);
  });
  fs.rmdirSync(p);
}
function ensure(p) { if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true }); }

rmrf(DEST);
ensure(DEST);
ensure(path.join(DEST, "vendor", "fonts"));
ensure(path.join(DEST, "icons"));

// ---------- 1) index.html ----------
let html = fs.readFileSync(path.join(SRC, "index.html"), "utf8");
const before = Buffer.byteLength(html);

// 1.1 file:// 是 APK 的正常状态，那条「请用启动.bat」的警告不该出现
html = html.replace("checkFileMode();", "/* APK: file:// 属正常，跳过警告 */");

// 1.2 不做 Service Worker
html = html.replace(/\bregisterSW\(\);/, "/* APK: 不做 Service Worker 注册 */");

// 1.3 manifest 在 file:// 下会 404
html = html.replace(/<link rel="manifest"[^>]*>\s*/g, "");

// 1.4 详解 / 知识点数据（约 2MB）延后加载
//     这些只在「看解析、错题剖析、解答题」时用到，首屏不需要。
//     页面里对它们的引用全部有 typeof 保护，缺失时只会返回空，不会报错。
const LAZY = ["knowledge.js", "solutions.js", "solutions_bank.js",
              "solution_traps.js", "solution_extra.js",
              "solution_ai_answers.js", "solution_fix.js"];
let removed = 0;
LAZY.forEach(function (f) {
  const re = new RegExp('<script\\s+src="' + f.replace(/\./g, "\\.") + '"[^>]*>\\s*<\\/script>\\s*', "g");
  const n = (html.match(re) || []).length;
  html = html.replace(re, "");
  if (n) removed++;
});
const loader = '<script>\n' +
'/* 详解与知识点（约 2MB）延后加载：只服务「看解析 / 错题剖析 / 解答题」，\n' +
'   首屏用不到。先让首页出来，再顺序补上，补完刷新一次对应视图。 */\n' +
'(function(){\n' +
'  var list = ' + JSON.stringify(LAZY) + ';\n' +
'  function done(){\n' +
'    window.__solReady = true;\n' +
'    try {\n' +
'      if (typeof currentView !== "undefined" && currentView === "wrong" && typeof renderWrongView === "function") renderWrongView();\n' +
'      else if (typeof currentView !== "undefined" && currentView === "solution" && typeof renderSolutionView === "function") renderSolutionView();\n' +
'      else if (typeof currentView !== "undefined" && currentView === "home" && typeof renderHome === "function") renderHome();\n' +
'      if (typeof updateSubtitle === "function") updateSubtitle();\n' +
'    } catch (e) {}\n' +
'  }\n' +
'  (function start(){\n' +
'    if (document.readyState === "complete") { setTimeout(function(){ next(0); }, 60); }\n' +
'    else { window.addEventListener("load", function(){ setTimeout(function(){ next(0); }, 60); }); }\n' +
'  })();\n' +
'  function next(i){\n' +
'    if (i >= list.length) { done(); return; }\n' +
'    var s = document.createElement("script");\n' +
'    s.src = list[i];\n' +
'    s.onload = s.onerror = function(){ next(i + 1); };\n' +
'    document.body.appendChild(s);\n' +
'  }\n' +
'})();\n' +
'</script>\n';
const bi = html.lastIndexOf("</body>");
html = bi >= 0 ? html.slice(0, bi) + loader + html.slice(bi) : html + loader;
console.log("  延后加载:", removed, "个脚本（详解/知识点）");

// 1.5 内嵌电脑端的 AI 默认配置：必须在主脚本之前执行
//     文件由 _android_build/gen_ai_default.py 先生成（读桌面的 ai_config.json + ai_key.bin）。
//
//     【安全：API Key 绝不进 APK】
//     APK 是放在公有读的对象存储上给手机下载的，解 zip 就能看到明文。
//     2026-11-29 复查发现 11/14 与 11/16 两版都把本机 Key 打进了包，等于公开泄露。
//     这里只保留非敏感默认值（服务地址 / 模型名），Key 由用户自己在
//     「个人设置 → AI 生成详解」里填一次，存本机 localStorage。
const aiSrc = "C:/Users/L/WorkBuddy/2026-11-04-15-01-13/_android_build/ai_default.js";
if (fs.existsSync(aiSrc)) {
  let aiObj = {};
  let hadKey = false;
  try {
    const am = fs.readFileSync(aiSrc, "utf8").match(/window\.__AI_DEFAULT__\s*=\s*(\{[\s\S]*?\})\s*;?/);
    if (am) aiObj = JSON.parse(am[1]) || {};
  } catch (e) {
    aiObj = {};
  }
  hadKey = !!aiObj.key;
  delete aiObj.key;
  fs.writeFileSync(path.join(DEST, "ai_default.js"),
    "/* 构建时生成：只含服务地址与模型名，不含 API Key。 */\n" +
    "window.__AI_DEFAULT__ = " + JSON.stringify(aiObj) + ";\n", "utf8");
  const tag = '<script src="ai_default.js"></script>\n';
  const m = html.match(/<head[^>]*>/i);
  if (m) html = html.replace(m[0], m[0] + "\n" + tag);
  else html = tag + html;
  console.log("  已注入 ai_default.js（模型/地址；API Key " +
    (hadKey ? "已剔除，手机端需手填一次" : "本来就没有") + "）");
} else {
  console.log("  ⚠ 没有 ai_default.js：手机端仍需手动填 Key");
}

// 1.6 更新源：把 COS 公网地址烧进 APK
//     由 scripts/publish-cloud.js --write-source 写 _ota_source.txt，构建时读进来。
//     这样装上去就自带「到 COS 找新版」，不用在手机上手填。
const srcFile = path.join(SRC, "_ota_source.txt");
if (fs.existsSync(srcFile)) {
  const url = fs.readFileSync(srcFile, "utf8").trim();
  if (/^https?:\/\//i.test(url)) {
    // 主源（COS，用户自有桶，稳定）+ 兜底源（workbuddy 临时 host，最后一道网）。
    // 兜底只在重装 APK 时才变；若要「内容级迁移」到新 host，靠 version.json 的 fallback 字段。
    const head = '<script>window.__UPDATE_SOURCE__=' + JSON.stringify(url) + ';</script>\n' +
                 '<script>window.__UPDATE_FALLBACK__=' +
                 JSON.stringify(["https://zuopin-ota.app.workbuddy.host/?sharecode=ERXA3XSQYM"]) +
                 ';</script>\n';
    const m2 = html.match(/<head[^>]*>/i);
    if (m2) html = html.replace(m2[0], m2[0] + "\n" + head);
    else html = head + html;
    console.log("  已注入更新源", url, "(兜底: workbuddy host)");
  } else {
    console.log("  ⚠ _ota_source.txt 内容不是有效地址，忽略");
  }
} else {
  console.log("  没有 _ota_source.txt：APK 不带默认更新源，需在手机上手填");
}

fs.writeFileSync(path.join(DEST, "index.html"), html, "utf8");
console.log("  index.html:", (before / 1024).toFixed(0) + "KB →",
            (Buffer.byteLength(html) / 1024).toFixed(0) + "KB");

// ---------- 2) 脚本 ----------
/* 必须按 index.html 的 <script src> 清单复制，不能只扫根目录。
   2026-11-16 踩坑：domain.js 在 scripts/lib/ 子目录，被只扫根目录的旧逻辑漏掉，
   APK 里 DOMAIN 不存在 → 变式训练的母题下拉为空、生成按钮静默失效。
   同时从清单复制也保证「页面引用了但没人记得加进包」的脚本不会再漏。 */
let jsN = 0, jsBytes = 0;
const seenJs = {};
const srcRefs = [];
/* 从「原始」index.html 提取引用：processed html 里已被注入 ai_default.js、
   移除 LAZY 脚本，用它做清单会把生成物误判成源文件、也会漏掉延后加载项。 */
const rawHtml = fs.readFileSync(path.join(SRC, "index.html"), "utf8");
rawHtml.replace(/<script\s+src="([^"]+)"[^>]*>/g, function (m, src) {
  if (/^https?:/i.test(src)) return m;
  if (src.indexOf("katex") >= 0) return m;         // vendor 里单独处理
  if (/\.js$/i.test(src)) srcRefs.push(src.replace(/^\.\//, ""));
  return m;
});
srcRefs.forEach(function (rel) {
  if (seenJs[rel]) return;
  const from = path.join(SRC, rel);
  if (!fs.existsSync(from)) {
    /* 缺失必须 fail，不能静默跳过——否则又是一个「源码里好的、APK 里没有」的诡异 bug。 */
    console.error("  ✗ 页面引用但文件不存在：" + rel);
    process.exit(1);
  }
  const to = path.join(DEST, rel);
  ensure(path.dirname(to));
  const buf = fs.readFileSync(from);
  fs.writeFileSync(to, buf);
  seenJs[rel] = 1; jsN++; jsBytes += buf.length;
});
/* 根目录里页面没引用、但可能被按需 require 的兜底脚本仍要带上（保持旧行为）。 */
fs.readdirSync(SRC).forEach(function (f) {
  if (!f.endsWith(".js") || seenJs[f] || f === "sw.js") return;
  const buf = fs.readFileSync(path.join(SRC, f));
  fs.writeFileSync(path.join(DEST, f), buf);
  seenJs[f] = 1; jsN++; jsBytes += buf.length;
});
console.log("  脚本:", jsN, "个", (jsBytes / 1048576).toFixed(2) + "MB");

// 主样式表：源码里是独立文件，assets 里也必须存在，否则页面无样式
const appCss = path.join(SRC, "app.css");
if (fs.existsSync(appCss)) {
  fs.copyFileSync(appCss, path.join(DEST, "app.css"));
  console.log("  app.css", (fs.statSync(appCss).size / 1024).toFixed(0) + "KB");
} else {
  console.log("  ⚠ 没有 app.css：APK 里页面会丢样式");
}

// 题库 JSON（预先生成）：页面优先用它，JSON.parse 比解析 3MB JS 快一个量级
const bankJson = path.join(SRC, "bank.json");
if (fs.existsSync(bankJson)) {
  fs.copyFileSync(bankJson, path.join(DEST, "bank.json"));
  console.log("  bank.json", (fs.statSync(bankJson).size / 1048576).toFixed(2) + "MB");
} else {
  console.log("  ⚠ 没有 bank.json，题库回落到 bank.js（老设备可能卡顿）");
}

// ---------- 3) vendor ----------
["katex.min.js"].forEach(function (f) {
  const p = path.join(SRC, "vendor", f);
  if (fs.existsSync(p)) fs.copyFileSync(p, path.join(DEST, "vendor", f));
});
// 样式：去掉 woff/ttf 备选（assets 里只有 woff2，留着只会在老内核上 404）
let css = fs.readFileSync(path.join(SRC, "vendor", "katex.min.css"), "utf8");
css = css.replace(/,url\(fonts\/[^)]+?\.woff\)\s*format\("woff"\),url\(fonts\/[^)]+?\.ttf\)\s*format\("truetype"\)/g, "");
fs.writeFileSync(path.join(DEST, "vendor", "katex.min.css"), css, "utf8");

let fn = 0;
fs.readdirSync(path.join(SRC, "vendor", "fonts")).forEach(function (f) {
  if (!f.endsWith(".woff2")) return;
  fs.copyFileSync(path.join(SRC, "vendor", "fonts", f), path.join(DEST, "vendor", "fonts", f));
  fn++;
});
console.log("  vendor: katex.min.js + katex.min.css +", fn, "个字体（外链，按需加载）");

// ---------- 4) 图标 ----------
let iconN = 0;
fs.readdirSync(path.join(SRC, "icons")).forEach(function (f) {
  fs.copyFileSync(path.join(SRC, "icons", f), path.join(DEST, "icons", f));
  iconN++;
});
console.log("  图标:", iconN, "个");

// ---------- 5) 汇总 ----------
let total = 0, files = 0;
(function walk(d) {
  fs.readdirSync(d).forEach(function (f) {
    const fp = path.join(d, f);
    const st = fs.statSync(fp);
    if (st.isDirectory()) walk(fp);
    else { total += st.size; files++; }
  });
})(DEST);
console.log("  assets 合计:", files, "个文件", (total / 1048576).toFixed(2) + "MB");
console.log("  首屏 HTML:", (fs.statSync(path.join(DEST, "index.html")).size / 1024).toFixed(0) + "KB");

// ---------- 6) 硬校验：页面引用的本地脚本必须全部打进 assets ----------
// 这是 domain.js 漏打包那次（2026-11-16）留下的门禁：
// 「源码里好的、APK 里没有」的 bug 在 jsdom 里测不出来，只能在构建期拦。
const missing = srcRefs.filter(function (rel) { return !fs.existsSync(path.join(DEST, rel)); });
if (missing.length) {
  console.error("  ✗ APK 缺脚本（index.html 引用但 assets 里没有）：" + missing.join("、"));
  process.exit(1);
}
console.log("  ✓ 脚本完整性校验通过：" + srcRefs.length + " 个引用全部就位");

// ---------- 7) 硬校验：APK 里不许出现 API Key ----------
// 2026-11-29：11/14、11/16 两版都把本机 DeepSeek Key 打进了包，而包在公有读的
// 对象存储上。这条门禁就是那次事故留下的：以后谁再把 Key 塞回 assets，构建直接失败。
const KEY_RE = /sk-[A-Za-z0-9_-]{16,}/;
let keyHits = [];
(function scan(d) {
  fs.readdirSync(d).forEach(function (f) {
    const fp = path.join(d, f);
    const st = fs.statSync(fp);
    if (st.isDirectory()) { scan(fp); return; }
    if (!/\.(js|json|html|css|md|txt)$/i.test(f)) return;
    let txt = "";
    try { txt = fs.readFileSync(fp, "utf8"); } catch (e) { return; }
    const hit = txt.match(KEY_RE);
    if (hit) keyHits.push(path.relative(DEST, fp).replace(/\\/g, "/") + " → " + hit[0].slice(0, 5) + "***");
  });
})(DEST);
if (keyHits.length) {
  console.error("  ✗ APK 里出现了疑似 API Key，已阻止构建：");
  keyHits.forEach(function (x) { console.error("      " + x); });
  console.error("    Key 只能留在本机，用户端自己填。构建产物的明文等于公开泄露。");
  process.exit(1);
}
console.log("  ✓ API Key 校验通过：assets 内没有 sk- 明文");
