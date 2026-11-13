/* 作品 · 解题步骤声明式编排器试验（manim 借鉴路线图 ③ 分步状态模型）
 *
 * 验收线（用户纪律：每项需试验到 90% 才进下一项）：
 *   1. 含 steps 的真实解答题卡片挂载出播放器（.ssp-bar）
 *   2. 初始只显示第 1 步，进度「步骤 1 / n」
 *   3. 下一步推进到第 2 步、上一步回退，进度文案随动
 *   4. 点「展开全部」后所有步骤可见，再点收起恢复
 *   5. 含 state 的步骤其 data-state 渲染进「状态：…」徽标（含 KaTeX .mth）
 *   6. 不破坏现有渲染：「问这一步」按钮仍在；无 JS 运行时报错
 *
 * 用法：node tests/test-steps.js
 */
const path = require("path");
const { JSDOM } = require("jsdom");
const ROOT = path.resolve(__dirname, "..");

const dom = JSDOM.fromFile(path.join(ROOT, "index.html"), {
  runScripts: "dangerously", resources: "usable", pretendToBeVisual: true
});

let pass = 0, fail = 0;
function ok(n, c) { if (c) { pass++; console.log("  \u2713 " + n); } else { fail++; console.log("  \u2717 " + n); } }

dom.then((d) => {
  const win = d.window;
  const errors = [];
  win.console.error = (...a) => errors.push(a.map(String).join(" "));
  return new Promise((res) => {
    if (win.document.readyState === "complete") res();
    else win.addEventListener("load", () => setTimeout(res, 300));
  }).then(() => {
    const doc = win.document;

    ok("STEPS 编排器已随页面加载", typeof win.STEPS === "object" && typeof win.STEPS.mount === "function");

    // 打开 s_gs_03（已加 state）与 s_gs_04，渲染解答列表
    win.solOpen = win.solOpen || {};
    win.solOpen["s_gs_03"] = true;
    win.solOpen["s_gs_04"] = true;
    if (typeof win.solPage !== "undefined") win.solPage = 99; // 确保两题都在当前页
    win.renderSolutionView();

    const card3 = doc.querySelector('.sol-card[data-id="s_gs_03"]');
    const card4 = doc.querySelector('.sol-card[data-id="s_gs_04"]');
    ok("s_gs_03 卡片已渲染（含 steps）", !!card3);
    ok("s_gs_04 卡片已渲染（含 steps）", !!card4);
    if (!card3) { console.log("\n步骤编排试验：" + pass + " 通过 / " + fail + " 失败"); process.exitCode = 1; return; }

    const bar3 = card3.querySelector(".ssp-bar");
    ok("s_gs_03 挂载出播放条 .ssp-bar", !!bar3);
    ok("播放条含 上一步/下一步/展开全部/进度/状态",
      bar3 && bar3.querySelector(".ssp-prev") && bar3.querySelector(".ssp-next") &&
      bar3.querySelector(".ssp-all") && bar3.querySelector(".ssp-prog") && bar3.querySelector(".ssp-state"));
    ok("s_gs_04 也挂载出播放条", !!card4.querySelector(".ssp-bar"));

    const steps3 = card3.querySelectorAll(".sol-step");
    ok("s_gs_03 共 4 步", steps3.length === 4);

    // 初始：只显示第 1 步
    ok("初始进度文案为「步骤 1 / 4」", /\u6b65\u9aa4\s*1\s*\/\s*4/.test(bar3.querySelector(".ssp-prog").textContent));
    ok("初始仅第 1 步可见，其余隐藏", steps3[0].style.display !== "none" &&
      steps3[1].style.display === "none" && steps3[2].style.display === "none" && steps3[3].style.display === "none");
    ok("初始「问这一步」按钮仍在第 1 步", !!steps3[0].querySelector(".ss-ask[data-sol='ask-step']"));

    // 下一步 → 第 2 步
    bar3.querySelector(".ssp-next").click();
    ok("点下一步后进度为「步骤 2 / 4」", /\u6b65\u9aa4\s*2\s*\/\s*4/.test(bar3.querySelector(".ssp-prog").textContent));
    ok("第 2 步可见、第 3 步仍隐藏（累计揭示）", steps3[1].style.display !== "none" && steps3[2].style.display === "none");
    // 第 2 步的 state 徽标（含 KaTeX）
    const stEl = bar3.querySelector(".ssp-state");
    ok("第 2 步「状态：…」徽标出现", stEl.textContent.indexOf("\u72b6\u6001\uff1a") >= 0);
    ok("状态徽标内含 KaTeX 公式（.mth）", !!stEl.querySelector(".mth"));

    // 上一步 → 回到第 1 步（状态徽标切换为第 1 步的 state，含 KaTeX）
    bar3.querySelector(".ssp-prev").click();
    ok("点下一步再上一步回到「步骤 1 / 4」", /\u6b65\u9aa4\s*1\s*\/\s*4/.test(bar3.querySelector(".ssp-prog").textContent));
    ok("回到第 1 步后状态徽标显示第 1 步的 state（含 KaTeX）",
      bar3.querySelector(".ssp-state").textContent.indexOf("\u72b6\u6001\uff1a") >= 0 &&
      !!bar3.querySelector(".ssp-state").querySelector(".mth"));

    // 展开全部
    bar3.querySelector(".ssp-all").click();
    ok("展开全部后 4 步全部可见", Array.prototype.every.call(steps3, (el) => el.style.display !== "none"));
    ok("展开按钮变为「收起」", bar3.querySelector(".ssp-all").textContent.indexOf("\u6536\u8d77") >= 0);
    // 收起恢复
    bar3.querySelector(".ssp-all").click();
    ok("再次点击收起，仅第 1 步可见", steps3[0].style.display !== "none" && steps3[1].style.display === "none");

    // s_gs_04 的 state（第 1 步含公式）→ 推进后状态徽标含 KaTeX
    const bar4 = card4.querySelector(".ssp-bar");
    card4.querySelector(".ssp-next").click();
    const st4 = bar4.querySelector(".ssp-state");
    ok("s_gs_04 第 2 步状态徽标含 KaTeX（与 [[viz]] 同题并存）", !!st4.querySelector(".mth"));

    ok("全程无 JS 运行时报错", errors.length === 0);
    if (errors.length) console.log("  报错：" + errors.join(" | "));

    console.log("\n步骤编排试验：" + pass + " 通过 / " + fail + " 失败");
    process.exitCode = fail ? 1 : 0;
  });
}).catch((e) => { console.log("加载失败：" + e.message); process.exitCode = 1; });
