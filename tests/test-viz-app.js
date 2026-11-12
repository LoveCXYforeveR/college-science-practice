/* 作品内真实渲染路径试验：加载 index.html，调用其全局 solMath，
   验证「公式 + [[viz]] 共存 → 组件挂载」在真实 App 代码里成立。
   用法：node tests/test-viz-app.js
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
    ok("App 的 solMath 是全局函数（可被调用）", typeof win.solMath === "function");
    ok("VIZ 已随页面加载", typeof win.VIZ === "object" && !!win.VIZ.mountAll);

    // 模拟一条真实讲解：含 LaTeX 公式 + viz 标记（与刚写入 solutions.js 的句式一致）
    const txt = "圆上一点处切线斜率与半径垂直，$-\\tfrac{x}{y}$ 正是这个结论。 [[viz:derivative|base=sin]]";
    const html = win.solMath(txt);
    ok("solMath 输出含 KaTeX 公式（.mth）", /class="mth"/.test(html));
    ok("solMath 输出含 sdviz 容器（data-viz=derivative）", /data-viz="derivative"/.test(html));
    ok("公式与可视化不互相破坏（两者都在同一段 HTML）", /class="mth"/.test(html) && /data-viz="derivative"/.test(html));

    // 把这段 HTML 放进一个容器并挂载，确认真实挂载出 svg + 控件
    const box = doc.createElement("div");
    doc.body.appendChild(box);
    box.innerHTML = html;
    win.VIZ.mountAll(box);
    const sd = box.querySelector('[data-viz="derivative"]');
    ok("derivative 组件真实挂载（svg + 播放按钮）", sd && sd.querySelector("svg") && sd.querySelector(".vz-play"));

    // 第二个场景：几何变换
    const html2 = win.solMath("绕 $x$ 轴旋转用圆盘法：$V=\\pi\\int y^2dx$。 [[viz:geom-transform|type=rotate,amount=90]]");
    const box2 = doc.createElement("div"); doc.body.appendChild(box2); box2.innerHTML = html2; win.VIZ.mountAll(box2);
    const sd2 = box2.querySelector('[data-viz="geom-transform"]');
    ok("geom-transform 组件真实挂载", sd2 && sd2.querySelector("svg") && sd2.querySelector(".vz-play"));

    ok("全程无 JS 运行时报错", errors.length === 0);
    if (errors.length) console.log("  报错：" + errors.join(" | "));
    console.log("\nApp 路径试验：" + pass + " 通过 / " + fail + " 失败");
    process.exitCode = fail ? 1 : 0;
  });
}).catch((e) => { console.log("加载失败：" + e.message); process.exitCode = 1; });
