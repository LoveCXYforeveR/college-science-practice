/* 作品 · 解题步骤声明式编排器（manim 借鉴 ③ 分步状态模型）
 *
 * 把解答题里「一次性全列出的解题步骤」，升级成可编排的「分步状态模型」播放器：
 *   - 每步声明 { t 标题, b 正文, s 状态（走到这步得到的关键结论/方程） }
 *   - 播放器：上一步 / 下一步 / 展开全部，进度「步骤 i / n」，当前步「状态：…」徽标
 *   - 步骤状态（走到第几步）由调用方按 (题,小问) 记忆，重渲染后恢复到原位
 *
 * 这是纯展示编排层，不持有数据：数据来自 solutions.js 的 part.steps（声明式），
 * 本文件只负责把这些步骤「编排」成可逐步推进的体验。零依赖，单文件构建自动内联。
 * 不破坏现有渲染：沿用既有 .sol-step / .ss-h / .ss-b 结构，仅在外层加一个播放条。
 */
(function () {
  "use strict";

  /* 把某一步的 state 文本渲染进徽标（支持 KaTeX；无公式则纯文本） */
  function renderState(el, s) {
    if (!s) { el.textContent = ""; return; }
    if (typeof window.solMath === "function" && s.indexOf("$") >= 0) {
      el.innerHTML = "状态：" + window.solMath(s);
    } else {
      el.textContent = "状态：" + s;
    }
  }

  /* 在一个 .scc-steps 容器上挂载播放器。
     container：内含若干 .sol-step[data-step] 节点（由 renderSolutionView 生成）
     opts：{ start: 初始步索引, onChange: function(idx){} } */
  function mount(container, opts) {
    opts = opts || {};
    var steps = Array.prototype.slice.call(container.querySelectorAll(".sol-step"));
    var n = steps.length;
    if (!n) return;

    var idx = Math.max(0, Math.min(opts.start || 0, n - 1));
    var expanded = false;

    var bar = document.createElement("div");
    bar.className = "ssp-bar";
    var prev = document.createElement("button");
    prev.className = "ssp-prev"; prev.type = "button"; prev.textContent = "‹ 上一步";
    var prog = document.createElement("span");
    prog.className = "ssp-prog";
    var next = document.createElement("button");
    next.className = "ssp-next"; next.type = "button"; next.textContent = "下一步 ›";
    var tog = document.createElement("button");
    tog.className = "ssp-all"; tog.type = "button"; tog.textContent = "展开全部";
    var st = document.createElement("span");
    st.className = "ssp-state";
    bar.appendChild(prev); bar.appendChild(prog); bar.appendChild(next);
    bar.appendChild(tog); bar.appendChild(st);
    container.insertBefore(bar, container.firstChild);

    function apply() {
      steps.forEach(function (el, i) {
        el.classList.toggle("ss-done", i < idx && !expanded);
        el.classList.toggle("ss-cur", i === idx);
        el.style.display = (expanded || i <= idx) ? "" : "none";
      });
      prog.textContent = "步骤 " + (idx + 1) + " / " + n;
      renderState(st, steps[idx] ? steps[idx].getAttribute("data-state") : "");
      prev.disabled = idx <= 0;
      next.disabled = idx >= n - 1;
      tog.textContent = expanded ? "收起" : "展开全部";
    }

    prev.addEventListener("click", function () {
      if (idx > 0) { idx--; apply(); if (opts.onChange) opts.onChange(idx); }
    });
    next.addEventListener("click", function () {
      if (idx < n - 1) { idx++; apply(); if (opts.onChange) opts.onChange(idx); }
    });
    tog.addEventListener("click", function () {
      expanded = !expanded; apply();
    });

    apply();
  }

  window.STEPS = { mount: mount };
})();
