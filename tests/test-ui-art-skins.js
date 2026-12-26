/* 艺术皮肤回归（2026-12-23）：
 * 在纸墨 / 现代极简之外有两套全局皮肤——
 *   教材讲义 press：宋体排版、双线报头、目录点线引导、账页式数据、无方框
 *   晒图图纸 blueprint：蓝晒底 + 方格纸纹、标尺刻度、等宽标注、编号目录
 * 锁住：皮肤注册与切换、结构层（横栏代替左侧图标导航、无卡片方框、无图标方块）、
 * 字体层级、对比度、教师端 / 隐私页覆盖、窄屏单列，以及旧皮肤不被破坏。
 * 只读检查，不改文件。跑法：node tests/test-ui-art-skins.js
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
const privacyHtml = read("privacy.html");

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
  let from = 0, found = "";
  for (;;) {
    const i = appCss.indexOf(sel, from);
    if (i < 0) break;
    const j = appCss.indexOf("}", i);
    const b = appCss.slice(i, j);
    if (/--bg\s*:/.test(b)) found = b;
    from = j + 1;
  }
  return found;
}
function token(b, name) {
  const m = b.match(new RegExp("--" + name + "\\s*:\\s*(#[0-9A-Fa-f]{6})"));
  return m ? m[1] : null;
}

console.log("\n=== 1. 皮肤注册与入口 ===");
{
  ok(/press:\s*\{\s*label:\s*"雾白",\s*short:\s*"雾白"\s*\}/.test(indexHtml), "SKINS 注册「雾白 press」（Brilliant 参照）");
  ok(/blueprint:\s*\{\s*label:\s*"课堂蓝",\s*short:\s*"课堂蓝"\s*\}/.test(indexHtml), "SKINS 注册「课堂蓝 blueprint」（Khan Academy 参照）");
  ok(/var SKIN_ORDER = \["ink", "modern", "press", "blueprint"\]/.test(indexHtml), "四皮肤循环顺序固定为 ink → modern → press → blueprint");
  ok(/\[?\?&\]skin=\(ink\|modern\|press\|blueprint\)/.test(indexHtml), "URL 参数 ?skin= 支持四套皮肤");
  ok(/sk==="modern"\|\|sk==="press"\|\|sk==="blueprint"/.test(indexHtml), "首屏皮肤初始化包含 press / blueprint");
  const chipStart = indexHtml.indexOf('id="pmSkinChips"');
  const chips = indexHtml.slice(chipStart, indexHtml.indexOf("</div>", chipStart));
  ok(/data-skin="ink"/.test(chips) && /data-skin="modern"/.test(chips) && /data-skin="press"/.test(chips) && /data-skin="blueprint"/.test(chips), "个人设置皮肤选择器有 4 个按钮");
  ok(/雾白＝雾灰白 \+ 单一绿 \+ 衬线标题；课堂蓝＝离白 \+ 蓝金 \+ 六边形记号/.test(indexHtml), "皮肤提示文案说明两套新皮肤");
  ok(/sk==="modern"\|\|sk==="press"\|\|sk==="blueprint"/.test(teacherHtml), "教师端首屏跟随 press / blueprint");
  ok(/sk==="modern"\|\|sk==="press"\|\|sk==="blueprint"/.test(privacyHtml), "隐私页首屏跟随 press / blueprint");
}

console.log("\n=== 2. 雾白 press：Brilliant 参照 ===");
{
  const light = block('html[data-skin="press"]{');
  const dark = block('html[data-skin="press"][data-theme="dark"]{');
  ok(!!light && token(light, "bg") === "#F5F3F1", "press 底色是 Brilliant 的 #F5F3F1 雾白", light.slice(0, 60));
  ok(token(light, "act") === "#0F7A33" && /--stamp-bg:#29CC57; --stamp-t:#08240F/.test(light), "press 单一绿：文字绿 #0F7A33、主按钮 #29CC57 + 深字");
  ok(/--r-s:8px; --r-m:10px; --r-l:14px; --r-xl:16px/.test(light), "press 圆角 8–16px（学习产品的圆角语言）");
  ok(/--sh:none; --sh2:none/.test(light), "press 仍无投影");
  ok(!!token(dark, "bg") && !!token(dark, "t1") && !!token(dark, "surface"), "press 深色 token 完整");
  ok(/html\[data-skin="press"\] \.fluid-bg\{display:none!important\}/.test(appCss), "press 关闭流体光晕背景");
  ok(/html\[data-skin="press"\] body\{\s*font-family:"Inter","Manrope"/.test(appCss), "press 正文用 Manrope/Inter 一类的几何无衬线");
  ok(/html\[data-skin="press"\] \.home-top h1,\s*html\[data-skin="press"\] \.hsm-title[\s\S]{0,800}"Noto Serif SC"/.test(appCss), "press 标题用衬线（Noto Serif / 思源宋体）作编辑感时刻");
  ok(/html\[data-skin="press"\] body::after\{display:none\}/.test(appCss), "press 去掉纸纹颗粒，保持干净平面");
  ok(/html\[data-skin="press"\] \.home-top::after\{display:none\}/.test(appCss), "press 去掉双线规则");
  ok(/html\[data-skin="press"\] \.home-top h1\{font-size:56px; font-weight:700/.test(appCss), "press 刊名 56px / 700");
  ok(/html\[data-skin="press"\] \.hsm-title\{font-size:52px; font-weight:700/.test(appCss), "press 主标题 52px 衬线");
  ok(/html\[data-skin="press"\] \.hsm-go\{[\s\S]{0,220}background:var\(--stamp-bg\); color:var\(--stamp-t\); border:0; border-radius:10px/.test(appCss), "press 唯一主行动是亮绿实心按钮 + 深色字");
  ok(/html\[data-skin="press"\] \.home-smart::before\{display:none\}/.test(appCss), "press 去掉主区环境光斑");
  ok(/html\[data-skin="press"\] \.hs-num,\s*html\[data-skin="press"\] \.rs-num[\s\S]{0,200}"JetBrains Mono"/.test(appCss), "press 数字用等宽（JetBrains Mono / Consolas）");
  ok(/html\[data-skin="press"\] \.home-stats \.hs-item:first-child \.hs-num\{color:var\(--act\)\}/.test(appCss), "press 只有关键指标用绿色强调");
  ok(/html\[data-skin="press"\] \.sec-head \.sec-label::before\{width:10px; height:10px; border-radius:50%; background:var\(--stamp-bg\)\}/.test(appCss), "press 分区标记改为绿色圆点");
  ok(/html\[data-skin="press"\] \.home-tools \.hc-title\{[\s\S]{0,140}font-weight:650/.test(appCss), "press 工具标题换回无衬线 650 字重");
  ok(/html\[data-skin="press"\] \.hsub-bar\{height:6px; border-radius:3px; background:var\(--surface3\)\}/.test(appCss), "press 进度条改为圆角 6px");
  ok(/html\[data-skin="press"\] \.hsm-bars i\{width:6px; border-radius:3px/.test(appCss), "press 7 日柱改为圆角细柱");
  ok(/html\[data-skin="press"\] \.screen-\{|html\[data-skin="press"\] \.panel,/.test(appCss), "press 面板统一白底 + 14px 圆角");
  ok(/html\[data-skin="press"\] \.toast\{background:var\(--toast-bg\); color:var\(--toast-t\); border-left:0; border-radius:10px\}/.test(appCss), "press Toast 改为圆角深底");
  ok(/html\[data-skin="press"\] \.teacher-head h1\{font-size:30px; font-weight:700/.test(appCss), "press 教师端标题跟随");
}

console.log("\n=== 3. 课堂蓝 blueprint：Khan Academy 参照 ===");
{
  const light = block('html[data-skin="blueprint"]{');
  const dark = block('html[data-skin="blueprint"][data-theme="dark"]{');
  ok(!!light && token(light, "bg") === "#F7F8FA", "blueprint 底色是 Wonder Blocks 的 #F7F8FA 离白", light.slice(0, 60));
  ok(token(light, "act") === "#1558D6" && /--stamp-bg:#1865F2/.test(light), "blueprint 蓝：文字 #1558D6（保证对比度）、色块 #1865F2");
  ok(/--gold:#FFB100; --gold-t:#A65F00/.test(light), "blueprint 金色 #FFB100 只用于小面积强调");
  ok(/--r-s:8px; --r-m:12px; --r-l:16px/.test(light), "blueprint 圆角 8–16px");
  ok(/--sh:none; --sh2:none/.test(light), "blueprint 无投影");
  ok(!!token(dark, "bg") && token(dark, "bg") !== token(light, "bg"), "blueprint 深色版压暗底与卡片");
  ok(/html\[data-skin="blueprint"\] \.fluid-bg\{display:none!important\}/.test(appCss), "blueprint 关闭流体光晕背景");
  ok(/html\[data-skin="blueprint"\] body\{[\s\S]{0,220}background-image:none; background-color:var\(--bg\)/.test(appCss), "blueprint 去掉蓝晒网格，回到平底");
  ok(/html\[data-skin="blueprint"\] body::after\{display:none\}/.test(appCss), "blueprint 去掉纸纹颗粒");
  ok(/html\[data-skin="blueprint"\] \.home-top::after\{display:none\}/.test(appCss), "blueprint 去掉标尺刻度线");
  ok(/html\[data-skin="blueprint"\] \.ht-mark,\s*html\[data-skin="blueprint"\] \.sr-mark\{[\s\S]{0,240}clip-path:polygon\(25% 2%,75% 2%,100% 50%,75% 98%,25% 98%,0 50%\)/.test(appCss), "blueprint 品牌记号改为六边形（Khan 的几何记号做法）");
  ok(/html\[data-skin="blueprint"\] \.home-top h1\{font-size:42px; font-weight:750/.test(appCss), "blueprint 刊名 42px / 750");
  ok(/html\[data-skin="blueprint"\] \.hsm-title\{font-size:52px; font-weight:750/.test(appCss), "blueprint 主标题 52px");
  ok(/html\[data-skin="blueprint"\] \.hsm-go\{[\s\S]{0,260}background:var\(--stamp-bg\); color:var\(--stamp-t\); border-radius:12px/.test(appCss), "blueprint 主按钮蓝底白字 12px 圆角");
  ok(/box-shadow:0 4px 0 #0F4FCB/.test(appCss), "blueprint 按钮带深蓝底边（可按压感）");
  ok(/html\[data-skin="blueprint"\] \.home-smart::before\{display:none\}/.test(appCss), "blueprint 去掉主区环境光斑");
  ok(/html\[data-skin="blueprint"\] \.hs-num\{font-size:24px; font-weight:750/.test(appCss), "blueprint 指标数字 24px / 750");
  ok(/html\[data-skin="blueprint"\] \.rs-num\{font-size:30px; font-weight:750; color:var\(--gold-t\)\}/.test(appCss), "blueprint 待复习数字用金色");
  ok(/html\[data-skin="blueprint"\] \.sec-head \.sec-label::before\{width:8px; height:18px; border-radius:3px; background:var\(--gold\)/.test(appCss), "blueprint 分区标记改为金色竖条");
  ok(/html\[data-skin="blueprint"\] \.hsm-bars i\.today\{background:var\(--gold\)/.test(appCss), "blueprint 今日柱用金色");
  ok(/html\[data-skin="blueprint"\] \.home-tools \.home-card::before\{[\s\S]{0,140}"JetBrains Mono"/.test(appCss), "blueprint 目录序号用等宽蓝色");
  ok(/html\[data-skin="blueprint"\] \.pv-card\{[\s\S]{0,120}border-radius:14px/.test(appCss), "blueprint 隐私页卡片跟随");
}

console.log("\n=== 4. 结构层：横栏、无方框、无图标方块 ===");
{
  ["press", "blueprint"].forEach(function (sk) {
    ok(new RegExp('html\\[data-skin="' + sk + '"\\] body\\.has-rail\\{padding-left:0\\}').test(appCss), sk + "：取消左侧固定栏的 224px 留白");
    ok(new RegExp('html\\[data-skin="' + sk + '"\\] \\.side-rail\\{[\\s\\S]{0,200}position:sticky').test(appCss), sk + "：侧栏改成顶部横栏");
    ok(new RegExp('html\\[data-skin="' + sk + '"\\] \\.sr-item svg\\{display:none\\}').test(appCss), sk + "：导航去掉图标（最常见模板味）");
    ok(new RegExp('html\\[data-skin="' + sk + '"\\] \\.ht-eyebrow\\{display:none\\}').test(appCss), sk + "：去掉与主标题重复的小字眉");
    ok(new RegExp('html\\[data-skin="' + sk + '"\\] \\.home-stats \\.hs-item\\{[\\s\\S]{0,220}flex-direction:row-reverse').test(appCss), sk + "：数据改为账页行（标签左、数值右）");
    ok(new RegExp('html\\[data-skin="' + sk + '"\\] \\.home-tools \\.hc-meta\\{').test(appCss), sk + "：工具说明移到标题同一行的右侧");
    ok(new RegExp('html\\[data-skin="' + sk + '"\\] \\.home-tools \\.home-card \\.hc-icon,\\s*html\\[data-skin="' + sk + '"\\] \\.home-tools \\.home-card \\.hc-mark\\{display:none!important\\}').test(appCss), sk + "：工具行不用图标方块或水印图形");
    ok(new RegExp('html\\[data-skin="' + sk + '"\\] \\.home-tools \\.home-card\\{[\\s\\S]{0,260}grid-column:auto!important').test(appCss), sk + "：工具条目不再跨两列");
    ok(new RegExp('html\\[data-skin="' + sk + '"\\] \\.(paper-tab|bank-cat)').test(appCss), sk + "：练习试卷列表跟随皮肤");
    ok(new RegExp('html\\[data-skin="' + sk + '"\\] \\.home-tools \\.home-card:hover\\{[^}]*transform:none').test(appCss), sk + "：取消悬停位移与投影");
    ok(new RegExp('html\\[data-skin="' + sk + '"\\] \\.tabbar').test(appCss), sk + "：手机底栏跟随皮肤");
  });
  ok(/html\[data-skin="press"\] \.sr-mark\{display:none\}/.test(appCss), "press 去掉圆角方块徽标");
  ok(/html\[data-skin="press"\] \.ht-mark,\s*html\[data-skin="press"\] \.ht-eyebrow\{display:none\}/.test(appCss), "press 首页不再重复出现方块 logo");
  ok(/html\[data-skin="press"\] \.review-strip\{[\s\S]{0,240}border-bottom:1px solid var\(--t1\)/.test(appCss), "press 待复习改为栏底线，不做卡片");
  ok(/html\[data-skin="press"\] \.seg-tab\.active\{[\s\S]{0,160}box-shadow:inset 0 -2px 0 var\(--act\)/.test(appCss), "press 选项卡改为下划线，不做色块");
  ok(/html\[data-skin="press"\] \.paper-tab, html\[data-skin="press"\] \.bank-cat\{[\s\S]{0,220}border-bottom:1px solid var\(--line\)/.test(appCss), "press 试卷列表改为目录行");
  ok(/html\[data-skin="press"\] \.home-tools \.home-card::before\{[\s\S]{0,340}font-family:Georgia/.test(appCss), "press 目录序号用衬线数字（旧体数字观感）");
  ok(/html\[data-skin="press"\] \.home-stats \.hs-item::before\{display:none!important\}/.test(appCss), "press 去掉统计格原有的竖分隔线");
  ok(/html\[data-skin="blueprint"\] \.hsm-title em\{[\s\S]{0,200}border:0/.test(appCss), "blueprint 状态标签不加小方框");
  ok(/html\[data-skin="blueprint"\] \.dash-side\{border-left:1px solid var\(--line2\); padding-left:30px\}/.test(appCss), "blueprint 两栏之间只留一条细栏线");
}

console.log("\n=== 5. 其它页面覆盖 ===");
{
  ["press", "blueprint"].forEach(function (sk) {
    ok(new RegExp('html\\[data-skin="' + sk + '"\\] \\.panel,').test(appCss), sk + "：panel 面板覆盖");
    ok(new RegExp('html\\[data-skin="' + sk + '"\\] \\.question-card,').test(appCss), sk + "：答题 question-card 覆盖");
    ok(new RegExp('html\\[data-skin="' + sk + '"\\] \\.wk-card,').test(appCss), sk + "：错题卡片覆盖");
    ok(new RegExp('html\\[data-skin="' + sk + '"\\] \\.sol-card,').test(appCss), sk + "：解答题卡片覆盖");
    ok(new RegExp('html\\[data-skin="' + sk + '"\\] \\.up-drop,').test(appCss), sk + "：导入上传区覆盖");
    ok(new RegExp('html\\[data-skin="' + sk + '"\\] \\.modal-content').test(appCss), sk + "：弹窗覆盖");
    ok(new RegExp('html\\[data-skin="' + sk + '"\\] \\.profile-content').test(appCss), sk + "：个人设置页覆盖");
    ok(new RegExp('html\\[data-skin="' + sk + '"\\] \\.pm-skin-chips button\\.on').test(appCss), sk + "：皮肤选择器选中态覆盖");
    ok(new RegExp('html\\[data-skin="' + sk + '"\\] \\.t-card').test(appCss), sk + "：教师端卡片覆盖");
    ok(new RegExp('html\\[data-skin="' + sk + '"\\] \\.toast').test(appCss), sk + "：Toast 覆盖");
  });
  ok(/html\[data-skin="blueprint"\] \.option\.correct-answer \.opt-letter\{background:var\(--ok\); color:#0E2A22\}/.test(appCss), "blueprint 对错选项保留可读对比度");
  ok(/html\[data-skin="blueprint"\] body\.teacher-page,\s*html\[data-skin="blueprint"\] body\.privacy-page,\s*html\[data-skin="blueprint"\]\[data-theme="dark"\] body\.teacher-page,\s*html\[data-skin="blueprint"\]\[data-theme="dark"\] body\.privacy-page\{background-image:none; background-color:var\(--bg\)\}/.test(appCss), "blueprint 教师端 / 隐私页退出旧蓝晒底，回到离白纸面");
  ok(/html\[data-skin="press"\] body\.teacher-page,\s*html\[data-skin="press"\] body\.privacy-page\{[\s\S]{0,160}background-color:var\(--bg\)/.test(appCss), "press 教师端 / 隐私页共用纸底");
  ok(/@media\(max-width:760px\)\{[\s\S]{0,200}html\[data-skin="press"\] \.home-tools \.home-grid,\s*html\[data-skin="blueprint"\] \.home-tools \.home-grid\{grid-template-columns:1fr\}/.test(appCss), "窄屏下两套皮肤的更多工具回到单列");
}

console.log("\n=== 5b. 次级页面收口（v8）：掌握度 / 报告 / 设置 / 概念动画 / 关系图 ===");
{
  ok(/html\[data-skin="press"\] \.pm-chips:not\(\.pm-skin-chips\) button\.on,\s*html\[data-skin="press"\] \.pm-subj-chips \[data-subject="__all__"\]\.on\{[\s\S]{0,140}background:var\(--act-soft\); border-color:var\(--act-line\); color:var\(--act\)/.test(appCss), "press 学科/目标/模式 chips 选中态 = 浅绿底细边（不再是实心色块）");
  ok(/html\[data-skin="blueprint"\] \.pm-chips:not\(\.pm-skin-chips\) button\.on,\s*html\[data-skin="blueprint"\] \.pm-subj-chips \[data-subject="__all__"\]\.on\{[\s\S]{0,140}background:var\(--blue-soft\)/.test(appCss), "blueprint 学科/目标/模式 chips 选中态 = 浅蓝底细边");
  ok(/html\[data-skin="press"\] \.tn-opt\.on\{background:var\(--act-soft\); border-color:var\(--act-line\); color:var\(--act\)/.test(appCss), "press 语气三档选中态 = 浅绿底");
  ok(/html\[data-skin="blueprint"\] \.tn-opt\.on\{background:var\(--blue-soft\)/.test(appCss), "blueprint 语气三档选中态 = 浅蓝底");
  ok(/html\[data-skin="press"\] \.mst-mode button\.on\{background:var\(--act-soft\); border-color:var\(--act-line\); color:var\(--act\)/.test(appCss), "press 掌握度「按考点/按知识域」统一成药丸");
  ok(/html\[data-skin="blueprint"\] \.mst-mode button\.on\{background:var\(--blue-soft\)/.test(appCss), "blueprint 掌握度分段统一成药丸");
  ok(/html\[data-skin="press"\] \.mst-dom-b\{background:transparent; border-top:1px solid var\(--hair\)/.test(appCss), "press 掌握度域展开改为发丝线目录行（去掉灰色内嵌块）");
  ok(/html\[data-skin="press"\] \.wk-tab\.on\{background:var\(--act-soft\); border-color:var\(--act-line\); color:var\(--act\)/.test(appCss), "press 学习报告「本周/画像」= 浅绿药丸");
  ok(/html\[data-skin="blueprint"\] \.wk-tab\.on\{background:var\(--blue-soft\)/.test(appCss), "blueprint 学习报告「本周/画像」= 浅蓝药丸");
  ok(/html\[data-skin="press"\] \.cc-badge\{[\s\S]{0,260}background:transparent; border:0/.test(appCss), "press 概念动画栏目名去掉旧色块标签");
  ok(/html\[data-skin="press"\] \.cc-links \.cc-go\{[\s\S]{0,260}linear-gradient\(180deg,#3CD96B 0%,#28CC56 100%\)/.test(appCss), "press 概念动画主按钮 = 可按压绿渐变");
  ok(/html\[data-skin="blueprint"\] \.cc-links \.cc-go\{[\s\S]{0,260}linear-gradient\(180deg,#2E78F8 0%,#1865F2 100%\)/.test(appCss), "blueprint 概念动画主按钮 = 可按压蓝渐变");
  ok(/html\[data-skin="blueprint"\] \.cc-badge::before\{[^}]*background:#FFB100/.test(appCss), "blueprint 概念动画栏目名用金色短竖条记号");
  ok(/html\[data-skin="press"\] \.grem-b\{[\s\S]{0,320}border-top:1px solid var\(--hair\)/.test(appCss), "press 关系图空态入口改为目录行");
  ok(/html\[data-skin="press"\] \.gr-go\{[\s\S]{0,200}linear-gradient\(180deg,#3CD96B 0%,#28CC56 100%\)/.test(appCss), "press 关系图「开练这个考点」= 可按压绿渐变");
  ok(/html\[data-skin="blueprint"\] \.gr-go\{[\s\S]{0,200}linear-gradient\(180deg,#2E78F8 0%,#1865F2 100%\)/.test(appCss), "blueprint 关系图「开练这个考点」= 可按压蓝渐变");
  ok(/html\[data-skin="blueprint"\] \.t-class-item\.on\{background:var\(--blue-soft\); border-color:rgba\(24,101,242,\.35\)\}/.test(appCss), "blueprint 教师端班级选中项改为浅蓝");
  ok(/html\[data-skin="blueprint"\] \.t-field input,\s*html\[data-skin="blueprint"\] \.t-card input\{border-bottom:1px solid rgba\(33,36,44,\.22\)\}/.test(appCss), "blueprint 教师端输入框回到下划线");
}

console.log("\n=== 6. 对比度（新皮肤小字 / 正文强调 ≥ 4.5:1） ===");
{
  const pl = block('html[data-skin="press"]{');
  const pd = block('html[data-skin="press"][data-theme="dark"]{');
  const bl = block('html[data-skin="blueprint"]{');
  const bd = block('html[data-skin="blueprint"][data-theme="dark"]{');
  const pairs = [
    ["讲义浅色 t3/surface", pl, "t3", "surface"],
    ["讲义浅色 t3/bg", pl, "t3", "bg"],
    ["讲义浅色 act/surface", pl, "act", "surface"],
    ["讲义浅色 t2/surface", pl, "t2", "surface"],
    ["讲义深色 t3/surface", pd, "t3", "surface"],
    ["讲义深色 t3/bg", pd, "t3", "bg"],
    ["讲义深色 act/surface", pd, "act", "surface"],
    ["晒图浅色 t3/surface", bl, "t3", "surface"],
    ["晒图浅色 t3/bg", bl, "t3", "bg"],
    ["晒图浅色 t3/surface2", bl, "t3", "surface2"],
    ["晒图浅色 act/surface", bl, "act", "surface"],
    ["晒图浅色 act/surface2", bl, "act", "surface2"],
    ["晒图深色 t3/surface", bd, "t3", "surface"],
    ["晒图深色 t3/bg", bd, "t3", "bg"],
    ["晒图深色 act/surface", bd, "act", "surface"]
  ];
  pairs.forEach(function (p) {
    const fg = token(p[1], p[2]), bg = token(p[1], p[3]);
    const r = (fg && bg) ? ratio(fg, bg) : 0;
    ok(r >= 4.5, p[0] + " 对比度 " + r.toFixed(2) + ":1", { fg: fg, bg: bg });
  });
  const stampBg = token(bl, "stamp-bg"), stampT = token(bl, "stamp-t");
  ok(stampBg && stampT && ratio(stampT, stampBg) >= 4.5, "晒图红块主按钮文字对比度 " + (ratio(stampT, stampBg)).toFixed(2) + ":1");
}

console.log("\n=== 7. 旧皮肤不受影响 ===");
{
  ok(/html\[data-skin="modern"\]\{/.test(appCss) && /html\[data-skin="modern"\]\[data-theme="dark"\]\{/.test(appCss), "现代极简皮肤保留");
  ok(/<html lang="zh-CN" data-skin="press">/.test(indexHtml), "新用户默认皮肤落在雾白 press");
  ok(/var SKIN_DEFAULT = "press";/.test(indexHtml) && /return SKINS\[s\] \? s : SKIN_DEFAULT;/.test(indexHtml) && /s = SKINS\[s\] \? s : SKIN_DEFAULT;/.test(indexHtml), "currentSkin / applySkin 的兜底都走 SKIN_DEFAULT");
  ok(/<html lang="zh-CN" data-skin="press">/.test(teacherHtml) && /<html lang="zh-CN" data-skin="press">/.test(privacyHtml), "教师端 / 隐私页默认也跟随雾白");
  ok(/sk==="ink"\|\|sk==="modern"\|\|sk==="press"\|\|sk==="blueprint"/.test(indexHtml), "首屏脚本允许把已保存的 ink 回写，老用户选择不被默认值覆盖");
  ok(!/html\[data-skin="press"\] \.home-card\{/.test(appCss), "press 的首页工具样式限定在 .home-tools 内，不大范围改旧卡片");
}

console.log("\n=== 8. 首次引导：开头一步挑皮肤 ===");
{
  const stepStart = indexHtml.indexOf("var TOUR_STEPS = [");
  const firstStep = indexHtml.slice(stepStart, indexHtml.indexOf("},", stepStart) + 2);
  ok(/center: true, skinPick: true/.test(firstStep) && /先挑一个顺眼的界面/.test(firstStep), "教程第一步是选皮肤（居中、可跳过的下一步）");
  ok(/点一下就能整页换肤/.test(firstStep) && /个人设置 → 界面主题/.test(firstStep), "文案说明可实时预览、之后去哪换");
  ok(/class="tour-skins" hidden/.test(indexHtml), "教程提示里预留色卡容器（默认隐藏）");
  ok(/applySkin\(btn\.getAttribute\("data-tour-skin"\)\)/.test(indexHtml), "点色卡立刻 applySkin：整页实时预览并记住选择");
  ok(/tour-skin' \+ \(on \? " on" : ""\) \+ '[\s\S]{0,160}aria-pressed/.test(indexHtml), "色卡带选中态与 aria-pressed");
  ok(/\.tour-skins\{display:grid; grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/.test(appCss), "四张色卡 2×2 排布");
  ok(/\.ts-ink\{[^}]*--tsact:#9C3B2C/.test(appCss) && /\.ts-modern\{[^}]*--tsact:#0F766E/.test(appCss) && /\.ts-press\{[^}]*--tsact:#29CC57/.test(appCss) && /\.ts-blueprint\{[^}]*--tsact:#1865F2/.test(appCss), "色卡用四套皮肤各自的真实底色与主色预览");
  ok(/\.tour-skin\.on \.ts-swatch\{box-shadow:0 0 0 2px var\(--surface\), 0 0 0 4px var\(--act\)\}/.test(appCss), "选中色卡外圈跟着当前皮肤主色");
  ok(/"theme_color": "#F5F3F1"/.test(read("manifest.json")) && /"background_color": "#F5F3F1"/.test(read("manifest.json")), "PWA 启动底色 / 主题色跟随默认雾白 #F5F3F1");
  ok(/<meta name="theme-color" content="#F5F3F1" media="\(prefers-color-scheme: light\)">/.test(indexHtml) && /<meta name="theme-color" content="#F5F3F1" media="\(prefers-color-scheme: light\)">/.test(teacherHtml), "浏览器地址栏主题色跟随默认雾白");
}

console.log("\n=== 9. P2 无障碍：触控目标 44px / 教程键盘操作 / 教师端会话过期 ===");
{
  const teacherJs = read("teacher.js");
  /* 触屏区块：只在 hover:none 或窄屏下生效，桌面密度不变 */
  const touchBlock = appCss.slice(appCss.lastIndexOf("@media(hover:none),(max-width:760px){"));
  ok(touchBlock.indexOf(".tour-skin.on .ts-name") < 0 && /button,\s*\[role="button"\],\s*select\{min-height:44px\}/.test(touchBlock), "触屏下按钮 / 角色按钮 / 下拉统一 min-height:44px");
  ok(/button,\s*\[role="button"\]\{min-width:44px\}/.test(touchBlock) && /button\.pm-link\{min-width:0\}/.test(touchBlock), "按钮最小宽度 44px，纯文字链式按钮不加宽");
  ok(/\.icon-btn, \.modal-close\{[\s\S]{0,120}min-width:44px; min-height:44px/.test(touchBlock), "页头图标按钮 / 弹窗关闭 44×44 热区");
  ok(/\.back-btn\{min-height:44px/.test(touchBlock) && /\.theme-chip\{min-width:44px; min-height:44px/.test(touchBlock), "返回 / 主题按钮 ≥44");
  ok(/\.chip\{height:44px; padding:0 14px; border-radius:22px\}/.test(touchBlock) && /body\.in-quiz #filterBar \.chip\{height:44px/.test(touchBlock), "药丸 / 筛选 chip 统一 44 高");
  ok(/\.wf-chip, \.wk-mode, \.wk-pick, \.rr-chip\{min-height:44px/.test(touchBlock) && /\.rec-btn, \.clear-all-btn, \.sb-btn\{min-height:44px\}/.test(touchBlock), "错题 / 复习 / 导入等次要操作按钮 ≥44");
  ok(/\.sdviz \.vz-play\{width:44px; height:44px\}/.test(touchBlock) && /\.sdviz \.vz-scrub\{height:46px; margin:-13px 0\}/.test(touchBlock), "概念动画播放键与滑杆热区 ≥44");
  ok(/html\[data-skin\] \.chip\{height:44px; padding:0 14px; border-radius:22px\}/.test(touchBlock) && /html\[data-skin\] \.wk-mode,\s*html\[data-skin\] \.wf-chip,\s*html\[data-skin\] \.cmp-chip\{min-height:44px; padding:10px 14px; border-radius:22px\}/.test(touchBlock), "皮肤层的 chip / 分段也被压回 44 高（同等优先级、后写覆盖）");
  ok(/html\[data-skin\] \.sc-btn\{min-height:44px; padding:10px 13px\}/.test(touchBlock) && /\.sm-consent\{min-height:44px; align-items:center; padding:6px 0/.test(touchBlock) && /\.sm-consent input\{width:18px; height:18px/.test(touchBlock), "班级弹窗按钮与同意勾选整行 ≥44（复选框由整行 label 承接）");
  ok(/html\[data-skin\] \.t-btn, \.t-btn\{min-height:44px; padding:10px 14px\}/.test(touchBlock) && /\.teacher-head-right \.theme-chip\{min-height:44px/.test(touchBlock) && /\.teacher-page \.t-note a, \.teacher-page \.t-login a\{display:inline-flex; align-items:center; min-height:44px\}/.test(touchBlock), "教师端按钮 / 主题切换 / 隐私链接 ≥44");
  ok(/input:not\(\[type=checkbox\]\):not\(\[type=radio\]\):not\(\[type=range\]\):not\(\[type=file\]\):not\(\[type=hidden\]\),\s*textarea\{min-height:44px\}/.test(touchBlock), "文本输入框 / 文本域高度 ≥44");
  ok(/\.tour-tip button:focus-visible\{outline:2px solid var\(--act\); outline-offset:2px\}/.test(appCss), "教程按钮键盘焦点可见");
  /* 教程键盘操作 */
  ok(/tip\.setAttribute\("role", "dialog"\)[\s\S]{0,140}aria-modal[\s\S]{0,90}aria-label", "新手教程"\)/.test(indexHtml), "教程提示是可访问对话框（role=dialog / aria-modal）");
  ok(/k === "Escape" \|\| k === "Esc"[\s\S]{0,120}tourFinish\(true\)[\s\S]{0,80}toast\("已退出教程"\)/.test(indexHtml), "教程内按 Esc 直接退出并提示");
  ok(/k === "ArrowRight" \|\| k === "ArrowDown" \|\| k === "ArrowLeft" \|\| k === "ArrowUp"[\s\S]{0,640}\.focus\(\)/.test(indexHtml), "选皮肤色卡支持方向键移动焦点");
  ok(/document\.addEventListener\("keydown", tour\._key\)/.test(indexHtml) && /document\.removeEventListener\("keydown", tour\._key\)/.test(indexHtml) && /tour\._key = null/.test(indexHtml), "键盘监听成对挂载 / 移除，不随重看教程累积");
  ok(/skinBox\.setAttribute\("role", "group"\)[\s\S]{0,100}aria-label/.test(indexHtml), "色卡组带分组语义与操作说明");
  /* 教师端会话过期 */
  ok(/function authExpired\(\)/.test(teacherJs) && /res\.status === 401 \|\| res\.status === 403\) && !\/\\\/teacher\\\/login\$\/\.test\(String\(path\)\)\) authExpired\(\)/.test(teacherJs), "任意教师接口 401/403 统一走 authExpired（登录失败不误触发）");
  ok(/state\.resumeClassId = resume;/.test(teacherJs) && /var back = state\.resumeClassId \|\| "";/.test(teacherJs) && /loadClasses\(back\)/.test(teacherJs), "记下失效前班级，重新登录后自动回到该班级");
  ok(/登录已过期，请重新输入邀请码；登录后会自动回到刚才的班级并刷新看板/.test(teacherJs), "登录页说明过期原因与后续动作");
  ok(/id="sessionNote"[\s\S]{0,100}role="status" aria-live="polite"/.test(teacherHtml) && /\.t-session-note\{/.test(appCss), "重新登录成功后顶部轻提示（可读屏播报）");
  ok(/loadDashboard\(\)\.catch\(function \(\) \{\}\); loadStudents\(\)\.catch\(function \(\) \{\}\); loadPacks\(\)/.test(teacherJs), "窗口重新聚焦时静默刷新看板 / 学生 / 课程包");
  ok(/return loadClasses\(keep\)\.catch\(function \(e\) \{[\s\S]{0,120}刷新失败/.test(teacherJs), "刷新按钮连同班级列表一起刷新（退班后人数同步）");
}

console.log("\n=== 10. Service Worker 不缓存接口 ===");
{
  const sw = read("sw.js");
  const bypass = 'if (/^\\/api\\//.test(_u.pathname)) return;';
  const bp = sw.indexOf(bypass), cp = sw.indexOf("caches.match(req)");
  ok(bp >= 0, "sw.js 对 /api/ 请求直接旁路（交给网络，不进缓存）", bp);
  ok(bp >= 0 && cp > bp, "旁路判断写在静态资源缓存逻辑之前");
  ok(/var _u = new URL\(req\.url\);[\s\S]{0,260}var _u = new URL/.test(sw) === false, "_u 只解析一次（没有重复声明）");
}

console.log("\n=== 11. 减少动态效果（prefers-reduced-motion）与读屏名称 ===");
{
  const vizJs = read("viz.js");
  const rmAnchor = appCss.indexOf("整站降级");
  const rmStart = rmAnchor >= 0 ? appCss.indexOf("@media(prefers-reduced-motion:reduce){", rmAnchor) : -1;
  const rmBlock = rmStart >= 0 ? appCss.slice(rmStart, rmStart + 900) : "";
  ok(rmStart >= 0 && /^@media\(prefers-reduced-motion:reduce\)\{\s*\.fluid-bg\{display:none!important\}/.test(rmBlock), "流体背景整层隐藏写在全局降级块开头");
  ok(/animation-duration:\.001ms!important; animation-delay:0s!important; animation-iteration-count:1!important/.test(rmBlock), "全局动画压到 0.001ms、去延迟、只播一次（依赖 animationend 的逻辑照常收到事件）");
  ok(/transition-duration:\.001ms!important; transition-delay:0s!important/.test(rmBlock), "全局过渡同样压到 0.001ms（此前只停了 animation，169 个过渡仍在动）");
  ok(/scroll-behavior:auto!important/.test(rmBlock), "滚动一律瞬移");
  ok(/\.home-card:hover, \.home-smart:hover, \.paper-tab:hover, \.bank-cat:hover\{transform:none\}/.test(rmBlock), "悬停抬升类装饰位移取消");
  /* JS 平滑滚动统一走 motionReduced() 判定 */
  ok(/function motionReduced\(\)\{[\s\S]{0,220}matchMedia\("\(prefers-reduced-motion: reduce\)"\)/.test(indexHtml), "motionReduced() 每次现查系统偏好（改了立即生效）");
  ok(/function scrollBeh\(\)\{ return motionReduced\(\) \? "auto" : "smooth"; \}/.test(indexHtml), "scrollBeh() 在减少动态时返回 auto");
  ok(!/behavior:\s*["']smooth["']/.test(indexHtml), "页面里不再有写死的 behavior:\"smooth\"");
  ok((indexHtml.match(/behavior: scrollBeh\(\)/g) || []).length === 8, "8 处滚动调用全部改走 scrollBeh()", (indexHtml.match(/behavior: scrollBeh\(\)/g) || []).length);
  /* 读屏名称补齐（CDP 无障碍树自查发现的三类无名称控件） */
  ok(/<select id="upSubject" aria-label="所属学科">/.test(indexHtml), "导入页「所属学科」下拉有读屏名称");
  ok(/<input id="pmGoal"[^>]*aria-label="自定义每日目标题数"/.test(indexHtml), "个人设置「自定义每日目标题数」有读屏名称");
  ok(/scrub\.setAttribute\("aria-label", "动画进度"\)/.test(vizJs) && /scrub\.setAttribute\("aria-valuetext", Math\.round\(t \* 100\) \+ "%"\)/.test(vizJs), "概念动画进度滑杆有名称与百分比读数");
  ok(/var playBtn = document\.createElement\("button"\);\s*playBtn\.type = "button";\s*playBtn\.className = "vz-play";/.test(vizJs), "概念动画播放键改为原生 button（Tab 可达、Enter/空格可触发）");
  ok(/function syncPlayUi\(\)[\s\S]{0,260}playBtn\.textContent = playing \? "⏸" : "▶"[\s\S]{0,120}playBtn\.setAttribute\("aria-label", label\)/.test(vizJs), "播放键读屏名随状态切换（播放 / 暂停 / 下一帧）");
  ok(/function reducedMotion\(\)[\s\S]{0,220}prefers-reduced-motion: reduce/.test(vizJs) && /下一帧（已开启减少动态效果）/.test(vizJs), "viz.js 识别系统减少动态偏好并给出「下一帧」提示");
  ok(/if \(reducedMotion\(\)\) \{\s*t = \(Math\.floor\(t \* 8 \+ 1e-6\) \+ 1\) \/ 8;[\s\S]{0,160}render\(\);[\s\S]{0,60}return;/.test(vizJs), "减少动态下点播放键只前进 1/8 圈（不启动 rAF 连续扫动）");
  ok(/\.sdviz \.vz-play\{[^}]*padding:0;/.test(appCss), "原生 button 版本重置内边距，保持圆形播放键外观");
}

console.log("\n" + (fail === 0 ? "✓ 全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败（通过 " + pass + "）"));
process.exit(fail === 0 ? 0 : 1);
