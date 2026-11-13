/* 作品 · 示例/动画驱动的学习入口试验（manim 借鉴路线图 ⑤）
 *
 * 验收线（用户纪律：每项需试验到 90% 才进下一项）：
 *   1. 首页有「概念动画」入口卡，点它进入 #conceptView（真实 showView 路径）
 *   2. 视图渲染出 6 张概念卡：标题 + 讲解 + 可播放动画 + 「去练习/看讲解」链接
 *   3. 每张动画都真正挂载（svg + 播放按钮 + 读数），不是静态占位
 *   4. 动画参数确实生效（逗号分隔的 type=rotate,amount=90 / base=x² 等）—— 回归 ① 的解析 bug
 *   5. 多挂载根共存：在别的根里 mountAll 不会杀掉概念视图的实例 —— 回归 destroyAll 越界 bug
 *   6. 「去练习/看讲解」按钮能切视图；返回按钮回首页
 *   7. 不破坏现有渲染：无 JS 运行时报错；重复进入视图不叠加/不留死实例
 *
 * 用法：node tests/test-concepts.js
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
  win.scrollTo = function () {};              // jsdom 未实现 scrollTo，屏蔽噪声
  return new Promise((res) => {
    if (win.document.readyState === "complete") res();
    else win.addEventListener("load", () => setTimeout(res, 300));
  }).then(() => {
    const doc = win.document;

    /* ---- 1) 数据/入口 ---- */
    ok("CONCEPTS 已随页面加载且 list 有 6 个概念",
      typeof win.CONCEPTS === "object" && Array.isArray(win.CONCEPTS.list) && win.CONCEPTS.list.length === 6);
    ok("CONCEPTS.render 是函数", typeof win.CONCEPTS.render === "function");
    ok("每个概念含 id/title/scene/params/caption/kp",
      win.CONCEPTS.list.every((c) => c.id && c.title && c.scene && c.params && c.caption && c.kp));
    /* ⑤ 与 ② 打通：6 个 kp 必须是 ATOM_KB 里的真实考点（单一来源，禁止写死/漂移） */
    ok("6 个概念的 kp 全部命中 ATOM_KB 真实考点",
      win.CONCEPTS.list.every((c) => win.CONCEPTS.atomMeta(c.kp).exists === true));
    ok("章节信息来自 ATOM_KB（如 旋转体 → 定积分的几何应用）",
      win.CONCEPTS.atomMeta("app_volume").chapter === "定积分的几何应用");

    const homeCard = doc.getElementById("homeConcept");
    ok("首页存在「概念动画」入口卡 #homeConcept", !!homeCard);
    ok("入口卡标题/说明文案正确",
      homeCard && /概念动画/.test(homeCard.textContent) && /先看动画/.test(homeCard.textContent));

    /* ---- 2) 点击入口 → showView('concept') 真实路径 ---- */
    homeCard.click();
    const cv = doc.getElementById("conceptView");
    ok("点入口卡后 #conceptView 变为 active", cv.classList.contains("active"));
    ok("currentView === 'concept'", win.currentView === "concept");

    const body = doc.getElementById("conceptBody");
    const cards = body.querySelectorAll(".concept-card");
    ok("渲染出 6 张概念卡", cards.length === 6);
    ok("每张卡都有标题 .cc-head 与讲解 .cc-cap",
      Array.prototype.every.call(cards, (c) => c.querySelector(".cc-head b") && c.querySelector(".cc-cap")));
    ok("每张卡都有两个跳转按钮（练这个考点/看讲解）",
      Array.prototype.every.call(cards, (c) => c.querySelectorAll(".cc-go").length === 2));
    ok("每张卡都有学科·章节徽标（挂到知识体系，非孤立画廊）",
      Array.prototype.every.call(cards, (c) => { const b = c.querySelector(".cc-badge"); return b && b.textContent.indexOf("·") >= 0; }));
    ok("每张卡显示对应考点名（.cc-kp）",
      Array.prototype.every.call(cards, (c) => /对应考点：/.test(c.querySelector(".cc-kp").textContent)));
    ok("「练这个考点」按钮带真实 data-kp",
      Array.prototype.every.call(cards, (c) => { const b = c.querySelector('.cc-go[data-go="practice"]'); return b && win.CONCEPTS.atomMeta(b.getAttribute("data-kp")).exists; }));

    /* ---- 3) 动画真实挂载 ---- */
    ok("6 张卡各挂出一个 .sdviz 动画容器", body.querySelectorAll(".sdviz").length === 6);
    ok("每个 .sdviz 都渲染出 svg 画布",
      Array.prototype.every.call(body.querySelectorAll(".sdviz"), (v) => v.querySelector("svg")));
    ok("每个 .sdviz 都有播放按钮与读数",
      Array.prototype.every.call(body.querySelectorAll(".sdviz"),
        (v) => v.querySelector(".vz-play") && v.querySelector(".vz-val")));
    ok("每个挂载节点都带 _vizInst（确实实例化，非降级文本）",
      Array.prototype.every.call(body.querySelectorAll(".sdviz"), (v) => !!v._vizInst));
    ok("未被降级成『未找到可视化』", !/未找到可视化/.test(body.textContent));

    /* ---- 4) 参数确实生效（回归：逗号分隔解析 + x² 别名 + geom 数学） ---- */
    const pr = win.VIZ.parseParams;
    ok("parseParams 认逗号分隔 type=rotate,amount=90",
      pr("type=rotate,amount=90").type === "rotate" && pr("type=rotate,amount=90").amount === "90");
    ok("parseParams 认分号分隔 a=1;c=0（向后兼容）",
      pr("a=1;c=0").a === "1" && pr("a=1;c=0").c === "0");
    ok("parseParams 值里可含等号不丢", pr("expr=a=b").expr === "a=b");

    // 按标题找到对应卡片，检查下拉/滑杆的初值来自 params
    function cardByTitle(t) {
      return Array.prototype.find.call(cards, (c) => c.querySelector(".cc-head b").textContent.indexOf(t) >= 0);
    }
    const cRotate = cardByTitle("旋转体");
    const cReflect = cardByTitle("对称与翻转");
    const cScale = cardByTitle("缩放");
    const cArea = cardByTitle("积分 = 曲线下面积");
    ok("旋转体卡：变换=rotate、幅度=90（逗号参数生效）", (function () {
      const sel = cRotate.querySelector(".vz-params select");
      const rng = cRotate.querySelector('.vz-params input[type=range]');
      return sel && sel.value === "rotate" && rng && Number(rng.value) === 90;
    })());
    ok("对称卡：变换=reflect（与 rotate 不同，证明参数被区分）", (function () {
      const sel = cReflect.querySelector(".vz-params select");
      return sel && sel.value === "reflect";
    })());
    ok("缩放卡：变换=scale、幅度=60", (function () {
      const sel = cScale.querySelector(".vz-params select");
      const rng = cScale.querySelector('.vz-params input[type=range]');
      return sel && sel.value === "scale" && rng && Number(rng.value) === 60;
    })());
    ok("积分卡：函数=x²（x² 选项被正确选中，非回退 sin）", (function () {
      const sel = cArea.querySelector(".vz-params select");
      return sel && sel.value === "x²";
    })());
    // 读数在初始渲染就反映各自 type（修复前全是默认 rotate）
    ok("读数反映各自变换类型（rotate / reflect / scale 三者不同）",
      /rotate/.test(cRotate.querySelector(".vz-val").textContent) &&
      /reflect/.test(cReflect.querySelector(".vz-val").textContent) &&
      /scale/.test(cScale.querySelector(".vz-val").textContent));

    /* ---- 5) 多挂载根共存（回归 destroyAll 越界销毁） ---- */
    const firstSdviz = body.querySelector(".sdviz");
    const instBefore = firstSdviz._vizInst;
    const other = doc.createElement("div");
    other.innerHTML = '<div class="sdviz" data-viz="derivative" data-params="base=sin"></div>';
    doc.body.appendChild(other);
    win.VIZ.mountAll(other);                  // 在「别的根」里挂载
    ok("别的根也成功挂载 svg", !!other.querySelector("svg"));
    ok("挂载别的根后，概念视图实例仍在（_vizInst 未被越界清掉）", firstSdviz._vizInst === instBefore);
    ok("概念视图动画仍可播放（按钮文字切为暂停）", (function () {
      const btn = firstSdviz.querySelector(".vz-play");
      btn.dispatchEvent(new win.Event("click"));
      return /⏸/.test(btn.textContent);
    })());
    // 让 rAF 停一拍，避免 jsdom 里挂起
    try { win.VIZ.destroyAll(other); } catch (e) {}

    /* ---- 6) 跳转按钮切视图 + 真实考点深链 + 返回 + 离开时停动画 ---- */
    /* 用 spy 包住 startMasteryPractice，验证「练这个考点」把正确的 atom id 传进去（动画→考点第一站） */
    const origStart = win.startMasteryPractice;
    let lastKpArg = null;
    win.startMasteryPractice = function (item) { lastKpArg = item; };
    cScale.querySelector('.cc-go[data-go="practice"]').click();
    ok("点『练这个考点』调用 startMasteryPractice 且传入缩放卡的 kp=space_transform",
      lastKpArg && lastKpArg.id === "space_transform" && typeof lastKpArg.name === "string" && lastKpArg.name.length > 0);
    ok("spy 未切视图时降级到练习首页（不把用户晾在画廊里）",
      doc.getElementById("practiceView").classList.contains("active"));
    win.startMasteryPractice = origStart;   // 还原真实函数
    /* 真实链路再走一遍：本环境该考点恰好无题，startMasteryPractice 早退 → 仍应落到练习视图 */
    win.showView("concept");   // 卡片已重渲染，下面重新取
    const cScale2 = Array.prototype.find.call(
      doc.getElementById("conceptBody").querySelectorAll(".concept-card"),
      (c) => c.querySelector(".cc-head b").textContent.indexOf("缩放") >= 0);
    cScale2.querySelector('.cc-go[data-go="practice"]').click();
    ok("真实 startMasteryPractice（空 pool 早退）后仍进入 #practiceView",
      doc.getElementById("practiceView").classList.contains("active"));
    ok("离开概念视图后其动画实例被回收（停 rAF，不空转）",
      !doc.querySelector("#conceptBody .sdviz")._vizInst);
    win.showView("concept");                  // 重新进入（重新渲染卡片）
    const freshRotate = Array.prototype.find.call(
      doc.getElementById("conceptBody").querySelectorAll(".concept-card"),
      (c) => c.querySelector(".cc-head b").textContent.indexOf("旋转体") >= 0);
    freshRotate.querySelector('.cc-go[data-go="solution"]').click();
    ok("重新进入后点『看讲解』切到 #solutionView", doc.getElementById("solutionView").classList.contains("active"));

    /* ---- 7) 重复进入不叠加、无死实例、无报错 ---- */
    win.showView("concept");
    const cards2 = doc.getElementById("conceptBody").querySelectorAll(".concept-card");
    ok("重复进入仍是 6 张卡、6 个 svg（不叠加）",
      cards2.length === 6 && doc.getElementById("conceptBody").querySelectorAll(".sdviz svg").length === 6);
    ok("重复进入后每个挂载节点仍是活实例",
      Array.prototype.every.call(doc.getElementById("conceptBody").querySelectorAll(".sdviz"), (v) => !!v._vizInst));

    ok("全程无 JS 运行时报错", errors.length === 0);
    if (errors.length) console.log("  报错：" + errors.join(" | "));

    console.log("\n概念动画入口试验：" + pass + " 通过 / " + fail + " 失败");
    process.exit(fail ? 1 : 0);
  });
}).catch((e) => { console.log("加载失败：" + e.stack || e.message); process.exit(1); });
