/* 生成手机单文件版：所有脚本内联，图标 base64，去掉 manifest 引用 */
const fs = require("fs");
const path = require("path");

const DIR = "C:/Users/L/WorkBuddy/2026-11-04-15-01-13/作品";
const OUT = "C:/Users/L/WorkBuddy/2026-11-04-15-01-13/作品-手机版.html";

let html = fs.readFileSync(path.join(DIR, "index.html"), "utf8");
const before = Buffer.byteLength(html, "utf8");

// 1) 内联所有 <script src="xxx.js"></script>
let inlined = 0;
html = html.replace(/<script\s+src="([^"]+)"([^>]*)><\/script>/g, (m, src, attrs) => {
  if (/^https?:/.test(src)) return m;
  const p = path.join(DIR, src.replace(/^\.\//, ""));
  if (!fs.existsSync(p)) { console.log("  跳过（不存在）", src); return m; }
  let code = fs.readFileSync(p, "utf8");
  // 防止正文里出现 </script 截断：转义成 <\/script
  code = code.replace(/<\/script/gi, "<\\/script");
  inlined++;
  console.log("  内联", src, (Buffer.byteLength(code, "utf8") / 1024).toFixed(0) + "KB");
  var block = "<script" + attrs + ">\n" + code + "\n</script>";
  // 题库是懒加载的、不在 script 标签里，单文件版必须一起塞进去，
  // 且要放在主脚本块之前，这样 ensureBank() 一开始就能看到 BANK 已定义。
  if (src === "papers_extra.js") {
    // 顺序与 scripts/build-bank-json.js 的 sources 一致：bank → extra → pack → szu → fixes。
    // 以前只内联前两个，单文件版因此少 710 道题（pack 580 + SZU 130）。
    ["bank.js", "bank_extra.js", "bank_extra_pack.js", "bank_extra_szu.js", "bank_extra_a2.js", "bank_fixes.js", "bank_disabled.js"].forEach(function(f){
      var bp = path.join(DIR, f);
      if (!fs.existsSync(bp)) return;
      var bc = fs.readFileSync(bp, "utf8").replace(/<\/script/gi, "<\\/script");
      console.log("  内联(题库)", f, (Buffer.byteLength(bc, "utf8") / 1024).toFixed(0) + "KB");
      block += "\n<script>\n" + bc + "\n</script>";
    });
  }
  return block;
});

// 1.4) 内联主样式表 app.css
//      源码里样式是独立文件（便于阅读），单文件版没有外部文件可读，必须塞回去
html = html.replace(/<link\s+rel="stylesheet"\s+href="app\.css"\s*\/?>\s*(<!--[^>]*-->\s*)?/g, () => {
  const cp = path.join(DIR, "app.css");
  if (!fs.existsSync(cp)) { console.log("  ⚠ 缺少 app.css：单文件版会丢样式"); return ""; }
  const css = fs.readFileSync(cp, "utf8");
  console.log("  内联 app.css", (Buffer.byteLength(css, "utf8") / 1024).toFixed(0) + "KB");
  return "<style>\n" + css + "\n</style>\n";
});

// 1.5) 内联 KaTeX 样式（公式排版必需），字体一起转 base64
//      单文件版没有 vendor 目录，外链 CSS 和字体都会失效 → 公式会整体错位
html = html.replace(/<link\s+rel="stylesheet"\s+href="vendor\/katex\.min\.css"\s*\/?>/g, () => {
  const cp = path.join(DIR, "vendor/katex.min.css");
  if (!fs.existsSync(cp)) { console.log("  ⚠ 缺少 vendor/katex.min.css"); return ""; }
  let css = fs.readFileSync(cp, "utf8");
  let n = 0, bytes = 0;
  css = css.replace(/url\(fonts\/([^)]+?\.woff2)\)/g, (m, f) => {
    const fp = path.join(DIR, "vendor/fonts", f);
    if (!fs.existsSync(fp)) { console.log("  ⚠ 缺字体", f); return m; }
    const b64 = fs.readFileSync(fp).toString("base64");
    n++; bytes += b64.length;
    return "url(data:font/woff2;base64," + b64 + ")";
  });
  // 再把 woff / ttf 备选去掉（单文件里没有这些文件，虽然 woff2 优先不会去请求）
  css = css.replace(/,url\(fonts\/[^)]+?\.woff\)\s*format\("woff"\),url\(fonts\/[^)]+?\.ttf\)\s*format\("truetype"\)/g, "");
  console.log("  内联 katex 样式", (Buffer.byteLength(css, "utf8") / 1024).toFixed(0) + "KB，字体",
              n, "个", (bytes / 1024).toFixed(0) + "KB(base64)");
  return "<style>\n/* KaTeX 公式排版样式（构建时内联，字体已 base64） */\n" + css + "\n</style>";
});

// 1.6) 万一还留着别处引用 vendor 的地方，去掉避免 404
html = html.replace(/<link\s+rel="stylesheet"\s+href="vendor\/[^"]+"\s*\/?>\s*/g, "");

// 2) 去掉 manifest（file:// 下无意义会报 404）
html = html.replace(/<link rel="manifest"[^>]*>\s*/g, "");

// 3) 图标转 base64
const ico = path.join(DIR, "icons/icon-180.png");
if (fs.existsSync(ico)) {
  const b64 = fs.readFileSync(ico).toString("base64");
  html = html.replace(/<link rel="apple-touch-icon"[^>]*>/,
    '<link rel="apple-touch-icon" href="data:image/png;base64,' + b64 + '">');
  console.log("  图标已内联", (b64.length / 1024).toFixed(0) + "KB(base64)");
} else {
  html = html.replace(/<link rel="apple-touch-icon"[^>]*>\s*/g, "");
}

// 3.5) 单文件版不需要 Service Worker（file:// 不支持，且没有 sw.js 文件）
const beforeSW = html;
html = html.replace(/\bregisterSW\(\);/, "/* 单文件版：不做 Service Worker 注册 */");
console.log("  跳过 SW 注册:", beforeSW !== html ? "是" : "未找到调用");

// 4) 标题注明离线版
html = html.replace("<title>作品 · 大学课程练习</title>", "<title>作品 · 大学课程练习（离线版）</title>");

fs.writeFileSync(OUT, html, "utf8");
const after = Buffer.byteLength(html, "utf8");
console.log("\n内联脚本数:", inlined);
console.log("体积:", (before / 1024).toFixed(0) + "KB →", (after / 1024 / 1024).toFixed(2) + "MB");
console.log("输出:", OUT);
console.log("残留外链:", (/<script\s+src="/.test(html) || /<link\s+rel="stylesheet"\s+href="(?!data:)/.test(html)) ? "有（检查！）" : "无");
