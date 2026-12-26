/* 界面改版回归（2026-12-23）：
 * 锁住这一轮改版最容易回退的契约——
 *   1. 品牌统一「思阶」（学生端 title / h1 / 分享卡 / 导出名 / manifest）
 *   2. 两套皮肤：纸墨 2.0（默认 ink）+ 现代极简（modern），浅/深色 × 双皮肤四组合
 *   3. 首页信息架构：桌面侧栏 + 主学习区 / 侧栏状态 + 唯一主 CTA（今日学习），原入口 ID 全保留
 *   4. 可访问性：允许缩放、焦点环、role=button 键盘委托、aria-live、减弱动效
 *   5. 教师端 / 隐私页 / 班级弹窗：去默认邀请码、主题初始化、弹窗语义与错误播报
 *   6. 对比度：--t3 在浅色/深色（两套皮肤）下均 ≥ 4.5:1
 *   7. SW 版本与 version.json 同步
 * 只读检查，不改文件。跑法：node tests/test-ui-redesign.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "..");

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra).slice(0, 300) : "")); }
}
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const indexHtml = read("index.html");
const appCss = read("app.css");
const teacherHtml = read("teacher.html");
const teacherJs = read("teacher.js");
const privacyHtml = read("privacy.html");
const schoolJs = read("school.js");
const manifest = JSON.parse(read("manifest.json"));
const version = JSON.parse(read("version.json"));
const sw = read("sw.js");

/* ---------- 对比度工具（WCAG 2.x） ---------- */
function lum(hex) {
  const h = hex.replace("#", "");
  const n = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
    .map(v => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * n[0] + 0.7152 * n[1] + 0.0722 * n[2];
}
function ratio(a, b) {
  const la = lum(a), lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
function block(sel) {
  const i = appCss.indexOf(sel);
  if (i < 0) return "";
  const j = appCss.indexOf("}", i);
  return appCss.slice(i, j);
}
function token(b, name) {
  const m = b.match(new RegExp("--" + name + "\\s*:\\s*(#[0-9A-Fa-f]{6})"));
  return m ? m[1] : null;
}

console.log("\n=== 1. 品牌统一「思阶」 ===");
{
  ok(/<title>思阶 · 大学课程练习<\/title>/.test(indexHtml), "学生端 title 为「思阶」");
  ok(/<h1>思阶<\/h1>/.test(indexHtml), "学生端 h1 为「思阶」");
  ok(/apple-mobile-web-app-title" content="思阶"/.test(indexHtml), "iOS 主屏名称为「思阶」");
  ok(!/作品 · 大学课程练习/.test(indexHtml), "学生端不再残留旧品牌「作品 · 大学课程练习」");
  ok(!/>\s*作品\s*</.test(indexHtml), "页面正文/标题不再出现单独「作品」");
  ok(/思阶记录-/.test(indexHtml), "导出记录文件名改为「思阶记录-」");
  ok(/这不是思阶的记录文件/.test(indexHtml), "导入提示改为「思阶」");
  ok(manifest.name.indexOf("思阶") === 0 && manifest.short_name === "思阶", "manifest 名称统一为思阶", manifest);
  ok(/<title>教师端 · 「思阶」班级学情<\/title>/.test(teacherHtml), "教师端 title 为思阶");
}

console.log("\n=== 2. 两套皮肤（纸墨 / 现代极简） ===");
{
  ok(/<html lang="zh-CN" data-skin="press">/.test(indexHtml), "默认皮肤 data-skin=press（雾白）");
  ok(/sd_skin/.test(indexHtml) && /applySkin/.test(indexHtml) && /toggleSkin/.test(indexHtml), "学生端有皮肤读写与应用函数");
  ok(/id="pmSkinChips"/.test(indexHtml) && /data-skin="modern"/.test(indexHtml), "个人设置里有皮肤选择器");
  ok(/id="sideRail"/.test(indexHtml) && /data-nav="mastery"/.test(indexHtml), "桌面侧栏入口齐全");
  const modern = block('html[data-skin="modern"]{');
  ok(!!token(modern, "act") && /--bg:#F6F7F9/.test(modern), "现代极简浅色 token 已定义");
  const modernDark = block('html[data-skin="modern"][data-theme="dark"]{');
  ok(!!token(modernDark, "t3") && !!token(modernDark, "bg"), "现代极简深色 token 已定义");
  ok(/html\[data-skin="modern"\] \.fluid-bg\{display:none/.test(appCss), "现代皮肤去装饰流体背景");
  ok(/setAttribute\("data-theme",\s*"dark"\)/.test(teacherHtml) && /sd_skin/.test(teacherHtml), "教师端跟随主题与皮肤初始化");
  ok(/data-skin/.test(privacyHtml) && /color-scheme/.test(privacyHtml), "隐私页跟随主题与皮肤");
}

console.log("\n=== 3. 首页信息架构收口（保留全部原入口 ID） ===");
{
  const mustIds = ["homeSmart", "reviewStrip", "homePractice", "homeWrong", "homeUpload", "homePhoto",
                   "homeMastery", "homeWeekly", "homeConcept", "solEntry", "codeEntry",
                   "hsDone", "hsAcc", "hsPending", "hsPapers", "saveBar", "schoolBar", "homeSubjects"];
  const missing = mustIds.filter(id => indexHtml.indexOf('id="' + id + '"') < 0);
  ok(missing.length === 0, "原有首页入口/指标 ID 全保留", missing);
  ok(/class="home-dash"/.test(indexHtml) && /class="dash-main"/.test(indexHtml) && /class="dash-side"/.test(indexHtml), "首页拆成主学习列 + 状态侧栏");
  const ih = indexHtml.indexOf('id="homeSmart"'), ig = indexHtml.indexOf('class="home-grid"');
  ok(ih > 0 && ig > ih, "今日学习主卡排在「更多工具」之前");
  ok(indexHtml.indexOf('id="homeSmart"') < indexHtml.indexOf('id="homePractice"'), "主 CTA 是「今日学习」，练习入口降为工具");
  ok(/id="homeSmart"[^>]*role="button"/.test(indexHtml), "主卡保留 role=button");
  ok(/id="mainContent"/.test(indexHtml) && /class="skip-link"[^>]*href="#mainContent"/.test(indexHtml), "有 main 地标与跳过链接");
  ok(/@media\(min-width:1180px\)[\s\S]*?grid-template-columns:minmax\(0,1fr\) 344px/.test(appCss), "≥1180px 首页两列布局");
  ok(/body\.has-rail\{padding-left:224px\}/.test(appCss) || /padding-left:224px/.test(appCss), "桌面端为侧栏留出空间");
}

console.log("\n=== 4. 可访问性 ===");
{
  ok(!/user-scalable\s*=\s*no/.test(indexHtml) && !/maximum-scale\s*=\s*1/.test(indexHtml), "已移除禁止缩放");
  ok(/function initRoleButtonKeys/.test(indexHtml) && /keydown/.test(indexHtml), "role=button 卡片统一键盘委托");
  ok(/el\.setAttribute\("role", "status"\)/.test(indexHtml) && /aria-live/.test(indexHtml), "Toast 带 status / aria-live");
  ok(/aria-live="polite"/.test(indexHtml) && /id="saveBar"[^>]*aria-live/.test(indexHtml), "保存状态与班级条可播报");
  ok(/:focus-visible/.test(appCss) && /outline:2px solid var\(--act\)/.test(appCss), "统一可见焦点环");
  ok(/\.modal-overlay, \.school-modal\{overscroll-behavior:contain\}/.test(appCss), "弹窗滚动锁定（overscroll-behavior）");
  ok(/prefers-reduced-motion:reduce\}[^@]*?\.fluid-bg\{display:none!important\}/.test(appCss.replace(/\s+/g, " ")) || /prefers-reduced-motion:reduce\)\{[\s\S]{0,160}\.fluid-bg\{display:none!important\}/.test(appCss), "减弱动效覆盖流体背景整层");
  ok(/function initSideRail/.test(indexHtml) && /syncTabBar/.test(indexHtml), "侧栏与底部标签栏共用视图状态");
  ok(/currentSkin\(\)/.test(indexHtml) && /renderSkinSettings/.test(indexHtml), "皮肤状态可回显");
}

console.log("\n=== 5. 教师端 / 隐私页 / 班级弹窗 ===");
{
  ok(!/TEACH2026/.test(teacherHtml), "教师登录框不再暴露真实默认邀请码");
  ok(/placeholder="请输入管理员发放的教师邀请码"/.test(teacherHtml), "邀请码输入框改为中性提示");
  ok(!/\bS2\b/.test(teacherHtml.slice(teacherHtml.indexOf("teacher-foot"))), "教师页脚去掉过期的 S2 标记");
  ok(/id="themeToggle"/.test(teacherHtml) && /<script>[\s\S]*?sd_theme[\s\S]*?<\/script>/.test(teacherHtml), "教师端有主题初始化与切换");
  ok(/id="atomCount"/.test(teacherHtml) && /已选 0 \/ 8/.test(teacherHtml), "布置任务显示已选 N/8");
  ok(/aria-labelledby="teacherReportTitle"/.test(teacherHtml), "教师报告弹窗有可读标题");
  ok(/function busyRun/.test(teacherJs) && /function updateAtomCount/.test(teacherJs), "教师端按钮忙碌态 + 考点计数");
  ok(/checked\.length > 8/.test(teacherJs) && /x\.disabled = \(!x\.checked && n >= 8\)/.test(teacherJs), "考点超过 8 个时拦截并禁用其余勾选");
  ok(/e\.key === "Escape"/.test(teacherJs) && /reportReturnFocus/.test(teacherJs), "报告弹窗支持 Escape 与焦点归还");
  ok(/id="refreshStudents"/.test(teacherHtml) && /refreshStudents/.test(teacherJs), "学生列表可手动刷新（并随窗口聚焦刷新）");
  ok(/aria-labelledby", "smTitle"/.test(schoolJs) && /role="alert"/.test(schoolJs), "班级弹窗有标题关联与错误播报");
  ok(/e\.key === "Escape"/.test(schoolJs) && /e\.key === "Tab"/.test(schoolJs), "班级弹窗支持 Escape 与焦点循环");
  ok(/function setModalBusy/.test(schoolJs) && /正在加入…/.test(schoolJs), "加入班级按钮有 loading 防连点");
  ok(!/__________/.test(privacyHtml), "隐私页联系方式不再是下划线占位");
  ok(/body class="privacy-page"/.test(privacyHtml), "隐私页套用主题样式");
}

console.log("\n=== 6. 对比度（--t3 小字 ≥ 4.5:1） ===");
{
  const light = block(":root{");
  const dark = block('html[data-theme="dark"]{');
  ok(token(light, "t3") === "#6E6558", "纸墨浅色 --t3 已加深", token(light, "t3"));
  ok(token(dark, "t3") === "#9C9285", "纸墨深色 --t3 已提亮", token(dark, "t3"));
  const pairs = [
    ["纸墨浅色 surface", token(light, "t3"), token(light, "surface")],
    ["纸墨浅色 bg", token(light, "t3"), token(light, "bg")],
    ["纸墨深色 surface", token(dark, "t3"), token(dark, "surface")],
    ["现代浅色 surface", token(block('html[data-skin="modern"]{'), "t3"), token(block('html[data-skin="modern"]{'), "surface")],
    ["现代深色 surface", token(block('html[data-skin="modern"][data-theme="dark"]{'), "t3"), token(block('html[data-skin="modern"][data-theme="dark"]{'), "surface")]
  ];
  pairs.forEach(function (p) {
    const r = (p[1] && p[2]) ? ratio(p[1], p[2]) : 0;
    ok(r >= 4.5, p[0] + " 对比度 " + r.toFixed(2) + ":1", { fg: p[1], bg: p[2] });
  });
}

console.log("\n=== 7. 离线缓存版本 ===");
{
  const m = sw.match(/const CACHE\s*=\s*"([^"]+)"/);
  const cache = m ? m[1] : "";
  ok(/^sd-math-pwa-v\d+$/.test(cache), "sw.js CACHE 版本格式正确", cache);
  ok(version.sw === cache, "version.json 的 sw 与 sw.js 同步", { sw: version.sw, cache });
  ok(/\.\/teacher\.html/.test(sw) && /\.\/teacher\.js/.test(sw) && /\.\/app\.css/.test(sw), "SW 预缓存含教师端与公共样式");
  ok(version.app === "2026.12.25-1800", "version.json 主程序版本已更新", version.app);
}

console.log("\n" + (fail === 0 ? "✓ 全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败（通过 " + pass + "）"));
process.exit(fail === 0 ? 0 : 1);
