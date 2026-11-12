/* 集成试验：加载 viz-demo.html（讲解环节真实路径：KaTeX + VIZ.renderRich + VIZ.mountAll）
   确认公式与可视化共存、组件真实挂载、无报错。
   用法：node tests/test-viz-integration.js
*/
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.resolve(__dirname, "..");
const dom = JSDOM.fromFile(path.join(ROOT, "viz-demo.html"), {
  runScripts: "dangerously",
  resources: "usable",
  pretendToBeVisual: true
});

let pass = 0, fail = 0;
function ok(n, c) { if (c) { pass++; console.log("  \u2713 " + n); } else { fail++; console.log("  \u2717 " + n); } }

dom.then((d) => {
  const win = d.window;
  const errors = [];
  win.console.error = (...a) => errors.push(a.map(String).join(" "));

  // 等脚本执行完（katex + viz + 内联渲染）
  return new Promise((resolve) => {
    if (win.document.readyState === "complete") resolve();
    else win.addEventListener("load", () => setTimeout(resolve, 200));
  }).then(() => {
    const doc = win.document;
    const sd = doc.querySelectorAll(".sdviz");
    ok("页面含 3 个 sdviz 容器", sd.length === 3);
    let allMounted = true;
    sd.forEach((el) => {
      const svg = el.querySelector("svg");
      const play = el.querySelector(".vz-play");
      if (!svg || svg.querySelectorAll("*").length < 3 || !play) allMounted = false;
    });
    ok("3 个可视化均成功挂载（svg + 播放按钮）", allMounted);
    // 公式与 viz 共存：解析文本里应有 KaTeX 渲染的 .mth，且 sdviz 独立存在
    const mth = doc.querySelectorAll(".mth").length;
    ok("讲解文本里的公式被 KaTeX 渲染（.mth 存在）", mth > 0);
    ok("可视化组件未破坏公式渲染（mth 与 sdviz 同时存在）", mth > 0 && sd.length === 3);
    ok("全程无 JS 运行时报错", errors.length === 0);
    if (errors.length) console.log("  报错：" + errors.join(" | "));
    console.log("\n集成结果：" + pass + " 通过 / " + fail + " 失败");
    process.exitCode = fail ? 1 : 0;
  });
}).catch((e) => {
  console.log("加载失败：" + e.message);
  process.exitCode = 1;
});
