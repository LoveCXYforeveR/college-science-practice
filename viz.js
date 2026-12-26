/* 作品 · 动态数学可视化引擎（manim 理念的 Web 轻量实现）
 *
 * 设计原则：
 *  - 纯 SVG + 原生 JS，零依赖、零后端（不引入 Python/FFmpeg/Canvas 重渲染管线）。
 *  - 颜色全部走作品 CSS 变量（--act / --data / --bad / --t1 / --line …）与 currentColor，
 *    深浅主题自动适配，无需 JS 监听。
 *  - 每个场景是一个「可播放 / 可拖动 / 可改参数」的小组件，声明式地由 spec 描述。
 *
 * 嵌入方式（在解析/详解文本里写）：
 *   [[viz:fn-transform|a=1,c=0]]
 *   [[viz:geom-transform|type=rotate,amount=90]]
 *   [[viz:derivative|base=sin]]
 * mathHtml / solMath 会把它替换成 <div class="sdviz" data-viz data-params>，
 * 再由 VIZ.mountAll(root) 挂载。
 */
(function () {
  "use strict";

  var SVGNS = "http://www.w3.org/2000/svg";
  var W = 320, H = 200, P = 26; // 画布尺寸与边距

  /* 系统「减少动态效果」：连续扫动的相位动画改为「点一下走一帧」，
     拖动进度条与改参数（用户自己发起的操作）保留即时反馈。 */
  function reducedMotion() {
    try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }
    catch (e) { return false; }
  }

  function svgEl(tag, attrs) {
    var e = document.createElementNS(SVGNS, tag);
    if (attrs) for (var k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    return e;
  }
  function div(cls, txt) {
    var e = document.createElement("div");
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function escAttr(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  }
  /* 把文本切成「普通段 + [[viz:...]] 段」，普通段交给 textFn（KaTeX 或裸文本）渲染。
     供 index.html 的 mathHtml / solMath 与演示页共用，避免逻辑分叉。 */
  function renderRich(raw, textFn) {
    var re = /\[\[viz:([^\]|]+)(?:\|([^\]]*))?\]\]/g, out = "", last = 0, m;
    re.lastIndex = 0;
    while ((m = re.exec(raw))) {
      if (m.index > last) out += textFn(raw.slice(last, m.index));
      out += '<div class="sdviz" data-viz="' + escAttr(m[1]) + '" data-params="' + escAttr(m[2] || "") + '"></div>';
      last = m.index + m[0].length;
    }
    if (last < raw.length) out += textFn(raw.slice(last));
    return out;
  }
  function escAttr(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  }

  /* ---------- 通用绘图上下文 ---------- */
  function makeCtx(domain) {
    var xr = domain.x, yr = domain.y;
    var sx = (W - 2 * P) / (xr[1] - xr[0]);
    var sy = (H - 2 * P) / (yr[1] - yr[0]);
    var X = function (x) { return P + (x - xr[0]) * sx; };
    var Y = function (y) { return (H - P) - (y - yr[0]) * sy; };
    return { xr: xr, yr: yr, X: X, Y: Y };
  }
  function drawAxes(g) {
    var x0 = g.Y(0), y0 = g.X(0);
    // x 轴
    g.root.appendChild(svgEl("line", { x1: g.X(g.xr[0]), y1: x0, x2: g.X(g.xr[1]), y2: x0,
      stroke: "var(--line)", "stroke-width": 1 }));
    // y 轴
    g.root.appendChild(svgEl("line", { x1: y0, y1: g.Y(g.yr[0]), x2: y0, y2: g.Y(g.yr[1]),
      stroke: "var(--line)", "stroke-width": 1 }));
    // 轴箭头
    g.root.appendChild(svgEl("path", { d: "M" + g.X(g.xr[1]) + " " + x0 + " l -6 -3 l 0 6 z",
      fill: "var(--line)" }));
    g.root.appendChild(svgEl("path", { d: "M" + y0 + " " + g.Y(g.yr[1]) + " l -3 6 l 6 0 z",
      fill: "var(--line)" }));
  }
  function curve(g, fn, style) {
    var d = "", n = 160, i, x, y;
    for (i = 0; i <= n; i++) {
      x = g.xr[0] + (g.xr[1] - g.xr[0]) * i / n;
      y = fn(x);
      d += (i === 0 ? "M" : "L") + g.X(x).toFixed(1) + " " + g.Y(y).toFixed(1) + " ";
    }
    g.root.appendChild(svgEl("path", Object.assign({ d: d }, style)));
  }
  function grid(g, stepX, stepY) {
    var x, y;
    for (x = Math.ceil(g.xr[0] / stepX) * stepX; x < g.xr[1]; x += stepX) {
      if (Math.abs(x) < 1e-6) continue;
      g.root.appendChild(svgEl("line", { x1: g.X(x), y1: g.Y(g.yr[0]), x2: g.X(x), y2: g.Y(g.yr[1]),
        stroke: "var(--line2)", "stroke-width": 1 }));
    }
    for (y = Math.ceil(g.yr[0] / stepY) * stepY; y < g.yr[1]; y += stepY) {
      if (Math.abs(y) < 1e-6) continue;
      g.root.appendChild(svgEl("line", { x1: g.X(g.xr[0]), y1: g.Y(y), x2: g.X(g.xr[1]), y2: g.Y(y),
        stroke: "var(--line2)", "stroke-width": 1 }));
    }
  }

  /* ---------- 通用组件：播放 / 拖动 / 参数 ---------- */
  function makeWidget(el, spec) {
    var params = Object.assign({}, spec.defaults || {});
    if (el.dataset.params) {
      var given = parseParams(el.dataset.params);   /* 单一来源：逗号 / 分号都认 */
      for (var gk in given) if (given.hasOwnProperty(gk)) params[gk] = given[gk];
    }
    /* 别名归一：x2 / x^2 都当作场景选项 x²，避免拼写差异导致静默回退到 sin */
    if (params.base === "x2" || params.base === "x^2") params.base = "x²";
    var t = 0, playing = false, raf = null, last = null;
    var dur = spec.duration || 6000;

    var cap = div("vz-cap", spec.caption || "");
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, preserveAspectRatio: "xMidYMid meet" });
    svg.style.color = "var(--t2)";
    var plot = svgEl("g", {});
    svg.appendChild(plot);

    var ctx = makeCtx(spec.domain);
    ctx.root = plot;

    var g = Object.assign({}, ctx, {
      svg: svg,
      add: function (tag, attrs) { var e = svgEl(tag, attrs); plot.appendChild(e); return e; },
      clear: function () { while (plot.firstChild) plot.removeChild(plot.firstChild); drawAxes(ctx); if (spec.grid) grid(ctx, spec.grid[0], spec.grid[1]); },
      line: function (x1, y1, x2, y2, st) { return g.add("line", Object.assign({ x1: g.X(x1), y1: g.Y(y1), x2: g.X(x2), y2: g.Y(y2) }, st)); },
      circle: function (x, y, r, st) { return g.add("circle", Object.assign({ cx: g.X(x), cy: g.Y(y), r: r }, st)); },
      poly: function (pts, st) { var d = pts.map(function (p) { return g.X(p[0]) + " " + g.Y(p[1]); }).join(" "); return g.add("polygon", Object.assign({ points: d }, st)); },
      path: function (dstr, st) { return g.add("path", Object.assign({ d: dstr }, st)); },
      text: function (x, y, txt, st) { var e = g.add("text", Object.assign({ x: g.X(x), y: g.Y(y), "font-size": 11 }, st || {})); e.textContent = txt; return e; }
    });

    // 控件条（播放键用原生 <button>：Tab 可达、Enter/空格与读屏点击都能触发，名称由 syncPlayUi 维护）
    var bar = div("vz-bar");
    var playBtn = document.createElement("button");
    playBtn.type = "button";
    playBtn.className = "vz-play";
    playBtn.textContent = "▶";
    var scrub = document.createElement("input");
    scrub.type = "range"; scrub.min = "0"; scrub.max = "1000"; scrub.value = "0";
    scrub.className = "vz-scrub";
    scrub.setAttribute("aria-label", "动画进度");
    var read = div("vz-val", "");
    bar.appendChild(playBtn); bar.appendChild(scrub); bar.appendChild(read);

    var paramsBox = div("vz-params");
    (spec.controls || []).forEach(function (c) {
      var lab = div("", "");
      var name = document.createElement("label");
      name.textContent = c.label + "：";
      var input;
      if (c.type === "select") {
        input = document.createElement("select");
        c.options.forEach(function (o) {
          var op = document.createElement("option"); op.value = o; op.textContent = o;
          if (String(params[c.key]) === String(o)) op.selected = true;
          input.appendChild(op);
        });
      } else {
        input = document.createElement("input");
        input.type = "range"; input.min = c.min; input.max = c.max; input.step = c.step || "0.1";
        input.value = params[c.key];
      }
      input.addEventListener("input", function () {
        params[c.key] = (c.type === "select") ? input.value : Number(input.value);
        render();
      });
      name.appendChild(input);
      paramsBox.appendChild(name);
    });

    function setRead(s) { read.textContent = s == null ? "" : s; }

    function render() {
      try { spec.draw(g, t, params, setRead); }
      catch (e) { if (window.console) console.error("[viz] draw error", e); }
      scrub.setAttribute("aria-valuetext", Math.round(t * 100) + "%");
    }
    function syncPlayUi() {
      var rm = reducedMotion();
      var label = playing ? "暂停动画" : (rm ? "下一帧（已开启减少动态效果）" : "播放动画");
      playBtn.textContent = playing ? "⏸" : "▶";
      playBtn.setAttribute("aria-label", label);
      playBtn.title = label;
    }
    function tick(ts) {
      if (!playing) return;
      if (last == null) last = ts;
      var dt = ts - last; last = ts;
      t = (t + dt / dur) % 1;
      scrub.value = String(Math.round(t * 1000));
      render();
      raf = requestAnimationFrame(tick);
    }
    function play() {
      if (playing) { playing = false; if (raf) cancelAnimationFrame(raf); raf = null; last = null; syncPlayUi(); return; }
      /* 减少动态：不连续扫动，每按一次前进 1/8 圈，画面一帧一帧跳到位 */
      if (reducedMotion()) {
        t = (Math.floor(t * 8 + 1e-6) + 1) / 8;
        if (t >= 1) t = 0;
        scrub.value = String(Math.round(t * 1000));
        render();
        syncPlayUi();
        return;
      }
      playing = true; last = null; syncPlayUi(); raf = requestAnimationFrame(tick);
    }
    playBtn.addEventListener("click", play);
    scrub.addEventListener("input", function () {
      if (playing) play();
      t = Number(scrub.value) / 1000; render();
    });

    el.innerHTML = "";
    el.appendChild(cap);
    el.appendChild(svg);
    el.appendChild(bar);
    if (spec.controls && spec.controls.length) el.appendChild(paramsBox);
    g.clear();
    render();
    syncPlayUi();

    return {
      el: el,
      destroy: function () { if (raf) cancelAnimationFrame(raf); playing = false; },
      _spec: spec, _params: params, _render: render
    };
  }

  /* ================= 场景定义 ================= */

  /* ① 函数变换：y = a·f(x−b) + c，动画扫动相位 b，a/c 可手动调 */
  var fnTransform = {
    caption: "函数变换：y = a·f(x − b) + c（播放看相位平移，拖动调节振幅/上下移）",
    domain: { x: [-3.6, 3.6], y: [-2.6, 2.6] },
    grid: [1, 1],
    duration: 7000,
    defaults: { base: "sin", a: 1, c: 0 },
    controls: [
      { type: "select", key: "base", label: "母函数", options: ["sin", "x²"] },
      { type: "range", key: "a", label: "振幅 a", min: 0.2, max: 2, step: 0.1 },
      { type: "range", key: "c", label: "上下移 c", min: -1.5, max: 1.5, step: 0.1 }
    ],
    draw: function (g, t, p, setRead) {
      var b = -Math.PI + 2 * Math.PI * t; // 动画：相位从 -π 扫到 π
      function f(x) { return p.base === "x²" ? (x * x) / 3 : Math.sin(x); }
      function F(x) { return p.a * f(x - b) + p.c; }
      curve(g, f, { fill: "none", stroke: "var(--t3)", "stroke-width": 1.5, "stroke-dasharray": "4 3" });
      curve(g, F, { fill: "none", stroke: "var(--act)", "stroke-width": 2.4 });
      // 当前相位处的点
      g.circle(b, F(b), 3.2, { fill: "var(--act)" });
      setRead("b = " + b.toFixed(2) + "  ·  a = " + Number(p.a).toFixed(1) + "  ·  c = " + Number(p.c).toFixed(1));
    }
  };

  /* ② 几何变换：平移 / 旋转 / 轴对称 / 缩放，动画插值 */
  var geomTransform = {
    caption: "几何变换：原始(灰) → 变换后(蓝)，播放看变换过程，拖动调幅度",
    domain: { x: [-3, 3], y: [-2.4, 2.4] },
    grid: [1, 1],
    duration: 5000,
    defaults: { type: "rotate", amount: 90 },
    controls: [
      { type: "select", key: "type", label: "变换", options: ["rotate", "translate", "reflect", "scale"] },
      { type: "range", key: "amount", label: "幅度", min: -180, max: 180, step: 5 }
    ],
    draw: function (g, t, p, setRead) {
      var tri = [[-1, -0.8], [1, -0.8], [0, 1.2]];
      function apply(pt, k) {
        var x = pt[0], y = pt[1];
        var deg = Number(p.amount);            // 用户输入的角度/幅度（度）
        var rad = deg * Math.PI / 180;         // 仅旋转用弧度
        if (p.type === "rotate") {
          var c = Math.cos(rad * k), s = Math.sin(rad * k);
          return [x * c - y * s, x * s + y * c];
        }
        if (p.type === "translate") return [x + (deg / 90) * 1.2 * k, y + (deg / 90) * 0.8 * k];
        if (p.type === "reflect") {
          var f = k; // 轴对称 y 轴：x → -x 在 k=1 完成
          return [-x * f + x * (1 - f), y];
        }
        if (p.type === "scale") {
          var s2 = 1 + (deg / 180) * k;       // amount±180 → 缩放 0..2
          return [x * s2, y * s2];
        }
        return [x, y];
      }
      var src = tri.map(function (q) { return q; });
      var dst = tri.map(function (q) { return apply(q, 1); });
      var now = tri.map(function (q) { return apply(q, t); });
      g.poly(src, { fill: "rgba(127,127,140,.12)", stroke: "var(--t3)", "stroke-width": 1.5 });
      g.poly(now, { fill: "rgba(10,124,255,.16)", stroke: "var(--act)", "stroke-width": 2.2 });
      g.poly(dst, { fill: "none", stroke: "var(--act)", "stroke-width": 1, "stroke-dasharray": "3 3", opacity: 0.5 });
      setRead(p.type + "  " + Number(p.amount) + "°  ·  进度 " + Math.round(t * 100) + "%");
    }
  };

  /* ③ 导数与切线 / 面积：移动点处切线斜率 = 导数，曲线下面积 = 积分 */
  var derivative = {
    caption: "导数与面积：移动点的切线斜率即导数，曲线下面积即积分",
    domain: { x: [-3.2, 3.2], y: [-1.4, 3.2] },
    grid: [1, 1],
    duration: 8000,
    defaults: { base: "sin" },
    controls: [
      { type: "select", key: "base", label: "函数", options: ["sin", "x²"] }
    ],
    draw: function (g, t, p, setRead) {
      var x0 = g.xr[0] + (g.xr[1] - g.xr[0]) * t;
      function f(x) { return p.base === "x²" ? (x * x) / 4 : Math.sin(x); }
      function df(x) { return p.base === "x²" ? x / 2 : Math.cos(x); }
      // 面积（数值积分，梯形）
      var area = 0, n = 80, i, xa, xb, ya, yb;
      for (i = 0; i < n; i++) {
        xa = g.xr[0] + (x0 - g.xr[0]) * i / n; xb = g.xr[0] + (x0 - g.xr[0]) * (i + 1) / n;
        ya = Math.max(0, f(xa)); yb = Math.max(0, f(xb));
        area += (ya + yb) * (xb - xa) / 2;
      }
      // 面积填充
      var d = "M" + g.X(g.xr[0]) + " " + g.Y(0);
      for (i = 0; i <= 60; i++) {
        var xx = g.xr[0] + (x0 - g.xr[0]) * i / 60;
        d += "L" + g.X(xx) + " " + g.Y(Math.max(0, f(xx)));
      }
      d += "L" + g.X(x0) + " " + g.Y(0) + "Z";
      g.path(d, { fill: "rgba(0,179,164,.16)", stroke: "none" });
      // 曲线
      curve(g, f, { fill: "none", stroke: "var(--act)", "stroke-width": 2.4 });
      // 切线
      var slope = df(x0), y0 = f(x0);
      var x1 = x0 - 1.2, x2 = x0 + 1.2;
      g.line(x1, y0 + slope * (x1 - x0), x2, y0 + slope * (x2 - x0),
        { stroke: "var(--bad)", "stroke-width": 2 });
      g.circle(x0, y0, 3.4, { fill: "var(--bad)" });
      setRead("x = " + x0.toFixed(2) + "  ·  f'(x) = " + slope.toFixed(2) + "  ·  面积 ≈ " + area.toFixed(2));
    }
  };

  var SCENES = {
    "fn-transform": fnTransform,
    "geom-transform": geomTransform,
    "derivative": derivative
  };

  /* ---------- 挂载 ----------
   * 一个页面里可能同时存在多个「挂载根」（解答视图、概念动画视图…）。
   * 语义约定：
   *   - mountAll(root) 只重建 root 内的实例，绝不碰别的 root 里仍连着 DOM 的实例；
   *   - 重复 mountAll(root) 先把 root 内的旧实例从注册表移除再重建，杜绝「死实例堆积」；
   *   - destroyAll() 无参 = 全部销毁（全局 teardown）；带 root = 只销毁 root 内的 + 回收已脱离 DOM 的孤儿。
   */
  var instances = [];
  function dispose(inst) {
    try { inst.destroy(); } catch (e) {}
    if (inst.el) delete inst.el._vizInst;
  }
  function mount(el) {
    if (!el || !el.dataset || !el.dataset.viz) return null;
    if (el._vizInst) {                       /* 同一节点重复挂：先回收旧实例并从注册表摘掉 */
      var old = el._vizInst;
      dispose(old);
      var k = instances.indexOf(old);
      if (k >= 0) instances.splice(k, 1);
    }
    var spec = SCENES[el.dataset.viz];
    if (!spec) { el.textContent = "（未找到可视化：" + el.dataset.viz + "）"; return null; }
    var inst = makeWidget(el, spec);
    el._vizInst = inst;
    instances.push(inst);
    return inst;
  }
  function destroyAll(root) {
    var keep = [];
    instances.forEach(function (inst) {
      var el = inst.el;
      var stale = !el || !el.isConnected;                       /* 已从 DOM 移除 → 回收 */
      var inScope = root ? (el && root.contains(el)) : true;   /* 无 root 则全量 */
      if (stale || inScope) dispose(inst);
      else keep.push(inst);                                    /* 别的 root 里仍活着的实例 → 保留 */
    });
    instances = keep;
  }
  function mountAll(root) {
    root = root || document;
    destroyAll(root);
    var nodes = root.querySelectorAll ? root.querySelectorAll("[data-viz]") : [];
    Array.prototype.forEach.call(nodes, mount);
  }

  /* 参数串解析（单一来源）：既认文档示例里的逗号分隔 a=1,c=0 / type=rotate,amount=90，
   * 也兼容分号 a=1;c=0；只取第一段 "=" 之后的值（值里可含等号）。 */
  function parseParams(str) {
    var o = {};
    String(str || "").split(/[;,]/).forEach(function (kv) {
      if (!kv) return;
      var eq = kv.indexOf("=");
      if (eq < 0) return;
      var k = kv.slice(0, eq).trim(), v = kv.slice(eq + 1).trim();
      if (k) o[k] = v;
    });
    return o;
  }

  window.VIZ = { scenes: SCENES, mount: mount, mountAll: mountAll, destroyAll: destroyAll, parseParams: parseParams, renderRich: renderRich, escAttr: escAttr };
})();
