/* 作品 · 母题 + 参数变换变式生成器（manim 借鉴 ④）
 *
 * 把领域模型（domain.js）里的「母题模板 + 参数空间」真正变成可在作品里练的功能：
 *   - typeOptions()：列出所有可用母题（按学科分组）
 *   - generate(typeId, n)：从母题实例化 n 道互不相同、答案正确的变式题
 *   - renderInto(container, questions, scoreEl)：把变式题渲染成可作答的练习卡
 *     （复用既有 .option / .correct-answer / .wrong-answer / .explanation 样式）
 *   - open()：弹出「变式练习」面板（选母题 + 数量 → 生成 → 作答 → 看解析 → 计分会）
 *
 * 零依赖，单文件构建自动内联。不改动既有题库/练习流程：这是一条并行的「生成式练习」入口。
 */
(function () {
  "use strict";

  var LETTERS = ["A", "B", "C", "D"];

  function escHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : "&quot;";
    });
  }
  function tex(s) {
    return (typeof window.solMath === "function" && s && String(s).indexOf("$") >= 0)
      ? window.solMath(s) : escHtml(s);
  }

  function typeOptions() {
    if (!window.DOMAIN) return [];
    return window.DOMAIN.typeIds().map(function (id) {
      var t = window.DOMAIN.getType(id);
      return { id: id, name: t.name, subject: t.subject };
    });
  }

  /* 从母题实例化 n 道变式题，统一成「A–D 选项 + 答案字母」的练习卡模型 */
  function generate(typeId, n) {
    n = Math.max(1, Math.min(20, (n | 0) || 5));
    var out = [];
    for (var i = 0; i < n; i++) {
      var q = window.DOMAIN.instantiate(typeId);
      if (!q) continue;
      var opts = (q.options || []).map(function (text, idx) {
        return { letter: LETTERS[idx], text: text };
      });
      out.push({
        stem: q.stem, options: opts,
        answerLetter: LETTERS[q.answer],
        explanation: q.explanation, subject: q.subject, atom: q.atom
      });
    }
    return out;
  }

  function renderInto(container, questions, scoreEl) {
    container.innerHTML = "";
    var correctCount = 0;

    questions.forEach(function (q, qi) {
      var card = document.createElement("div");
      card.className = "vcard";

      var head = document.createElement("div");
      head.className = "vcard-h";
      head.innerHTML = '<span class="vcard-no">' + (qi + 1) + '</span>' +
        '<span class="vcard-sub">' + escHtml(q.subject || "") + (q.atom ? (" · " + escHtml(q.atom)) : "") + '</span>';
      card.appendChild(head);

      var stem = document.createElement("div");
      stem.className = "vcard-stem";
      stem.innerHTML = tex(q.stem);
      card.appendChild(stem);

      var opts = document.createElement("div");
      opts.className = "options";
      var answered = false;
      q.options.forEach(function (o) {
        var el = document.createElement("div");
        el.className = "option";
        el.innerHTML = '<span class="opt-letter">' + o.letter + '</span>' +
          '<span class="opt-text">' + tex(o.text) + '</span>';
        el.addEventListener("click", function () {
          if (answered) return;
          answered = true;
          if (o.letter === q.answerLetter) {
            el.classList.add("correct-answer");
            correctCount++;
          } else {
            el.classList.add("wrong-answer");
            Array.prototype.forEach.call(opts.children, function (c) {
              var L = c.querySelector(".opt-letter");
              if (L && L.textContent === q.answerLetter) c.classList.add("correct-answer");
            });
          }
          Array.prototype.forEach.call(opts.children, function (c) { c.classList.add("disabled"); });
          var ex = document.createElement("div");
          ex.className = "explanation";
          ex.style.display = "block";
          ex.innerHTML = "<b>解析：</b>" + tex(q.explanation);
          card.appendChild(ex);
          if (scoreEl) scoreEl.textContent = "已答对 " + correctCount + " / " + questions.length;
        });
        opts.appendChild(el);
      });
      card.appendChild(opts);
      container.appendChild(card);
    });
  }

  /* ---------------- 面板（overlay） ---------------- */
  var maskEl = null, panelEl = null, selEl = null, cntEl = null, listEl = null, scoreEl = null;

  function buildPanel() {
    if (maskEl) return;
    maskEl = document.createElement("div");
    maskEl.className = "vpanel-mask";
    maskEl.hidden = true;

    panelEl = document.createElement("div");
    panelEl.className = "vpanel";
    panelEl.innerHTML =
      '<div class="vpanel-head"><b>变式练习</b>' +
      '<span class="vpanel-tip">母题 + 参数变换，批量生成同类题</span>' +
      '<button class="vpanel-x" id="variantCloseBtn" type="button">×</button></div>' +
      '<div class="vpanel-ctrl">' +
      '<label>母题<select class="vpanel-sel" id="variantType"></select></label>' +
      '<label>数量<input class="vpanel-cnt" id="variantCount" type="number" min="1" max="20" value="5"></label>' +
      '<button class="btn btn-primary" id="variantGenBtn" type="button">生成变式</button>' +
      '</div>' +
      '<div class="vpanel-score" id="variantScore"></div>' +
      '<div class="vpanel-list" id="variantList"></div>';

    maskEl.appendChild(panelEl);
    document.body.appendChild(maskEl);

    selEl = panelEl.querySelector("#variantType");
    cntEl = panelEl.querySelector("#variantCount");
    listEl = panelEl.querySelector("#variantList");
    scoreEl = panelEl.querySelector("#variantScore");

    panelEl.querySelector("#variantCloseBtn").addEventListener("click", close);
    maskEl.addEventListener("click", function (e) { if (e.target === maskEl) close(); });
    panelEl.querySelector("#variantGenBtn").addEventListener("click", function () {
      var id = selEl.value;
      if (!id) return;
      var qs = generate(id, parseInt(cntEl.value, 10) || 5);
      scoreEl.textContent = qs.length ? ("共 " + qs.length + " 道 · 已答对 0 / " + qs.length) : "没有可用的母题";
      renderInto(listEl, qs, scoreEl);
    });

    /* 用 optgroup 按学科分组 */
    var opts = typeOptions();
    var bySubj = {};
    opts.forEach(function (o) { (bySubj[o.subject] = bySubj[o.subject] || []).push(o); });
    selEl.innerHTML = Object.keys(bySubj).map(function (subj) {
      return '<optgroup label="' + escHtml(subj) + '">' + bySubj[subj].map(function (o) {
        return '<option value="' + escHtml(o.id) + '">' + escHtml(o.name) + '</option>';
      }).join("") + '</optgroup>';
    }).join("");
  }

  function open() {
    buildPanel();
    maskEl.hidden = false;
  }
  function close() {
    if (maskEl) maskEl.hidden = true;
  }

  window.VARIANT = {
    typeOptions: typeOptions, generate: generate, renderInto: renderInto,
    open: open, close: close
  };
})();
