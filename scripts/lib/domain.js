/* 作品 · 领域模型（manim Mobject 思想的落地）
 *
 * 把散落的「知识点 / 题型」字符串，建模成可组合、可实例化、带依赖的结构化对象：
 *   - Atom  ：知识点对象（包装 knowledge.js 的 ATOM_KB，并合并 prereq.js 的先修边）
 *   - Type  ：题型对象（Mobject）—— 每类题型是一个可 instantiate 出具体题的模板，
 *             自带 subject / atom / difficulty / tags / 依赖；工厂直接为 ④ 变式生成播种
 *
 * 这是纯数据/逻辑层，零 DOM 依赖，单文件构建会自动内联。
 * 不破坏现有渲染：现有代码仍用 item.atom 等字段，本文件只在 window.DOMAIN 上新增能力。
 */
(function () {
  "use strict";

  var TYPES = {};   /* 题型注册表：id -> Type 对象 */
  var ATOMS = {};   /* 知识点表：id -> Atom 实例 */

  /* ---------------- 知识点对象 ---------------- */
  function Atom(o) {
    this.id = o.id;
    this.name = o.name;
    this.subject = o.subject || "";
    this.chapter = o.chapter || "";
    this.kpId = o.kpId || "";
    this.fine = !!o.fine;
    this.prereqs = [];    /* 要会这些才能会本知识点（先修） */
    this.dependsOn = [];  /* 本知识点是这些的后继 */
    this.mastery = null;
  }

  function loadAtoms() {
    ATOMS = {};
    if (typeof ATOM_KB !== "undefined" && ATOM_KB) {
      Object.keys(ATOM_KB).forEach(function (k) { ATOMS[k] = new Atom(ATOM_KB[k]); });
    }
    /* 先修边：PREREQ.edges 里 source 是前置、target 是后继 */
    if (typeof PREREQ !== "undefined" && PREREQ && PREREQ.edges) {
      PREREQ.edges.forEach(function (e) {
        if (ATOMS[e.target]) ATOMS[e.target].prereqs.push(e.source);
        if (ATOMS[e.source]) ATOMS[e.source].dependsOn.push(e.target);
      });
    }
    return ATOMS;
  }

  /* ---------------- 题型对象（Mobject） ---------------- */
  function defineType(spec) {
    if (!spec || !spec.id || typeof spec.make !== "function") return null;
    spec.depends = spec.depends || (spec.atom ? [spec.atom] : []);
    TYPES[spec.id] = spec;
    return spec;
  }
  function getType(id) { return TYPES[id] || null; }
  function typeIds() { return Object.keys(TYPES); }
  function typesBySubject(subj) {
    return Object.keys(TYPES)
      .filter(function (k) { return !subj || TYPES[k].subject === subj; })
      .map(function (k) { return TYPES[k]; });
  }
  /* 工厂：从题型对象实例化一道具体题 */
  function instantiate(typeId, params) {
    var t = TYPES[typeId];
    if (!t) return null;
    var q = t.make(params || {});
    if (!q) return null;
    q.typeId = typeId;
    q.subject = q.subject || t.subject;
    if (t.atom && !q.atom) q.atom = t.atom;
    if (t.difficulty != null && q.difficulty == null) q.difficulty = t.difficulty;
    return q;
  }

  /* ---------------- 表达式格式化（生成题用，避免 +- 丑陋） ---------------- */
  function fmtTerm(coef, body) {
    if (coef === 0) return "";
    var mag = Math.abs(coef);
    var num = (mag === 1 && body) ? "" : String(mag);
    return (coef > 0 ? "+" : "-") + num + (body || "");
  }
  function joinTerms(arr) {
    var out = "", first = true;
    arr.forEach(function (t) {
      if (t.c === 0) return;
      var s = fmtTerm(t.c, t.body);
      if (first) { out = (t.c < 0 ? "-" : "") + s.slice(1); first = false; }
      else out += s;
    });
    return out || "0";
  }
  function rndInt(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

  /* 把正确答案 + 干扰项拼成单选题选项（洗牌，返回 index） */
  function makeChoices(correct, wrongs) {
    var opts = [correct].concat((wrongs || []).slice(0, 3));
    for (var i = opts.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), tmp = opts[i];
      opts[i] = opts[j]; opts[j] = tmp;
    }
    return { options: opts, answer: opts.indexOf(correct) };
  }

  /* ---------------- 内置题型：导数家族（为 ④ 变式生成直接播种） ---------------- */
  /* ① 多项式求导：参数 deg 决定次数，系数随机 → 天然支持母题+参数变换 */
  defineType({
    id: "deriv_poly", name: "多项式求导", subject: "高等数学", atom: "deriv_basic",
    difficulty: 1, tags: ["求导", "基础", "可参数化"],
    make: function (p) {
      var deg = p.deg || rndInt(2, 3);
      var coefs = [];
      for (var n = 0; n <= deg; n++) coefs.push(rndInt(-5, 5));
      if (coefs[deg] === 0) coefs[deg] = 2;
      var body = coefs.map(function (c, n) { return { c: c, body: n === 0 ? "" : (n === 1 ? "x" : "x^{" + n + "}") }; });
      var deriv = coefs.map(function (c, n) { return n === 0 ? { c: 0, body: "" } : { c: c * n, body: (n - 1) === 1 ? "x" : "x^{" + (n - 1) + "}" }; });
      var stem = "求函数 $f(x)=" + joinTerms(body) + "$ 的导数 $f'(x)$。";
      var correct = joinTerms(deriv);
      var wrongs = [
        joinTerms(coefs.map(function (c, n) { return { c: n === deg ? c * (deg + 1) : c, body: n === 0 ? "" : (n === 1 ? "x" : "x^{" + n + "}") }; })),
        joinTerms(coefs.map(function (c) { return { c: 0, body: "" }; })),
        joinTerms(coefs.slice(1).map(function (c, i) { return { c: c * (i + 1), body: i === 0 ? "" : (i === 1 ? "x" : "x^{" + i + "}") }; }))
      ];
      var ch = makeChoices(correct, wrongs);
      return {
        stem: stem, type: "single", options: ch.options, answer: ch.answer,
        explanation: "逐项求导：$f'(x)=" + correct + "$。常数导数为 0，$(x^n)'=n x^{n-1}$。"
      };
    }
  });

  /* ② 复合函数链式求导：$y=\\sin(ax+b)$ / $e^{ax+b}$ */
  defineType({
    id: "deriv_chain", name: "复合函数链式求导", subject: "高等数学", atom: "chain_rule",
    difficulty: 3, tags: ["求导", "链式法则", "可参数化"],
    make: function (p) {
      var a = p.a != null ? p.a : rndInt(2, 4);
      var b = p.b != null ? p.b : rndInt(-3, 3);
      var useExp = p.exp || (Math.random() < 0.5);
      var inner = (a === 1 ? "x" : (a + "x")) + (b >= 0 ? ("+" + b) : b);
      var stem, correct, wrongs;
      if (useExp) {
        stem = "求 $y=e^{" + inner + "}$ 的导数。";
        correct = a + "e^{" + inner + "}";
        wrongs = ["e^{" + inner + "}", (-a) + "e^{" + inner + "}", a + "e^{" + inner + "}\\cdot " + a];
      } else {
        stem = "求 $y=\\sin(" + inner + ")$ 的导数。";
        correct = a + "\\cos(" + inner + ")";
        wrongs = ["\\cos(" + inner + ")", (-a) + "\\cos(" + inner + ")", a + "\\sin(" + inner + ")"];
      }
      var ch = makeChoices(correct, wrongs);
      return {
        stem: stem, type: "single", options: ch.options, answer: ch.answer,
        explanation: "链式法则：外层导数乘内层导数（内层 $" + inner + "$ 的导数为 " + a + "）。"
      };
    }
  });

  /* ③ 隐函数求导：$x^2+y^2=r^2 \\Rightarrow y'=-x/y$（答案与 r 无关，变式维度有限，作代表） */
  defineType({
    id: "deriv_implicit", name: "隐函数求导", subject: "高等数学", atom: "implicit",
    difficulty: 2, tags: ["求导", "隐函数"],
    make: function (p) {
      var r = p.r || rndInt(2, 5);
      var stem = "设 $x^2+y^2=" + (r * r) + "$，求 $\\dfrac{dy}{dx}$。";
      var correct = "-\\dfrac{x}{y}";
      var wrongs = ["\\dfrac{x}{y}", "-\\dfrac{y}{x}", "\\dfrac{y}{x}"];
      var ch = makeChoices(correct, wrongs);
      return {
        stem: stem, type: "single", options: ch.options, answer: ch.answer,
        explanation: "两边对 $x$ 求导：$2x+2y\\cdot y'=0$，得 $y'=-\\dfrac{x}{y}$。"
      };
    }
  });

  /* ATOM_KB 可能被后续脚本（如 solution_fix.js）在运行时追加 newAtoms。
     为保证领域模型反映「完整的」知识点表，atoms() 在数量变化时自动重新同步。
     loadAtoms() 每次都从 ATOM_KB 全量重建（ATOMS={}），因此重复调用是幂等的、不会重复累加先修边。 */
  function syncIfGrown() {
    if (typeof ATOM_KB !== "undefined" && ATOM_KB) {
      if (Object.keys(ATOMS).length !== Object.keys(ATOM_KB).length) loadAtoms();
    }
  }

  /* ④ 母题 + 参数变换：再补 3 类，证明「母题模板 + 参数空间」模式可泛化（不只在导数上） */

  /* ④-1 多项式不定积分：先随机定「答案多项式」P，再取导得「被积函数」f=P'，
     保证积分答案与干扰项都是整数，且正确答案可独立复算（测试据此校验）。 */
  defineType({
    id: "integral_poly", name: "多项式不定积分", subject: "高等数学", atom: "integral_basic",
    difficulty: 2, tags: ["积分", "基础", "可参数化"],
    make: function (p) {
      var D = p.deg || rndInt(1, 3);
      var a = [];
      for (var k = 0; k <= D; k++) a.push(rndInt(-3, 3));
      if (a[D] === 0) a[D] = 2;
      var integCoefs = [];                       /* f(x)=P'(x)：x^n 系数为 (n+1)·a_{n+1} */
      for (var n = 0; n < D; n++) integCoefs[n] = (n + 1) * a[n + 1];
      var ansCoefs = a.map(function (v, k) { return { c: v, body: k === 0 ? "" : (k === 1 ? "x" : "x^{" + k + "}") }; });
      var stem = "求不定积分 $\\int (" +
        joinTerms(integCoefs.map(function (c, i) { return { c: c, body: i === 0 ? "" : (i === 1 ? "x" : "x^{" + i + "}") }; })) +
        ")\\,dx$。";
      var correct = joinTerms(ansCoefs) + "+C";
      var noC = joinTerms(ansCoefs);
      var wrongCoefs = ansCoefs.map(function (t, i) { return { c: i === D ? t.c * 2 : t.c, body: t.body }; });
      var doubled = joinTerms(wrongCoefs) + "+C";
      var derivLike = joinTerms(integCoefs.map(function (c, i) { return { c: c, body: i === 0 ? "" : (i === 1 ? "x" : "x^{" + i + "}") }; })) + "+C";
      var ch = makeChoices(correct, [noC, doubled, derivLike]);
      return {
        stem: stem, type: "single", options: ch.options, answer: ch.answer,
        explanation: "逐项积分：$\\int x^n dx=\\tfrac{1}{n+1}x^{n+1}+C$，并记得加积分常数 $C$。"
      };
    }
  });

  /* ④-2 二阶行列式：ad-bc，干扰项覆盖常见算错（加错/顺序错/展开错）。 */
  defineType({
    id: "det_2x2", name: "二阶行列式", subject: "高等数学", atom: "determinant",
    difficulty: 1, tags: ["行列式", "基础", "可参数化"],
    make: function (p) {
      var a = p.a != null ? p.a : rndInt(1, 5), b = p.b != null ? p.b : rndInt(1, 5),
          c = p.c != null ? p.c : rndInt(1, 5), d = p.d != null ? p.d : rndInt(1, 5);
      var correct = a * d - b * c;
      var ch = makeChoices(String(correct),
        [String(a * d + b * c), String(b * c - a * d), String((a + b) * (c + d))]);
      var stem = "计算二阶行列式 $\\begin{vmatrix}" + a + "&" + b + "\\\\" + c + "&" + d + "\\end{vmatrix}$。";
      return {
        stem: stem, type: "single", options: ch.options, answer: ch.answer,
        explanation: "$\\begin{vmatrix}a&b\\\\c&d\\end{vmatrix}=ad-bc=" + a + "\\cdot" + d + "-" + b + "\\cdot" + c + "=" + correct + "$。"
      };
    }
  });

  /* ④-3 向量点积：证明跨知识块（向量）也能用同一母题模板生成变式。 */
  defineType({
    id: "vec_dot", name: "向量点积", subject: "高等数学", atom: "vector",
    difficulty: 1, tags: ["向量", "基础", "可参数化"],
    make: function (p) {
      var u = [p.ux != null ? p.ux : rndInt(-3, 3), p.uy != null ? p.uy : rndInt(-3, 3), p.uz != null ? p.uz : rndInt(-3, 3)];
      var v = [p.vx != null ? p.vx : rndInt(-3, 3), p.vy != null ? p.vy : rndInt(-3, 3), p.vz != null ? p.vz : rndInt(-3, 3)];
      var correct = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
      var ch = makeChoices(String(correct), [
        String(u[0] * v[0] + u[1] * v[1] - u[2] * v[2]),
        String(Math.abs(u[0] * v[0]) + Math.abs(u[1] * v[1]) + Math.abs(u[2] * v[2])),
        String(correct + 1)
      ]);
      var vecStr = function (w) { return "(" + w[0] + "," + w[1] + "," + w[2] + ")"; };
      var stem = "已知 $\\vec a=" + vecStr(u) + ",\\ \\vec b=" + vecStr(v) + "$，求 $\\vec a\\cdot\\vec b$。";
      return {
        stem: stem, type: "single", options: ch.options, answer: ch.answer,
        explanation: "点积 $=a_xb_x+a_yb_y+a_zb_z=" + correct + "$。"
      };
    }
  });

  /* ---------------- 暴露 API ---------------- */
  loadAtoms();
  window.DOMAIN = {
    Atom: Atom,
    loadAtoms: loadAtoms,
    atoms: function () { syncIfGrown(); return ATOMS; },
    atom: function (id) { syncIfGrown(); return ATOMS[id] || null; },
    defineType: defineType,
    getType: getType,
    typeIds: typeIds,
    typesBySubject: typesBySubject,
    instantiate: instantiate,
    _TYPES: TYPES
  };
})();
