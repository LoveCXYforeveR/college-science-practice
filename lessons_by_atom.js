/* 过程性教学（P1-1）：示范例题 → 引导题（逐级提示）→ 检验题
 * 先做 10 个高频考点（高数 6 / 线代 4）。每个考点三件套：
 *   demo ：示范例题（完整步骤，讲透）
 *   guide：引导题（3 级提示逐级展开，不直接给答案；最后才看答案）
 *   check：检验题（选项判分，答对才算过）
 * 挂在「概念动画」视图底部 #lessonBody，入口不新增按钮。
 * 结构：LESSONS_BY_ATOM[i] = { atom, name, subject, demo:{q,steps,answer},
 *   guide:{q,hints,answer,why}, check:{q,options,answer,why} }
 * 所有 atom 必须在 ATOM_KB 中存在（测试会校验）。
 */
var LESSONS_BY_ATOM = [
  {
    atom: "equiv_inf", name: "等价无穷小替换", subject: "高等数学",
    demo: {
      q: "求 lim(x→0) sin 3x / tan 5x",
      steps: [
        "先判类型：x→0 时 sin 3x→0、tan 5x→0，是 0/0 型。",
        "乘除因子可以直接换等价无穷小：sin 3x ~ 3x，tan 5x ~ 5x。",
        "代入：lim (3x)/(5x) = 3/5。"
      ],
      answer: "3/5"
    },
    guide: {
      q: "求 lim(x→0) (1 − cos x) / x²",
      hints: [
        "先看是不是 0/0 型，再回忆 1 − cos x 的等价无穷小。",
        "1 − cos x ~ x²/2（x→0）；只有乘除因子才能直接换。",
        "把分子换成 x²/2：原式 = lim (x²/2)/x²，约掉 x²。"
      ],
      answer: "1/2",
      why: "1 − cos x ~ x²/2，所以极限 = 1/2。"
    },
    check: {
      q: "x→0 时，下列哪个等价无穷小是错的？",
      options: { A: "sin 2x ~ 2x", B: "1 − cos x ~ x²", C: "tan 3x ~ 3x", D: "ln(1+x) ~ x" },
      answer: "B",
      why: "1 − cos x ~ x²/2，不是 x²。"
    }
  },
  {
    atom: "lhopital", name: "洛必达法则与未定式", subject: "高等数学",
    demo: {
      q: "求 lim(x→0) (e^x − 1 − x) / x²",
      steps: [
        "0/0 型：可用洛必达，分子分母分别求导。",
        "一次求导：分子 e^x − 1，分母 2x，仍是 0/0。",
        "再求一次：分子 e^x，分母 2；代入 x=0 得 1/2。"
      ],
      answer: "1/2"
    },
    guide: {
      q: "求 lim(x→0) (1 − cos x) / x²",
      hints: [
        "0/0 型：可以洛必达，也可以想等价无穷小，哪条快走哪条。",
        "洛必达一次：分子求导得 sin x，分母求导得 2x。",
        "sin x / (2x) → 1/2。"
      ],
      answer: "1/2",
      why: "洛必达一次后 sin x/x → 1，得 1/2。"
    },
    check: {
      q: "下列哪种类型可以直接用洛必达法则？",
      options: { A: "0/0 或 ∞/∞ 型", B: "任何分式极限", C: "1^∞ 型", D: "0·∞ 型" },
      answer: "A",
      why: "只有 0/0、∞/∞ 可直接用；其余类型要先变形。"
    }
  },
  {
    atom: "chain_rule", name: "复合函数链式求导", subject: "高等数学",
    demo: {
      q: "求 y = sin(x²) 的导数",
      steps: [
        "拆层：外层 sin u，内层 u = x²。",
        "外层先导得 cos u，再乘内层导数 u′ = 2x。",
        "y′ = cos(x²)·2x = 2x·cos(x²)。"
      ],
      answer: "y′ = 2x·cos(x²)"
    },
    guide: {
      q: "求 y = ln(1 + x²) 的导数",
      hints: [
        "拆层：外层 ln u，内层 u = 1 + x²。",
        "ln u 的导数是 1/u。",
        "再乘内层导数 2x：y′ = 2x/(1 + x²)。"
      ],
      answer: "2x/(1 + x²)",
      why: "外层 1/u 乘内层 2x。"
    },
    check: {
      q: "y = e^(3x) 的导数是？",
      options: { A: "e^(3x)", B: "3e^(3x)", C: "e³", D: "3x·e^(3x)" },
      answer: "B",
      why: "外层 e^(3x) 不变，乘内层导数 3。"
    }
  },
  {
    atom: "int_sub", name: "第一类换元（凑微分）", subject: "高等数学",
    demo: {
      q: "求 ∫ 2x·e^(x²) dx",
      steps: [
        "观察：x² 的导数 2x 正好在式子外面。",
        "设 u = x²，du = 2x dx。",
        "原式 = ∫ e^u du = e^u + C = e^(x²) + C。"
      ],
      answer: "e^(x²) + C"
    },
    guide: {
      q: "求 ∫ x·cos(x²) dx",
      hints: [
        "内层是 x²，它的导数 2x 和外面的 x 只差一个常数 2。",
        "设 u = x²，则 x dx = du/2。",
        "原式 = (1/2)∫ cos u du = (1/2)sin(x²) + C。"
      ],
      answer: "(1/2)sin(x²) + C",
      why: "凑出 du/2，把常数 1/2 提到积分号外。"
    },
    check: {
      q: "∫ x·e^(x²) dx 等于？",
      options: { A: "e^(x²) + C", B: "(1/2)e^(x²) + C", C: "2e^(x²) + C", D: "(1/2)x²·e^(x²) + C" },
      answer: "B",
      why: "u = x²，x dx = du/2。"
    }
  },
  {
    atom: "def_nl", name: "牛顿–莱布尼茨公式计算定积分", subject: "高等数学",
    demo: {
      q: "求 ∫_0^1 (2x + 1) dx",
      steps: [
        "找原函数：F(x) = x² + x。",
        "代上限 x=1：F(1) = 2。",
        "代下限 x=0：F(0) = 0；结果 F(1) − F(0) = 2。"
      ],
      answer: "2"
    },
    guide: {
      q: "求 ∫_0^(π/2) cos x dx",
      hints: [
        "cos x 的一个原函数是 sin x。",
        "套 F(上限) − F(下限)。",
        "sin(π/2) − sin 0 = 1 − 0。"
      ],
      answer: "1",
      why: "原函数 sin x，上限 π/2 得 1，下限 0 得 0。"
    },
    check: {
      q: "∫_0^1 x dx 等于？",
      options: { A: "1", B: "1/2", C: "0", D: "2" },
      answer: "B",
      why: "原函数 x²/2，代入 1 得 1/2。"
    }
  },
  {
    atom: "extremum", name: "极值与闭区间最值", subject: "高等数学",
    demo: {
      q: "求 f(x) = x³ − 3x 在 [−2, 2] 上的最大值与最小值",
      steps: [
        "f′(x) = 3x² − 3 = 3(x−1)(x+1)，驻点 x = ±1。",
        "算驻点与端点：f(−2)=−2，f(−1)=2，f(1)=−2，f(2)=2。",
        "比较得最大 2、最小 −2。"
      ],
      answer: "最大 2，最小 −2"
    },
    guide: {
      q: "求 f(x) = x² − 4x + 3 在 [0, 3] 上的最小值",
      hints: [
        "先求导找驻点：f′(x) = 2x − 4。",
        "驻点 x = 2 在 [0, 3] 内；还要算端点 f(0)、f(3)。",
        "比较 f(2) = −1、f(0) = 3、f(3) = 0。"
      ],
      answer: "−1",
      why: "闭区间最值要比较驻点和端点。"
    },
    check: {
      q: "闭区间上求最值，必须比较哪些点？",
      options: { A: "只要驻点", B: "驻点和端点", C: "只要端点", D: "只要导数不存在的点" },
      answer: "B",
      why: "最值可能出现在驻点或端点。"
    }
  },
  {
    atom: "det_calc", name: "行列式的计算（对角线 / 降阶）", subject: "线性代数",
    demo: {
      q: "计算二阶行列式 (1 2; 3 4)",
      steps: [
        "二阶行列式 = 主对角积 − 副对角积。",
        "主对 1×4 = 4，副对 2×3 = 6。",
        "4 − 6 = −2。"
      ],
      answer: "−2"
    },
    guide: {
      q: "计算三阶行列式 (2 1 0; 1 2 1; 0 1 2)",
      hints: [
        "按含 0 多的第一行展开，只有两项非零。",
        "2 的余子式是 (2 1; 1 2) 的行列式 = 3；1 的代数余子式取负号：−(1×2 − 1×0) = −2。",
        "2×3 + (−2) = 4。"
      ],
      answer: "4",
      why: "按第一行展开：2·3 − 1·2 = 4。"
    },
    check: {
      q: "三阶行列式 (1 2 3; 4 5 6; 7 8 9) 的值是？",
      options: { A: "0", B: "1", C: "−1", D: "3" },
      answer: "A",
      why: "第三行减第一行得 (6 6 6)，与第二行成比例 → 行列式为 0。"
    }
  },
  {
    atom: "mat_mul", name: "矩阵乘法与可乘条件", subject: "线性代数",
    demo: {
      q: "设 A = (1 2; 3 4)，B = (5 6; 7 8)，求 AB",
      steps: [
        "A 2×2、B 2×2，可乘，结果也是 2×2。",
        "第一行：(1×5 + 2×7, 1×6 + 2×8) = (19, 22)。",
        "第二行：(3×5 + 4×7, 3×6 + 4×8) = (43, 50)。"
      ],
      answer: "(19 22; 43 50)"
    },
    guide: {
      q: "A = (1 2)（1×2），B = (3; 4)（2×1），求 AB",
      hints: [
        "左边列数 2 = 右边行数 2，可乘；结果是 1×1。",
        "行乘列：1×3 + 2×4。",
        "= 11。"
      ],
      answer: "11",
      why: "1×1 的矩阵只有一个元素 11。"
    },
    check: {
      q: "关于矩阵乘法，下列说法正确的是？",
      options: { A: "AB = BA 恒成立", B: "AB = 0 则 A = 0 或 B = 0", C: "乘法满足结合律 (AB)C = A(BC)", D: "(AB)ᵀ = AᵀBᵀ" },
      answer: "C",
      why: "交换律不成立、有零因子；转置应为 BᵀAᵀ，只有结合律成立。"
    }
  },
  {
    atom: "eig_calc", name: "特征值与特征向量的求法", subject: "线性代数",
    demo: {
      q: "求 A = (2 0; 0 3) 的特征值",
      steps: [
        "写特征方程 |λE − A| = 0。",
        "λE − A = (λ−2 0; 0 λ−3)，行列式是 (λ−2)(λ−3)。",
        "令它等于 0：λ = 2 或 λ = 3。"
      ],
      answer: "λ = 2, 3"
    },
    guide: {
      q: "求 A = (1 2; 2 1) 的特征值",
      hints: [
        "先写特征方程 |λE − A| = 0。",
        "(λ−1)² − 4 = 0。",
        "展开：λ² − 2λ − 3 = (λ−3)(λ+1) = 0。"
      ],
      answer: "λ = 3, −1",
      why: "展开后因式分解。"
    },
    check: {
      q: "2 阶矩阵 A 的特征值为 2 和 3，则 |A| = ?",
      options: { A: "5", B: "6", C: "2/3", D: "1" },
      answer: "B",
      why: "行列式 = 特征值之积 = 2×3 = 6。"
    }
  },
  {
    atom: "sys_nonhomo", name: "非齐次方程组解的判定", subject: "线性代数",
    demo: {
      q: "判断方程组 x₁ + x₂ = 2，2x₁ + 2x₂ = 5 的解",
      steps: [
        "写增广矩阵：(1 1 | 2; 2 2 | 5)。",
        "第二行减 2 倍第一行 → (0 0 | 1)。",
        "r(A) = 1，r(A|b) = 2，不相等 → 无解。"
      ],
      answer: "无解"
    },
    guide: {
      q: "判断方程组 x₁ + x₂ = 1，x₁ − x₂ = 1 的解",
      hints: [
        "先把增广矩阵化成行阶梯形。",
        "r(A) = 2，r(A|b) = 2，未知数个数 n = 2。",
        "r(A) = r(A|b) = n → 唯一解；解出 x₁ = 1，x₂ = 0。"
      ],
      answer: "x₁ = 1, x₂ = 0",
      why: "两式相加得 2x₁ = 2。"
    },
    check: {
      q: "非齐次线性方程组有唯一解的条件是？",
      options: { A: "r(A) = r(A|b) < n", B: "r(A) ≠ r(A|b)", C: "r(A) = r(A|b) = n", D: "r(A) < n" },
      answer: "C",
      why: "两个秩相等且等于未知数个数 → 唯一解。"
    }
  }
];

window.LESSONS = (function () {
  "use strict";
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : "&quot;";
    });
  }
  function math(t) {
    return (typeof solMath === "function") ? solMath(t) : esc(t);
  }
  var state = { idx: 0, demoStep: 0, hintN: 0, guideAns: false, pick: "" };

  function reset(keepIdx) {
    state = { idx: keepIdx ? state.idx : 0, demoStep: 0, hintN: 0, guideAns: false, pick: "" };
  }

  function render(box) {
    if (!box) return;
    var l = LESSONS_BY_ATOM[state.idx] || LESSONS_BY_ATOM[0];
    var chips = LESSONS_BY_ATOM.map(function (x, i) {
      return '<button type="button" class="ls-chip' + (i === state.idx ? " on" : "") + '" data-ls-go="' + i + '">' + esc(x.name) + '</button>';
    }).join("");

    /* 网课直达：这一个考点还没通时，点开就到对应分 P（没有数据时为空串，不影响渲染） */
    var tr = "";
    try {
      if (typeof window !== "undefined" && typeof window.teachRefLinkHTML === "function") {
        tr = window.teachRefLinkHTML({ atom: l.atom }, { lead: "这段还没通？看老师讲" });
      }
    } catch (e) { tr = ""; }
    var h = '<div class="ls-wrap">' +
      '<div class="ls-head"><b>过程性教学</b><span>示范一道 → 引导一道 → 检验一道</span></div>' +
      '<div class="ls-chips">' + chips + '</div>' +
      '<div class="ls-body">' + tr;

    /* ① 示范例题 */
    var ns = Math.min(state.demoStep, l.demo.steps.length);
    h += '<div class="ls-sec"><div class="ls-lab"><em>①</em>示范例题</div>' +
      '<div class="ls-q">' + math(l.demo.q) + '</div>';
    for (var i = 0; i < ns; i++) {
      h += '<div class="ls-step"><i>' + (i + 1) + '</i><span>' + math(l.demo.steps[i]) + '</span></div>';
    }
    if (ns < l.demo.steps.length) {
      h += '<button type="button" class="btn btn-sm" data-ls-demo="1">' +
        (ns === 0 ? "看示范的第一步" : "下一步") + '</button>';
    } else {
      if (l.demo.answer) h += '<div class="ls-ans"><b>结论</b><span>' + math(l.demo.answer) + '</span></div>';
    }
    h += '</div>';

    /* ② 引导题：提示逐级展开 */
    h += '<div class="ls-sec"><div class="ls-lab"><em>②</em>引导题（自己先想）</div>' +
      '<div class="ls-q">' + math(l.guide.q) + '</div>';
    for (var k = 0; k < Math.min(state.hintN, l.guide.hints.length); k++) {
      h += '<div class="ls-hint"><i>L' + (k + 1) + '</i><span>' + math(l.guide.hints[k]) + '</span></div>';
    }
    if (state.hintN < l.guide.hints.length) {
      h += '<button type="button" class="btn btn-sm" data-ls-hint="1">' +
        (state.hintN === 0 ? "卡住了，给一点提示" : "还是不行，再给一级") + '</button>';
    } else if (!state.guideAns) {
      h += '<button type="button" class="btn btn-sm" data-ls-gans="1">我看完了，对一下答案</button>';
    }
    if (state.guideAns) {
      h += '<div class="ls-ans"><b>答案</b><span>' + math(l.guide.answer) + '</span></div>' +
        (l.guide.why ? '<div class="ls-why">' + math(l.guide.why) + '</div>' : '');
    }
    h += '</div>';

    /* ③ 检验题：答对才算过 */
    h += '<div class="ls-sec"><div class="ls-lab"><em>③</em>检验题</div>' +
      '<div class="ls-q">' + math(l.check.q) + '</div>';
    var opts = l.check.options || {};
    Object.keys(opts).forEach(function (k) {
      var cls = "ls-opt";
      if (state.pick) {
        if (k === l.check.answer) cls += " ok";
        else if (k === state.pick) cls += " bad";
      }
      h += '<button type="button" class="' + cls + '" data-ls-pick="' + esc(k) + '"><b>' + esc(k) + '</b><span>' + math(opts[k]) + '</span></button>';
    });
    if (state.pick) {
      var right = state.pick === l.check.answer;
      h += '<div class="ls-fb ' + (right ? "ok" : "bad") + '">' +
        (right ? "✓ 答对了——这个点算过。" : "不对，再想想。正确答案是 " + esc(l.check.answer) + "。") +
        (l.check.why ? " " + math(l.check.why) : "") + '</div>';
      if (!right) h += '<button type="button" class="btn btn-sm" data-ls-again="1">再试一次</button>';
    }
    h += '</div></div></div>';

    box.innerHTML = h;
    box.onclick = function (ev) {
      if (!ev.target || !ev.target.closest) return;
      var b;
      if ((b = ev.target.closest("[data-ls-go]"))) {
        state.idx = Number(b.getAttribute("data-ls-go")) || 0;
        state.demoStep = 0; state.hintN = 0; state.guideAns = false; state.pick = "";
        render(box); return;
      }
      if ((b = ev.target.closest("[data-ls-demo]"))) {
        if (state.demoStep < l.demo.steps.length) state.demoStep++;
        render(box); return;
      }
      if ((b = ev.target.closest("[data-ls-hint]"))) {
        if (state.hintN < l.guide.hints.length) state.hintN++;
        render(box); return;
      }
      if ((b = ev.target.closest("[data-ls-gans]"))) {
        state.guideAns = true; render(box); return;
      }
      if ((b = ev.target.closest("[data-ls-pick]"))) {
        state.pick = b.getAttribute("data-ls-pick"); render(box); return;
      }
      if ((b = ev.target.closest("[data-ls-again]"))) {
        state.pick = ""; render(box); return;
      }
    };
  }

  return { list: LESSONS_BY_ATOM, render: render, reset: reset };
})();
