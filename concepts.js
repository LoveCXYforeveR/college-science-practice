/* 作品 · 示例/动画驱动的学习入口（manim 借鉴 ⑤）
 *
 * manim 的核心主张之一：用「会动的例子」当学习入口 —— 先让概念在眼前动起来，
 * 再去看文字/做题。本文件把 ① 的 viz 引擎（fn-transform / geom-transform / derivative）
 * 包成一组「概念动画入口」，并与 ② 的领域模型打通：
 *   - 每个概念绑定一个真实考点 atom id（kp）；章节/学科/考点名从 ATOM_KB 单一来源读取，
 *     不在这里重复写死，避免漂移；
 *   - 卡片显示「学科 · 章节」徽标 + 考点名，让动画明确挂到知识体系上，而不是孤立画廊；
 *   - 「去练习」直接调用既有 startMasteryPractice({id,name}) 开练这个考点 ——
 *     动画成为该考点的第一站（example-driven），而不是笼统跳到练习首页；
 *   - 动画用 VIZ.renderRich + VIZ.mountAll 挂载（复用 ① 全部管线）。
 *
 * 零依赖，单文件构建自动内联。不新增引擎：只是把已有 viz 场景当成「先看动画再学」的入口。
 */
(function () {
  "use strict";

  function escHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : "&quot;";
    });
  }

  /* 概念 → 动画场景 + 考点 atom id 映射。
   * kp 全部取自 knowledge.js 的 ATOM_KB（152 个考点），改动前先核对 scripts/lib/domain.js 里的说明。 */
  var LIST = [
    {
      id: "deriv_tangent", title: "导数 = 切线斜率", scene: "derivative", params: "base=sin",
      kp: "deriv_geo",
      caption: "导数是曲线在某点处的「瞬时斜率」：它告诉你这一刻函数在往哪走、走多陡。拖动看切线怎么贴着曲线滑动。"
    },
    {
      id: "deriv_area", title: "积分 = 曲线下面积", scene: "derivative", params: "base=x²",
      kp: "app_area",
      caption: "把导数反过来：曲线围成的那块面积，正是定积分。同一个引擎，看斜率也看面积。"
    },
    {
      id: "fn_shift", title: "函数变换：平移与伸缩", scene: "fn-transform", params: "base=sin",
      kp: "domain",
      caption: "y = a·f(x−b) + c：a 管上下伸缩，b 管左右平移，c 管整体上下移动。先动起来，再记公式。"
    },
    {
      id: "geom_rotate", title: "旋转体", scene: "geom-transform", params: "type=rotate,amount=90",
      kp: "app_volume",
      caption: "一个平面图形绕轴旋转一周，就扫出一个旋转体（圆盘法 / 柱壳法的几何来源）。"
    },
    {
      id: "geom_reflect", title: "对称与翻转", scene: "geom-transform", params: "type=reflect,amount=0",
      kp: "parity",
      caption: "关于坐标轴的对称变换，是最直观的几何操作：形状不变，只是换了一边（奇偶性就是它的代数版）。"
    },
    {
      id: "geom_scale", title: "缩放（相似变换）", scene: "geom-transform", params: "type=scale,amount=60",
      kp: "space_transform",
      caption: "缩放改变大小但保持形状 —— 这就是线性变换里最基础的一种：角度不变，向量按比例伸缩。"
    }
  ];

  /* 从 ATOM_KB 读考点元信息（单一来源）。缺失时安全降级，不抛错。 */
  function atomMeta(kp) {
    var KB = window.ATOM_KB || {};
    var a = KB[kp];
    if (!a) return { name: kp, subject: "", chapter: "", exists: false };
    return { name: a.name || kp, subject: a.subject || "", chapter: a.chapter || "", exists: true };
  }
  function atomName(kp) { return atomMeta(kp).name; }

  function render(container) {
    if (!container) return;
    container.innerHTML = LIST.map(function (c) {
      var m = atomMeta(c.kp);
      var vizTag = "[[" + "viz:" + c.scene + "|" + c.params + "]]";
      var vizHtml = (typeof window.VIZ === "object" && window.VIZ.renderRich)
        ? window.VIZ.renderRich(vizTag, function (t) { return escHtml(t); })
        : escHtml(c.title);
      var badge = (m.subject || m.chapter)
        ? '<div class="cc-badge">' + escHtml([m.subject, m.chapter].filter(Boolean).join(" · ")) + "</div>"
        : "";
      return '<div class="concept-card" data-kp="' + escHtml(c.kp) + '">' +
        badge +
        '<div class="cc-head"><b>' + escHtml(c.title) + "</b></div>" +
        '<div class="cc-cap">' + escHtml(c.caption) + "</div>" +
        '<div class="cc-viz">' + vizHtml + "</div>" +
        '<div class="cc-kp">对应考点：' + escHtml(m.name) + "</div>" +
        '<div class="cc-links">' +
          '<button class="cc-go" data-go="practice" data-kp="' + escHtml(c.kp) + '">练这个考点 ›</button>' +
          '<button class="cc-go ghost" data-go="solution">看讲解 ›</button>' +
        "</div>" +
        "</div>";
    }).join("");

    container.querySelectorAll(".cc-go").forEach(function (b) {
      b.addEventListener("click", function () {
        var g = b.getAttribute("data-go");
        if (g === "practice") {
          var kp = b.getAttribute("data-kp");
          /* 先确保题库已建卷：startMasteryPractice 是从已加载的卷里组 pool，
             若这是本 App 的第一个动作（还没进过练习页），不先 ensureBank 会拿到空 pool。*/
          try { if (typeof window.ensureBank === "function") window.ensureBank(); } catch (e) {}
          /* 直接开练这个考点（动画 → 该考点的第一站） */
          var navigated = false;
          if (kp && typeof window.startMasteryPractice === "function") {
            try {
              window.startMasteryPractice({ id: kp, name: atomName(kp) });
              navigated = window.currentView !== "concept";  // 组到题并切到练习页即视为成功
            } catch (e) { navigated = false; }
          }
          /* 该考点恰好没题 / 题库未就绪时，别把用户晾在画廊里：降级到练习首页 */
          if (!navigated && typeof window.showView === "function") window.showView("practice");
        } else if (g && typeof window.showView === "function") {
          window.showView(g);
        }
      });
    });

    try { if (window.VIZ) window.VIZ.mountAll(container); } catch (e) { if (window.console) console.error("[concepts] mount fail", e); }
  }

  window.CONCEPTS = { list: LIST, render: render, atomMeta: atomMeta, atomName: atomName };
})();
