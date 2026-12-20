/* 外观自定义 uiPrefs（P2，大纲 3.5 ⑦）回归：
 *   1) 默认值 + <html data-ui-*> 属性 + CSS 变量
 *   2) setUiPref / resetUiPrefs 即时生效并落盘（snapshot）
 *   3) 冷启动 applyState 恢复；脏值被白名单过滤回默认
 *   4) 设置面板 5 组选项渲染
 *   5) 红线：外观项不改变任何学习算法（三态/掌握度/召回头部的纯函数结果一致）
 * 跑法：node tests/test-uiprefs.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const ROOT = path.resolve(__dirname, "..");
let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
["papers_core.js", "papers_extra.js", "bank.js", "knowledge.js", "practice.js"].forEach(f => {
  html = html.replace('<script src="' + f + '"></script>', "<script>" + fs.readFileSync(path.join(ROOT, f), "utf8") + "</script>");
});
let pass = 0, fail = 0;
function ok(c, label, extra) { if (c) { pass++; console.log("  ✓ " + label); } else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); } }
const wait = ms => new Promise(r => setTimeout(r, ms));
async function boot(stateText) {
  const dom = new JSDOM(html, {
    runScripts: "dangerously", url: "http://localhost:8080/", pretendToBeVisual: true,
    beforeParse(w) {
      w.scrollTo = function () {};
      w.requestAnimationFrame = cb => { cb(0); return 0; };
      if (!w.matchMedia) w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
      w.indexedDB = { open: () => ({}) };
      if (stateText) w.localStorage.setItem("sd_math_practice", stateText);
    }
  });
  await wait(2700);
  return dom;
}
(async function () {
  console.log("=== 1. 默认外观 ===");
  const d1 = await boot(null);
  const w1 = d1.window;
  const docEl = () => w1.document.documentElement;
  ok(w1.eval("typeof UI_PREF_DEFS === 'object' && Object.keys(UI_PREF_DEFS).length === 5"), "5 项外观：字号/行距/密度/字体/风格");
  ok(w1.eval("JSON.stringify(uiPrefsNormalize(null))") === JSON.stringify({ fs: "m", lh: "m", density: "cozy", font: "system", style: "paper" }), "默认 = 标准/标准/舒展/系统/纸墨");
  ok(docEl().getAttribute("data-ui-fs") === "m" && docEl().getAttribute("data-ui-style") === "paper", "启动即写入 <html data-ui-*>", docEl().getAttribute("data-ui-fs"));
  ok(w1.eval("getComputedStyle(document.documentElement).getPropertyValue('--ui-k').trim()") === "1", "--ui-k 默认 1");
  const algoBefore = w1.eval("JSON.stringify([deriveMode({ok:true,coach:{h:0}}), deriveCoachMastery([{m:'independent',at:1},{m:'independent',at:1+86400000}]).level, typeof coachRecallOne])");
  ok(algoBefore.indexOf("independent") >= 0 && algoBefore.indexOf("known") >= 0, "基准：三态/掌握度纯函数正常", algoBefore);

  console.log("\n=== 2. 改外观：即时生效 + 落盘 ===");
  w1.eval("setUiPref('fs','xl'); setUiPref('lh','l'); setUiPref('density','compact'); setUiPref('font','kai'); setUiPref('style','plain');");
  ok(docEl().getAttribute("data-ui-fs") === "xl" && docEl().getAttribute("data-ui-lh") === "l", "字号/行距属性已变");
  ok(docEl().getAttribute("data-ui-density") === "compact" && docEl().getAttribute("data-ui-font") === "kai" && docEl().getAttribute("data-ui-style") === "plain", "密度/字体/风格属性已变");
  const k = Number(w1.eval("getComputedStyle(document.documentElement).getPropertyValue('--ui-k')"));
  ok(k > 1.2 && k < 1.25, "--ui-k 随字号放大（" + k + "）");
  const snap = JSON.parse(w1.eval("JSON.stringify(snapshot())"));
  ok(snap.uiPrefs && snap.uiPrefs.fs === "xl" && snap.uiPrefs.style === "plain" && snap.uiPrefs.font === "kai", "snapshot 带 uiPrefs", snap.uiPrefs);
  const ls = JSON.parse(w1.localStorage.getItem("sd_math_practice"));
  ok(ls && ls.uiPrefs && ls.uiPrefs.density === "compact", "saveState 已落盘 uiPrefs");

  console.log("\n=== 3. 设置面板渲染 ===");
  w1.eval("renderUiSettings()");
  const box = w1.document.getElementById("pmUiList");
  ok(box && box.querySelectorAll("[data-uipref]").length === 4 + 3 + 2 + 2 + 2, "5 组共 13 个选项按钮", box && box.querySelectorAll("[data-uipref]").length);
  ok(box && box.querySelector('.tn-opt.on[data-uipref="fs"][data-uival="xl"]'), "当前选中项高亮（字号=大）");
  w1.eval("resetUiPrefs()");
  ok(docEl().getAttribute("data-ui-fs") === "m" && docEl().getAttribute("data-ui-style") === "paper" && w1.eval("uiPrefs.font") === "system", "resetUiPrefs 恢复默认");

  console.log("\n=== 4. 红线：外观不改算法 ===");
  const algoAfter = w1.eval("JSON.stringify([deriveMode({ok:true,coach:{h:0}}), deriveCoachMastery([{m:'independent',at:1},{m:'independent',at:1+86400000}]).level, typeof coachRecallOne])");
  ok(algoAfter === algoBefore, "改外观前后：三态/掌握度/召回头纯函数结果字节一致", { algoBefore, algoAfter });
  w1.eval("setUiPref('fs','s')");
  ok(docEl().getAttribute("data-ui-fs") === "s" && Number(w1.eval("getComputedStyle(document.documentElement).getPropertyValue('--ui-k')")) < 1, "字号可调小（--ui-k<1）");
  d1.window.close();

  console.log("\n=== 5. 冷启动恢复 + 脏值过滤 ===");
  const dirty = {
    app: "sd-math-quiz", version: 4, nickname: "Alex", dailyGoal: 10,
    answers: {}, answerLog: [], logBaseline: { reviewSchedule: {}, masteredAt: {}, dailyAcc: {} },
    uiPrefs: { fs: "huge", lh: "l", density: "compact", font: "comic-sans", style: "plain" },
    currentPaper: "A", currentSubject: "高等数学", updatedAt: 1799000000000
  };
  const d2 = await boot(JSON.stringify(dirty));
  const w2 = d2.window;
  const el2 = w2.document.documentElement;
  ok(el2.getAttribute("data-ui-fs") === "m", "非法字号 huge → 回退默认 m");
  ok(el2.getAttribute("data-ui-lh") === "l" && el2.getAttribute("data-ui-density") === "compact" && el2.getAttribute("data-ui-style") === "plain", "合法项照常恢复");
  ok(el2.getAttribute("data-ui-font") === "system", "非法字体 comic-sans → 回退 system");
  ok(w2.eval("JSON.stringify(uiPrefs)") === JSON.stringify({ fs: "m", lh: "l", density: "compact", font: "system", style: "plain" }), "内存 uiPrefs 已是过滤后的值");
  ok(w2.eval("typeof deriveCoachMastery === 'function' && deriveCoachMastery([]).level === 'unknown'"), "外围算法不受影响");
  d2.window.close();

  console.log("\n" + (fail ? "✗ 有 " + fail + " 项失败（通过 " + pass + "）" : "✓ 全部通过（通过 " + pass + " 项）"));
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });
