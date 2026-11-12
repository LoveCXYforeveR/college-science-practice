/* 动态可视化引擎试验（jsdom，无浏览器）：
   验证 item #1 的 90% 验收线：引擎自包含、3 类场景可挂载、控件齐全、
   播放/拖动/改参数能改变状态、无 JS 报错、深浅主题不崩。
   用法：node tests/test-viz.js
*/
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.resolve(__dirname, "..");
const vizSrc = fs.readFileSync(path.join(ROOT, "viz.js"), "utf8");

const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", {
  runScripts: "dangerously",
  pretendToBeVisual: true
});
const win = dom.window;

/* 手动可控的 RAF：不自动跑，由测试按帧推进，便于断言动画状态 */
let rafQ = [];
win.requestAnimationFrame = (cb) => { rafQ.push(cb); return rafQ.length; };
win.cancelAnimationFrame = () => {};
function tickOnce(ts) {
  const q = rafQ; rafQ = [];
  q.forEach((cb) => { try { cb(ts); } catch (e) { console.log("  RAF error:", e.message); } });
}

/* 捕获运行时报错（draw / mount 抛错会被记为失败） */
const errors = [];
win.console.error = (...a) => { errors.push(a.map(String).join(" ")); };
win.console.warn = () => {};

/* 注入 viz.js */
const sc = win.document.createElement("script");
sc.textContent = vizSrc;
win.document.body.appendChild(sc);

const VIZ = win.VIZ;
let pass = 0, fail = 0;
function ok(name, cond) {
  if (cond) { pass++; console.log("  \u2713 " + name); }
  else { fail++; console.log("  \u2717 " + name); }
}

console.log("== viz.js 引擎试验 ==");

ok("VIZ 全局已定义", !!VIZ);
ok("3 个场景注册", VIZ && Object.keys(VIZ.scenes).length === 3);

/* ---- 1) 标记解析（renderRich） ---- */
const rich = VIZ.renderRich("先看 [[viz:fn-transform|a=1,c=0]] 再看 $x^2$ 结尾", (s) => s);
ok("renderRich 产出 sdviz 容器", /<div class="sdviz" data-viz="fn-transform" data-params="a=1,c=0">/.test(rich));
ok("renderRich 保留前后文本", rich.indexOf("先看") === 0 && rich.indexOf("$x^2$") > 0);
ok("parseParams 解析", JSON.stringify(VIZ.parseParams("a=1;b=2")) === JSON.stringify({ a: "1", b: "2" }));

/* ---- 2) 挂载 3 个场景 ---- */
const body = win.document.body;
["fn-transform", "geom-transform", "derivative"].forEach((name) => {
  const d = win.document.createElement("div");
  d.className = "sdviz";
  d.dataset.viz = name;
  if (name === "fn-transform") d.dataset.params = "a=1,c=0";
  if (name === "geom-transform") d.dataset.params = "type=rotate,amount=90";
  if (name === "derivative") d.dataset.params = "base=sin";
  body.appendChild(d);
});
VIZ.mountAll(body);

["fn-transform", "geom-transform", "derivative"].forEach((name) => {
  const el = body.querySelector('[data-viz="' + name + '"]');
  const svg = el.querySelector("svg");
  const play = el.querySelector(".vz-play");
  const scrub = el.querySelector(".vz-scrub");
  const val = el.querySelector(".vz-val");
  ok(name + "：svg 已渲染且有内容", svg && svg.querySelectorAll("*").length > 3);
  ok(name + "：有播放按钮", !!play);
  ok(name + "：有进度拖动条", !!scrub);
  ok(name + "：有读数区", !!val);
  ok(name + "：读数有内容", val && val.textContent.length > 0);
});

/* ---- 3) 交互：播放 / 拖动 / 改参数 改变状态 ---- */
const fn = body.querySelector('[data-viz="fn-transform"]');
const fnVal = fn.querySelector(".vz-val");
const readBefore = fnVal.textContent;
fn.querySelector(".vz-play").dispatchEvent(new win.Event("click")); // 开始播放
ok("fn：play 后进入 playing（按钮变 ⏸）", fn.querySelector(".vz-play").textContent === "\u23F8");
tickOnce(0); tickOnce(16); // 推进两帧
const readAfter = fnVal.textContent;
ok("fn：播放后读数随时间变化", readBefore !== readAfter && /b =/.test(readAfter));

/* 拖动进度条 */
const scrub = fn.querySelector(".vz-scrub");
scrub.value = "500";
scrub.dispatchEvent(new win.Event("input"));
ok("fn：拖动进度条改变 b 值", /b =/.test(fnVal.textContent));

/* 改参数 a（振幅） */
const aInput = Array.prototype.find.call(fn.querySelectorAll(".vz-params input"), (i) => i.min !== undefined && Number(i.min) === 0.2);
ok("fn：找到振幅滑块", !!aInput);
if (aInput) {
  aInput.value = "1.8";
  aInput.dispatchEvent(new win.Event("input"));
  ok("fn：改振幅后读数反映 a=1.8", /a = 1\.8/.test(fnVal.textContent));
}

/* ---- 4) 几何变换：改类型 + 播放插值 ---- */
const gm = body.querySelector('[data-viz="geom-transform"]');
const gmVal = gm.querySelector(".vz-val");
const sel = gm.querySelector(".vz-params select");
sel.value = "scale";
sel.dispatchEvent(new win.Event("input"));
ok("geom：切换为 scale 后读数反映", /scale/.test(gmVal.textContent));
gm.querySelector(".vz-play").dispatchEvent(new win.Event("click"));
const gBefore = gmVal.textContent;
/* 推进约 800ms（足够跨过 1% 进度，避免四舍五入误判） */
let ts = 0;
for (let i = 0; i < 40; i++) { ts += 20; tickOnce(ts); }
const gAfter = gmVal.textContent;
ok("geom：播放后进度推进（>0%）", gBefore !== gAfter && /进度 [1-9]/.test(gAfter));

/* ---- 5) 导数：播放改变 x 与斜率 ---- */
const dv = body.querySelector('[data-viz="derivative"]');
const dvVal = dv.querySelector(".vz-val");
const dvBefore = dvVal.textContent;
dv.querySelector(".vz-play").dispatchEvent(new win.Event("click"));
tickOnce(0); tickOnce(30);
ok("derivative：播放后 x/斜率/面积更新", /f'\(x\)/.test(dvVal.textContent) && dvBefore !== dvVal.textContent);

/* ---- 6) 主题切换不崩 ---- */
win.document.documentElement.setAttribute("data-theme", "dark");
VIZ.mountAll(body); // 重新挂载（应 destroy 旧的再建）
ok("主题切换后重新挂载无残留/无报错", errors.length === 0);

/* ---- 7) 幂等：重复 mount 同一节点不叠加 ---- */
const fn2 = body.querySelector('[data-viz="fn-transform"]');
const svgCountBefore = fn2.querySelectorAll("svg").length;
VIZ.mount(fn2);
const svgCountAfter = fn2.querySelectorAll("svg").length;
ok("重复挂载同一节点不叠加 svg", svgCountBefore === 1 && svgCountAfter === 1);

/* ---- 8) 未知场景优雅降级 ---- */
const bad = win.document.createElement("div");
bad.className = "sdviz"; bad.dataset.viz = "nope";
body.appendChild(bad);
VIZ.mount(bad);
ok("未知场景不抛错且给出提示", /未找到可视化/.test(bad.textContent));

console.log("\n报错捕获：" + (errors.length ? errors.join(" | ") : "无"));
ok("全程无 JS 运行时报错", errors.length === 0);

console.log("\n结果：" + pass + " 通过 / " + fail + " 失败");
process.exitCode = fail ? 1 : 0;
