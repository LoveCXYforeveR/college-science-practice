/* 考点知识图谱 RAG：结构化检索 → 证据包 → 注入 AI prompt / 界面显示依据（2026-12-21）
 *
 * 设计边界：
 *   - 纯函数、无 DOM 依赖、离线可跑；数据源全部来自本机脚本（不联网、不调模型）；
 *   - 只做「检索 + 排序 + 截断」，不生成内容、不编造来源；查不到就返回空包；
 *   - 供前端 aiPost/aiDirect、后端 prompt（evidence 字段）与界面 evidenceHTML 共用。
 *
 * 用法：
 *   CoachRAG.build({subject:"高等数学", atom:"equiv_inf", question:"...", limit:8})
 *   CoachRAG.buildFor("ask", payload)        // 根据各 AI 端点的 payload 自动取字段
 *   CoachRAG.evidenceText(ev)                // 拼成 ≤1200 字的「可引用依据」段落
 *   CoachRAG.evidenceHTML(ev)                // 界面上的「依据：考点× · 先修× · 同类题× · 网课 P×」
 */
(function (G) {
  "use strict";
  var MAX_ITEMS = 8;
  var MAX_CHARS = 1200;
  var CAT_ORDER = { atom: 1, prereq: 2, similar: 3, hint: 4, lesson: 5, course: 6 };
  var CAT_LABEL = { atom: "考点", prereq: "先修", similar: "同类题", hint: "提示", lesson: "讲解", course: "网课" };

  function norm(s) {
    return String(s == null ? "" : s).toLowerCase().replace(/[\s·，。、；：（）()《》「」"'`]/g, "");
  }
  function cut(s, n) {
    s = String(s == null ? "" : s).replace(/\s+/g, " ").trim();
    return s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function hasLib() {
    return (typeof ATOM_KB !== "undefined" && ATOM_KB) || (typeof TEACH_REFS !== "undefined" && TEACH_REFS);
  }

  /* 考点名/别名 → atom id：先精确，再包含（取最长匹配） */
  function resolveAtom(input) {
    input = input || {};
    var KB = (typeof ATOM_KB !== "undefined" && ATOM_KB) ? ATOM_KB : {};
    if (input.atom && KB[input.atom]) return input.atom;
    if (input.atom && typeof TEACH_REFS !== "undefined" && TEACH_REFS && TEACH_REFS[input.atom]) return input.atom;
    var raw = String(input.kp || input.atom || "").trim();
    var keys = [input.kp, input.topic, input.kpName].filter(function (x) { return String(x || "").trim(); });
    /* 1) kp 直接等名/别名 */
    for (var i = 0; i < keys.length; i++) {
      var nk = norm(keys[i]);
      if (!nk) continue;
      var ids = Object.keys(KB);
      for (var j = 0; j < ids.length; j++) {
        var kb = KB[ids[j]];
        if (norm(kb.name) === nk) return ids[j];
      }
      var tIds = (typeof TEACH_REFS !== "undefined" && TEACH_REFS) ? Object.keys(TEACH_REFS) : [];
      for (var k = 0; k < tIds.length; k++) {
        var tr = TEACH_REFS[tIds[k]];
        if (norm(tr.name) === nk) return tIds[k];
        var al = tr.aliases || [];
        for (var m = 0; m < al.length; m++) if (norm(al[m]) === nk) return tIds[k];
      }
    }
    /* 2) 题干/上下文里找最长考点名或别名（≥3 字，避免单字误中） */
    var text = norm(input.question || input.context || "");
    if (text) {
      var best = "", bestLen = 0;
      var allIds = Object.keys(KB);
      for (var a = 0; a < allIds.length; a++) {
        var nm = norm(KB[allIds[a]].name);
        if (nm.length >= 3 && text.indexOf(nm) >= 0 && nm.length > bestLen) { best = allIds[a]; bestLen = nm.length; }
      }
      var t2 = (typeof TEACH_REFS !== "undefined" && TEACH_REFS) ? Object.keys(TEACH_REFS) : [];
      for (var b = 0; b < t2.length; b++) {
        var tr2 = TEACH_REFS[t2[b]];
        var names = [tr2.name].concat(tr2.aliases || []);
        for (var c = 0; c < names.length; c++) {
          var nn = norm(names[c]);
          if (nn.length >= 3 && text.indexOf(nn) >= 0 && nn.length > bestLen) { best = t2[b]; bestLen = nn.length; }
        }
      }
      if (best) return best;
    }
    return "";
  }

  function subjectOf(atom, input) {
    if (input && input.subject) return String(input.subject);
    if (typeof ATOM_KB !== "undefined" && ATOM_KB && ATOM_KB[atom]) return ATOM_KB[atom].subject || "";
    if (typeof TEACH_REFS !== "undefined" && TEACH_REFS && TEACH_REFS[atom]) return TEACH_REFS[atom].subject || "";
    return "";
  }

  /* 从 PAPERS / Q_ATOM 取同考点的题（没有 PAPERS 时返回空，不报错） */
  function similarQuestions(atom, excludeKey, limit) {
    var out = [];
    if (!atom || typeof Q_ATOM === "undefined" || !Q_ATOM || typeof PAPERS === "undefined" || !PAPERS) return out;
    var keys = Object.keys(Q_ATOM);
    for (var i = 0; i < keys.length && out.length < (limit || 3); i++) {
      if (Q_ATOM[keys[i]] !== atom) continue;
      var key = keys[i];
      if (excludeKey && key === excludeKey) continue;
      var dash = key.lastIndexOf("-");
      if (dash < 1) continue;
      var code = key.slice(0, dash), num = key.slice(dash + 1);
      var P = PAPERS[code];
      if (!P || P.hidden || !P.questions) continue;
      var q = null;
      for (var j = 0; j < P.questions.length; j++) {
        if (String(P.questions[j].num) === String(num)) { q = P.questions[j]; break; }
      }
      if (!q) continue;
      var qt = String(q.question || q.q || "").replace(/\s+/g, " ").trim();
      if (!qt) continue;
      out.push({ ref: key, code: code, num: num, text: cut(qt, 110) });
    }
    return out;
  }

  function courseUrl(v) {
    if (typeof teachVideoUrl === "function") { try { return teachVideoUrl(v); } catch (e) {} }
    return "https://www.bilibili.com/video/" + v.bvid + "?p=" + (v.p || 1) + (v.t > 0 ? "&t=" + v.t : "");
  }

  /* 主检索：返回 { atom, subject, items[], text, chars } */
  function build(input) {
    input = input || {};
    var items = [];
    if (!hasLib()) return { atom: "", subject: input.subject || "", items: [], text: "", chars: 0 };
    var atom = resolveAtom(input);
    var subject = subjectOf(atom, input);
    var KB = (typeof ATOM_KB !== "undefined" && ATOM_KB) ? ATOM_KB : {};
    var TR = (typeof TEACH_REFS !== "undefined" && TEACH_REFS) ? TEACH_REFS : {};
    var HN = (typeof HINTS_BY_ATOM !== "undefined" && HINTS_BY_ATOM) ? HINTS_BY_ATOM : {};
    var PRE = (typeof PREREQ !== "undefined" && PREREQ && PREREQ.edges) ? PREREQ.edges : [];
    var LS = (typeof LESSONS_BY_ATOM !== "undefined" && LESSONS_BY_ATOM && LESSONS_BY_ATOM.length) ? LESSONS_BY_ATOM
      : ((typeof LESSONS !== "undefined" && LESSONS && LESSONS.list && LESSONS.list.length) ? LESSONS.list : []);

    if (atom) {
      var kb = KB[atom] || {};
      var tr = TR[atom] || {};
      var name = kb.name || tr.name || atom;
      var point = "";
      if (typeof KP_KB !== "undefined" && KP_KB && KP_KB.length) {
        for (var p = 0; p < KP_KB.length; p++) {
          if (KP_KB[p] && (KP_KB[p].id === atom || KP_KB[p].name === name)) { point = String(KP_KB[p].point || ""); break; }
        }
      }
      var atomText = name + (kb.chapter ? "（" + kb.chapter + "）" : "") + (point ? "：" + cut(point, 90) : "");
      items.push({ type: "atom", label: CAT_LABEL.atom + "·" + name, text: atomText, ref: atom });

      /* 先修：指向本考点的边（最多 2 条，hard 优先） */
      var pre = PRE.filter(function (e) { return e && e.target === atom; })
        .sort(function (a, b) { return (a.type === "hard" ? 0 : 1) - (b.type === "hard" ? 0 : 1); })
        .slice(0, 2);
      pre.forEach(function (e) {
        var pn = (KB[e.source] && KB[e.source].name) || (TR[e.source] && TR[e.source].name) || e.source;
        items.push({ type: "prereq", label: "先修·" + pn, text: pn + "：" + cut(e.reason || "", 70), ref: e.source });
      });

      /* 同类题 */
      var exKey = input.code && input.num ? (input.code + "-" + input.num) : "";
      similarQuestions(atom, exKey, 3).forEach(function (s) {
        items.push({ type: "similar", label: "同类题·" + s.code + " 第" + s.num + "题", text: s.text, ref: s.ref });
      });

      /* 提示要点（L1/L2，不抄 L3 第一步，避免直接给答案） */
      var h = HN[atom] || {};
      var hs = [];
      if (h["1"]) hs.push(cut(h["1"], 70));
      if (h["2"]) hs.push(cut(h["2"], 80));
      if (hs.length) items.push({ type: "hint", label: "提示要点", text: hs.join(" / "), ref: atom });

      /* 讲解（只有 10 个高频考点有 LESSONS_BY_ATOM） */
      for (var li = 0; li < LS.length; li++) {
        var le = LS[li];
        if (!le || le.atom !== atom) continue;
        var steps = (le.demo && le.demo.steps) || [];
        var sum = steps.slice(0, 2).map(function (x) { return cut(x, 60); }).join(" → ");
        if (sum) items.push({ type: "lesson", label: "讲解·" + (le.name || name), text: sum, ref: atom });
        break;
      }

      /* 网课分P（优先 B 站；只给分P级，不编秒） */
      (tr.videos || []).slice(0, 2).forEach(function (v) {
        if (!v || !v.bvid) return;
        items.push({
          type: "course", label: "网课·P" + (v.p || 1),
          text: cut(v.title || "", 40) + " P" + (v.p || 1) + (v.part ? " · " + cut(v.part, 30) : "") + (v.author ? " · " + v.author : "") + " · " + courseUrl(v),
          ref: v.bvid + "#" + (v.p || 1)
        });
      });
    }

    /* 若没命中考点：按学科给 1 个兜底说明（不编具体考点） */
    if (!items.length) return { atom: "", subject: subject, items: [], text: "", chars: 0 };

    /* 排序稳定：类别优先，同类保持检索顺序；按上限截断，并压总字数 ≤ MAX_CHARS */
    items.sort(function (a, b) { return (CAT_ORDER[a.type] || 9) - (CAT_ORDER[b.type] || 9); });
    if (items.length > MAX_ITEMS) items = items.slice(0, MAX_ITEMS);
    var kept = [], total = 0;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var lineLen = it.label.length + it.text.length + 4;
      if (total + lineLen > MAX_CHARS && kept.length) break;
      kept.push(it); total += lineLen;
    }
    items = kept;
    var text = items.map(function (it) { return "[" + it.label + "] " + it.text; }).join("\n");
    return { atom: atom, subject: subject, items: items, text: text, chars: text.length };
  }

  /* 根据 AI 端点与 payload 自动构建证据（在 aiPost 里调用） */
  function buildFor(api, body) {
    body = body || {};
    var kp = body.kp || body.topic || "";
    if (!kp && api === "ask") kp = body.stepTitle || "";
    var ev = build({
      subject: body.subject || "",
      atom: body.atom || "",
      kp: kp,
      topic: body.topic || "",
      question: body.question || body.stem || body.topic || "",
      context: body.context || "",
      code: body.code || "",
      num: body.num || ""
    });
    if (body.code && body.num && ev.items && ev.items.length) {
      ev.items.forEach(function (it) { if (it.type === "similar" && it.ref === body.code + "-" + body.num) it._self = true; });
      ev.items = ev.items.filter(function (it) { return !it._self; });
    }
    return ev;
  }

  /* 传给后端的紧凑结构（白名单字段，避免把奇怪数据带过去） */
  function payload(ev) {
    if (!ev || !ev.items || !ev.items.length) return null;
    return {
      atom: ev.atom || "",
      subject: ev.subject || "",
      items: ev.items.map(function (it) {
        return { type: it.type, label: String(it.label || "").slice(0, 40), text: String(it.text || "").slice(0, 260), ref: String(it.ref || "").slice(0, 80) };
      }).slice(0, 8),
      text: String(ev.text || "").slice(0, 1500)
    };
  }

  function evidenceText(ev) {
    if (!ev || !ev.items || !ev.items.length) return "";
    return String(ev.text || ev.items.map(function (it) { return "[" + it.label + "] " + it.text; }).join("\n")).slice(0, 1500);
  }

  function counts(ev) {
    var c = { atom: 0, prereq: 0, similar: 0, hint: 0, lesson: 0, course: 0 };
    (ev && ev.items || []).forEach(function (it) { if (c[it.type] != null) c[it.type]++; });
    return c;
  }

  /* 界面证据条：默认收起，展开看依据原文 */
  function evidenceHTML(ev) {
    if (!ev || !ev.items || !ev.items.length) return "";
    var c = counts(ev);
    var parts = [];
    if (c.atom) parts.push("考点 " + c.atom);
    if (c.prereq) parts.push("先修 " + c.prereq);
    if (c.similar) parts.push("同类题 " + c.similar);
    if (c.hint) parts.push("提示 " + c.hint);
    if (c.lesson) parts.push("讲解 " + c.lesson);
    if (c.course) parts.push("网课 " + c.course);
    var h = '<details class="ev-box"><summary><b>依据</b><span>' + esc(parts.join(" · ")) + '</span><i>▾</i></summary><div class="ev-list">';
    ev.items.forEach(function (it) {
      h += '<div class="ev-item"><em>' + esc(it.label || "") + '</em><span>' + esc(cut(it.text || "", 180)) + '</span></div>';
    });
    h += '</div><div class="ev-foot">来自本机知识图谱 · 题库 · 提示 · 网课索引（可核对，不编来源）</div></details>';
    return h;
  }

  var api = {
    build: build, buildFor: buildFor, payload: payload,
    evidenceText: evidenceText, evidenceHTML: evidenceHTML, counts: counts,
    resolveAtom: resolveAtom,
    _internals: { norm: norm, cut: cut, similarQuestions: similarQuestions, MAX_ITEMS: MAX_ITEMS, MAX_CHARS: MAX_CHARS }
  };
  G.CoachRAG = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
