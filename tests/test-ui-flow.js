/* 手机端 UI 全流程回归（Playwright / CDP）
 *
 * 引入的是 GitHub microsoft/playwright（70k+ stars）的 playwright-core：
 * 不下载浏览器，用系统里的 Edge；既能跑单文件版，也能通过 CDP 直连
 * 模拟器 WebView，同一套流程跑两遍。
 *
 *   node tests/test-ui-flow.js                 # 跑单文件版（桌面 Edge）
 *   node tests/test-ui-flow.js device         # 连模拟器里的 APK WebView
 *
 * 检查的是「点得动、跳得对、不报错」，不是截图比对：
 * 每次点击后读 currentView 和对应容器，并全程收集 pageerror。
 */
"use strict";
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright-core");
const { connectDevicePage } = require("./lib/cdp-page.js");

const ROOT = path.resolve(__dirname, "..");
const ARTIFACT = path.resolve(ROOT, "../手机端/作品-手机版.html");
const FILE_URL = "file:///" + ARTIFACT.replace(/\\/g, "/");
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const CDP = process.env.CDP_URL || "http://127.0.0.1:9222";

let pass = 0, fail = 0;
const failures = [];
function ok(cond, label, extra) {
  if (cond) { pass++; console.log("  ✓ " + label); }
  else { fail++; failures.push(label); console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); }
}

async function runChecks(page, tag, opts) {
  const adbPath = opts && opts.adbPath;
  const errors = [];
  page.on("pageerror", e => errors.push("pageerror: " + e.message));
  page.on("console", m => {
    if (m.type() === "error" && !/favicon|net::ERR_FILE_NOT_FOUND.*favicon/.test(m.text()))
      errors.push("console: " + m.text().slice(0, 160));
  });

  const view = () => page.evaluate(() => (typeof currentView !== "undefined") ? currentView : null);
  const wait = (ms) => page.waitForTimeout(ms);
  /* 页面启动是异步的（题库 3MB 后台加载），先等框架就绪 */
  await page.waitForFunction(() => typeof currentView !== "undefined" && typeof showView === "function", null, { timeout: 25000 });

  console.log("\n--- [" + tag + "] 首页与基础状态 ---");
  ok(["home","practice","mastery","graph","wrong","weekly","upload","photo","solution"].indexOf(await view()) >= 0, "页面启动成功（currentView=" + await view() + "）");
  const data = await page.evaluate(() => ({
    edges: (typeof PREREQ !== "undefined" && PREREQ.edges) ? PREREQ.edges.length : 0,
    domains: (typeof PREREQ !== "undefined" && PREREQ.domains) ? Object.keys(PREREQ.domains).length : 0,
    diag: (typeof DIAGNOSTIC !== "undefined" && DIAGNOSTIC.picks) ? Object.keys(DIAGNOSTIC.picks).length : 0,
    atoms: (typeof ATOM_KB !== "undefined") ? Object.keys(ATOM_KB).length : 0
  }));
  ok(data.edges === 296, "先修边 296 条", data);
  ok(data.domains === 29, "知识域 29 个", data);
  ok(data.diag === 201, "诊断题 201 道", data);

  /* ---------- 关系图：空态 → 局部 → 深度 → 全图 → 点节点 ---------- */
  console.log("\n--- [" + tag + "] 关系图 ---");
  await page.evaluate(() => { grState.selected = null; grState.mode = "local"; showView("graph"); });
  await wait(250);
  ok(await view() === "graph", "进入关系图视图");
  ok(await page.locator("#grEmpty").isVisible(), "默认空态可见（不是一上来糊全图）");
  const picks = await page.locator("[data-grpick]").count();
  ok(picks >= 2, "空态有 " + picks + " 个可点入口");

  await page.locator("[data-grpick]").first().click();
  await wait(300);
  const localNodes = await page.locator("[data-grnode]").count();
  ok(localNodes >= 3 && localNodes <= 12, "点入口 → 局部图 " + localNodes + " 个节点（可读规模）");
  ok(await page.locator(".gr-node.is-sel").count() === 1, "有且只有一个选中节点");
  ok(await page.locator("[data-grgo]").count() === 1, "详情卡有「开练这个考点」");
  ok(await page.locator("#grSvg rect").count() === localNodes, "胶囊节点渲染数一致");

  const sel0 = await page.evaluate(() => grState.selected);
  /* 深度切换 */
  const d2 = page.locator('#grDepth [data-grdepth="2"]');
  if (await d2.count()) {
    await d2.click(); await wait(250);
    const n2 = await page.locator("[data-grnode]").count();
    ok(n2 >= localNodes, "向上 2 层 → 节点数 " + localNodes + " → " + n2);
    ok(await page.evaluate(() => grState.depth) === 2, "深度状态记为 2");
  }
  /* 全图 */
  const fb = page.locator('#grDepth [data-grdepth="full"]');
  ok(await fb.count() === 1, "深度栏有「全图」按钮");
  await fb.click(); await wait(400);
  const fullNodes = await page.locator("[data-grnode]").count();
  ok(fullNodes > 40, "点全图 → " + fullNodes + " 个节点（高数全图）");
  ok(await page.locator("#grSvg .gr-label").count() === 0, "全图不画文字，只留色块（减法）");
  ok(await page.locator("#grPanel .gr-card").count() === 0, "全图不渲染详情卡");

  /* 全图里点一个节点 → 回到局部并换选中 */
  await page.locator("[data-grnode]").first().click();
  await wait(300);
  ok(await page.evaluate(() => grState.mode) === "local", "全图里点节点 → 自动回到局部模式");
  ok(await page.evaluate(() => grState.selected) !== null, "点节点后有选中项");

  /* ---------- 返回路径：图 → 掌握度 → 首页 ---------- */
  console.log("\n--- [" + tag + "] 返回与视图跳转 ---");
  await page.locator("#grBack").click(); await wait(250);
  ok(await view() === "mastery", "图谱「返回」→ 掌握度");

  await page.locator('#grChips, #mstOverview [data-mode="domain"]').first().count();
  const domainTab = page.locator('[data-mode="domain"]');
  ok(await domainTab.count() === 1, "掌握度有「按知识域」切换");
  await domainTab.click(); await wait(250);
  const doms = await page.locator(".mst-dom").count();
  ok(doms > 0, "按知识域 → " + doms + " 个域卡片");
  await page.locator(".mst-dom-h").first().click(); await wait(250);
  ok(await page.locator(".mst-row--sub").count() > 0, "展开域 → 列出组内考点");
  await page.locator('[data-mode="atom"]').click(); await wait(200);
  ok(await page.locator(".mst-dom").count() === 0, "切回「按考点」→ 域卡片消失");

  await page.locator("#mstBack").click(); await wait(250);
  ok(await view() === "home", "掌握度「返回」→ 首页");

  /* ---------- 逐界面切换：每个都要能渲染且不报错 ---------- */
  console.log("\n--- [" + tag + "] 各界面切换 ---");
  const views = ["wrong", "weekly", "upload", "photo", "solution", "mastery", "graph", "home"];
  for (const v of views) {
    await page.evaluate((n) => showView(n), v);
    await wait(180);
    const st = await page.evaluate((n) => ({
      view: currentView,
      active: !!document.querySelector("#" + n + "View.active"),
      count: document.querySelectorAll(".view.active").length
    }), v);
    ok(st.view === v && st.active && st.count === 1,
       "showView(" + v + ") → 容器唯一激活", st);
  }

  /* ---------- 开练按钮真的能进练习 ---------- */
  console.log("\n--- [" + tag + "] 关键动作 ---");
  await page.evaluate(() => { grState.selected = "chain_rule"; grState.mode = "local"; showView("graph"); });
  await wait(250);
  const go = page.locator("[data-grgo]");
  if (await go.count()) {
    await go.click(); await wait(400);
    ok(await view() === "practice", "点「开练这个考点」→ 进入练习页");
    const q = await page.evaluate(() => ({
      label: (typeof smartLabel !== "undefined") ? smartLabel : "",
      queue: (typeof smartQueue !== "undefined" && smartQueue) ? smartQueue.length : 0
    }));
    ok(q.queue > 0, "练习队列有 " + q.queue + " 道题（" + q.label + "）");
  } else {
    ok(false, "找不到开练按钮");
  }

  /* ---------- 物理层：adb input tap ---------- */
  if (adbPath) {
    console.log("\n--- [" + tag + "] 物理触摸层 ---");
    const { execFileSync } = require("child_process");
    try {
      await page.evaluate(() => { showView("home"); document.getElementById("homeMastery").scrollIntoView({ block: "center" }); });
      await wait(450);
      const info = await page.evaluate(() => {
        const r = document.getElementById("homeMastery").getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, dpr: devicePixelRatio };
      });
      /* CDP 坐标是 CSS px；adb 用屏幕物理 px，WebView 顶部还有状态栏偏移 */
      const X = Math.round(info.x * info.dpr), Y = Math.round(info.y * info.dpr + 136);
      const before = await view();
      execFileSync(adbPath, ["shell", "input", "tap", String(X), String(Y)]);
      await wait(850);
      const after = await view();
      ok(before === "home" && after === "mastery",
         "adb input tap(" + X + "," + Y + ") → " + before + " → " + after + "（真实触摸跳转）");
    } catch (e) {
      ok(false, "adb 物理点击失败: " + e.message);
    }
  }

  /* ---------- JS 错误 ---------- */
  console.log("\n--- [" + tag + "] 运行时错误 ---");
  ok(errors.length === 0, "全程无 JS 错误", errors.slice(0, 6));

  return { errors, pass, fail };
}

async function main() {
  const mode = process.argv[2] || "file";
  let browser, ctx, page;

  if (mode === "device") {
    /* Android WebView 的 CDP 不支持 Browser domain 的 context 管理，
       Playwright.connectOverCDP 会挂在 Browser.setDownloadBehavior 上。
       改用轻量 CDP 适配器：连 page websocket，点击走 Input.dispatchTouchEvent。 */
    console.log("连接模拟器 WebView: " + CDP + "（CDP 直连 · DOM 事件链）");
    page = await connectDevicePage(CDP);
  } else {
    /* 本用例跑的是「本机出包后的单文件产物 + 本机 Edge」；
       CI（ubuntu、只拉取作品目录）没有 Edge 也没有出包产物，直接跳过而不是判失败。 */
    if (!fs.existsSync(EDGE) || !fs.existsSync(ARTIFACT)) {
      console.log("跳过 UI 全流程回归：当前环境缺少桌面 Edge 或单文件产物（本用例面向本机 Windows 出包后自查）");
      if (!fs.existsSync(EDGE)) console.log("  - 缺少 Edge: " + EDGE);
      if (!fs.existsSync(ARTIFACT)) console.log("  - 缺少产物: " + ARTIFACT);
      process.exitCode = 0;
      return;
    }
    browser = await chromium.launch({
      executablePath: EDGE, headless: true,
      args: ["--disable-gpu", "--no-sandbox", "--allow-file-access-from-files"]
    });
    ctx = await browser.newContext({ viewport: { width: 430, height: 900 }, deviceScaleFactor: 2 });
    page = await ctx.newPage();
    /* #graph 深链接会跳过首次引导，保证点击路径不被弹窗挡住 */
    await page.goto(FILE_URL + "#graph", { waitUntil: "domcontentloaded", timeout: 60000 });
  }

  console.log("目标: " + (mode === "device" ? "模拟器 APK WebView" : "单文件版（桌面 Edge 手机视口）"));
  const adbPath = (mode === "device")
    ? path.resolve(ROOT, "../_android_build/sdk/platform-tools/adb.exe") : null;
  await runChecks(page, mode === "device" ? "真机 WebView" : "单文件版", { adbPath });

  console.log("\n" + (fail ? "✗ 有 " + fail + " 项失败：" + failures.join("；") : "✓ 全部通过（" + pass + " 项）"));
  if (mode !== "device" && browser) await browser.close();
  process.exitCode = fail ? 1 : 0;
}

main().then(() => { setTimeout(() => process.exit(process.exitCode || 0), 200); }).catch(e => { console.error("回归脚本自身异常:", e.stack || e.message); process.exit(1); });
