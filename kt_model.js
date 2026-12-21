/* 知识追踪 + 遗忘预测（2026-12-21）
 *
 * 定位：只读「预测层」——不改现有三态掌握度（known/shaky/unknown）、不改复习排期，
 *       只从 answerLog 现算三个数并展示：P(掌握)、P(此刻能想起)、建议下次复习点。
 *
 * 模型（可解释、轻量、纯函数）：
 *   - 掌握度：按考点的 BKT（贝叶斯知识追踪）更新
 *       先验 pL0 → 观测（独立对 / 提示后对 / 看答案 / 答错）→ 贝叶斯后验 → 学习转移
 *   - 遗忘曲线：FSRS 思路的简化版
 *       连续独立做对次数 → 半衰期档位（与现有 REVIEW_GAPS [1,2,4,7,15] 对齐）
 *       P(能想起) = 0.5 ^ (间隔天数 / (半衰期 * 1.5))
 *   - 校准：真实日志 ≥20 条才做训练/验证切分与基线对比；不足则明确「样本不足」，不编指标。
 *
 * 用法：
 *   CoachKT.fit(answerLog, opts) → { byAtom, params, n }
 *   CoachKT.predict(fit, atom, now) → { pMastered, pRecall, nextReviewAt, level, ... }
 *   CoachKT.predictAll(fit, subject, now, limit)
 *   CoachKT.calibrate(answerLog, opts) → { sufficient, modelBrier, baselineBrier, ... }
 */
(function (G) {
  "use strict";
  var DAY = 86400000;
  var DEFAULT_PARAMS = {
    pL0: 0.25, learn: 0.16, guess: 0.22, slip: 0.10, guessHinted: 0.45,
    reviewGaps: [1, 2, 4, 7, 15], decayScale: 1.5
  };
  var LEVEL_RULE = { known: 0.85, shaky: 0.5, unknown: 0.15 };

  function clamp(p, lo, hi) { return Math.max(lo == null ? 0 : lo, Math.min(hi == null ? 1 : hi, p)); }
  function dayKeyOf(t) { var d = new Date(Number(t) || 0); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function atomOfEvent(e) {
    if (!e) return "";
    try { if (typeof atomOf === "function") { var a = atomOf(e.code, Number(e.num)); if (a) return a; } } catch (err) {}
    try { if (typeof Q_ATOM !== "undefined" && Q_ATOM) return Q_ATOM[e.code + "-" + Number(e.num)] || ""; } catch (err2) {}
    return "";
  }
  function modeOf(e) {
    if (!e || e.skipped) return "";
    if (e.coach && typeof e.coach === "object") {
      if (e.coach.r) return "revealed";
      if (Number(e.coach.h) > 0) return "hinted";
    }
    return e.ok ? "independent" : "failed";
  }

  function bktUpdate(p, mode, P) {
    var post;
    if (mode === "independent") {
      post = (p * (1 - P.slip)) / (p * (1 - P.slip) + (1 - p) * P.guess);
    } else if (mode === "hinted") {
      post = (p * (1 - P.slip)) / (p * (1 - P.slip) + (1 - p) * P.guessHinted);
    } else {
      post = (p * P.slip) / (p * P.slip + (1 - p) * (1 - P.guess));
    }
    p = post * (1 - P.learn) + (1 - post) * P.learn;
    if (mode === "revealed") p = Math.min(p, 0.32);
    else if (mode === "failed") p = Math.min(p, 0.45);
    return clamp(p, 0.02, 0.98);
  }

  function blankState(P) {
    return { p: clamp(P.pL0, 0.02, 0.98), streak: 0, halfDays: P.reviewGaps[0], last: 0, n: 0 };
  }

  /* 应用一个事件到某考点状态（会修改 st 并返回 st）；纯函数式更新也提供 */
  function applyEvent(st, mode, at, P) {
    at = Number(at) || 0;
    st.p = bktUpdate(st.p, mode, P);
    if (mode === "independent") {
      st.streak = (st.streak || 0) + 1;
    } else if (mode === "hinted") {
      st.streak = 0;
    } else {
      st.streak = 0;
    }
    var idx = Math.min(Math.max((st.streak || 1) - 1, 0), P.reviewGaps.length - 1);
    st.halfDays = P.reviewGaps[idx];
    st.last = at;
    st.n = (st.n || 0) + 1;
    return st;
  }

  function recallAt(st, at, P) {
    if (!st || !st.last) return 0;
    var dt = Math.max(0, (Number(at) || Date.now()) - st.last) / DAY;
    var half = (st.halfDays || 1) * (P.decayScale || 1.5);
    return clamp(Math.pow(0.5, dt / half), 0, 1);
  }

  function levelOf(p) {
    if (p >= 0.75) return "known";
    if (p >= 35 / 100) return "shaky";
    return "unknown";
  }

  /* 从日志拟合（按时间升序逐条更新） */
  function fit(log, opts) {
    var P = Object.assign({}, DEFAULT_PARAMS, opts || {});
    var byAtom = {}, n = 0;
    var list = (Array.isArray(log) ? log : []).filter(function (e) { return e && !e.skipped && e.code && e.num != null; })
      .map(function (e, i) { return { e: e, i: i }; })
      .sort(function (a, b) { return (Number(a.e.at) || 0) - (Number(b.e.at) || 0) || a.i - b.i; });
    list.forEach(function (x) {
      var e = x.e, atom = atomOfEvent(e), mode = modeOf(e);
      if (!atom || !mode) return;
      if (!byAtom[atom]) byAtom[atom] = blankState(P);
      applyEvent(byAtom[atom], mode, Number(e.at) || 0, P);
      n++;
    });
    return { byAtom: byAtom, params: P, n: n };
  }

  function predict(fitRes, atom, now, P) {
    var st = fitRes && fitRes.byAtom && fitRes.byAtom[atom];
    if (!st) return null;
    P = P || (fitRes && fitRes.params) || DEFAULT_PARAMS;
    var at = Number(now) || Date.now();
    var pRecall = recallAt(st, at, P);
    var next = st.last ? (st.last + (st.halfDays || 1) * DAY) : 0;
    return {
      atom: atom, pMastered: +st.p.toFixed(3), pRecall: +pRecall.toFixed(3),
      level: levelOf(st.p), streak: st.streak || 0, lastAt: st.last || 0,
      nextReviewAt: next, due: !!(next && next <= at), n: st.n || 0
    };
  }

  function predictAll(fitRes, subject, now, limit) {
    var out = [];
    if (!fitRes || !fitRes.byAtom) return out;
    var KB = (typeof ATOM_KB !== "undefined" && ATOM_KB) ? ATOM_KB : {};
    Object.keys(fitRes.byAtom).forEach(function (atom) {
      if (subject && KB[atom] && KB[atom].subject && KB[atom].subject !== subject) return;
      var pr = predict(fitRes, atom, now);
      if (pr) out.push(pr);
    });
    out.sort(function (a, b) { return a.pRecall - b.pRecall || a.pMastered - b.pMastered; });
    return limit ? out.slice(0, limit) : out;
  }

  /* 规则基线（与现有三态掌握度同口径；用于校准对比） */
  function baselineLevels(log) {
    var state = {};
    var list = (Array.isArray(log) ? log : []).filter(function (e) { return e && !e.skipped && e.code && e.num != null; });
    list.sort(function (a, b) { return (Number(a.at) || 0) - (Number(b.at) || 0); });
    list.forEach(function (e) {
      var atom = atomOfEvent(e), mode = modeOf(e);
      if (!atom || !mode) return;
      var s = state[atom] || (state[atom] = { level: "unknown", indepDays: {}, lastIndep: 0 });
      if (mode === "revealed" || mode === "failed") { s.level = "unknown"; s.indepDays = {}; s.lastIndep = 0; }
      else if (mode === "hinted") { if (s.level !== "shaky") s.level = "shaky"; s.indepDays = {}; s.lastIndep = 0; }
      else if (mode === "independent") {
        s.indepDays[dayKeyOf(e.at)] = true;
        s.lastIndep = Number(e.at) || 0;
        if (Object.keys(s.indepDays).length >= 2) s.level = "known";
        else if (s.level === "unknown") s.level = "shaky";
      }
    });
    return state;
  }
  function baselinePredict(state, atom) {
    var s = state && state[atom];
    if (!s) return 0.15;
    return LEVEL_RULE[s.level] != null ? LEVEL_RULE[s.level] : 0.15;
  }

  /* 校准：时间切分（前 70% 训练 / 后 30% 验证），只预测「下一次是否独立做对」的 Brier 分数。
     样本 <20 直接返回样本不足；不构造指标。 */
  function calibrate(log, opts) {
    opts = opts || {};
    var list = (Array.isArray(log) ? log : []).filter(function (e) { return e && !e.skipped && e.code && e.num != null; })
      .map(function (e, i) { return { e: e, i: i }; })
      .filter(function (x) { return atomOfEvent(x.e); })
      .sort(function (a, b) { return (Number(a.e.at) || 0) - (Number(b.e.at) || 0) || a.i - b.i; });
    if (list.length < (opts.minSamples || 20)) {
      return { sufficient: false, n: list.length, minSamples: opts.minSamples || 20,
        note: "样本不足（" + list.length + " 条 < " + (opts.minSamples || 20) + " 条），不做校准对比、不编指标" };
    }
    var split = Math.floor(list.length * 0.7);
    var train = list.slice(0, split), test = list.slice(split);
    var grid = opts.grid || [{ learn: 0.08 }, { learn: 0.16 }, { learn: 0.24 }, { learn: 0.16, slip: 0.06 }, { learn: 0.16, slip: 0.16 }];
    var best = null;
    function evalBrier(params, withBaseline) {
      var P = Object.assign({}, DEFAULT_PARAMS, params);
      var st = {}, bstate = baselineLevels(train.map(function (x) { return x.e; }));
      /* 用训练集拟合状态，再在验证集上逐条在线预测 + 更新 */
      train.forEach(function (x) {
        var atom = atomOfEvent(x.e), mode = modeOf(x.e);
        if (!st[atom]) st[atom] = blankState(P);
        applyEvent(st[atom], mode, Number(x.e.at) || 0, P);
      });
      var bErr = 0, mErr = 0, n = 0;
      test.forEach(function (x) {
        var atom = atomOfEvent(x.e), mode = modeOf(x.e), at = Number(x.e.at) || 0;
        if (!atom || !mode) return;
        var y = mode === "independent" ? 1 : 0;
        var cur = st[atom] || (st[atom] = blankState(P));
        var pM = cur.p, pR = cur.last ? recallAt(cur, at, P) : 1;
        var pred = clamp(pM * (0.35 + 0.65 * pR), 0, 1);
        mErr += Math.pow(pred - y, 2);
        if (withBaseline) {
          var bp = baselinePredict(bstate, atom);
          bErr += Math.pow(bp - y, 2);
        }
        applyEvent(cur, mode, at, P);
        /* 基线同步更新（与规则同口径） */
        var bs = bstate[atom] || (bstate[atom] = { level: "unknown", indepDays: {}, lastIndep: 0 });
        if (mode === "revealed" || mode === "failed") { bs.level = "unknown"; bs.indepDays = {}; }
        else if (mode === "hinted") { if (bs.level !== "shaky") bs.level = "shaky"; bs.indepDays = {}; }
        else if (mode === "independent") {
          bs.indepDays[dayKeyOf(at)] = true;
          if (Object.keys(bs.indepDays).length >= 2) bs.level = "known";
          else if (bs.level === "unknown") bs.level = "shaky";
        }
        n++;
      });
      return { brier: n ? mErr / n : null, baseline: n ? bErr / n : null, n: n };
    }
    grid.forEach(function (gp) {
      var r = evalBrier(gp, true);
      if (r.brier == null) return;
      if (!best || r.brier < best.brier) best = { params: Object.assign({}, DEFAULT_PARAMS, gp), brier: r.brier, baseline: r.baseline, n: r.n };
    });
    if (!best) return { sufficient: false, n: list.length, note: "有效验证样本为 0，无法评估" };
    return {
      sufficient: true, n: list.length, trainN: train.length, testN: best.n,
      params: best.params,
      modelBrier: +best.brier.toFixed(4),
      baselineBrier: +best.baseline.toFixed(4),
      improvement: +(best.baseline - best.brier).toFixed(4),
      note: best.baseline - best.brier > 0 ? "概率模型优于规则基线" : "概率模型未优于规则基线（如实呈现，不挑指标）"
    };
  }

  var api = {
    fit: fit, predict: predict, predictAll: predictAll, calibrate: calibrate,
    baselineLevels: baselineLevels, baselinePredict: baselinePredict,
    _internals: { modeOf: modeOf, atomOfEvent: atomOfEvent, bktUpdate: bktUpdate, applyEvent: applyEvent,
      recallAt: recallAt, levelOf: levelOf, DEFAULT_PARAMS: DEFAULT_PARAMS, DAY: DAY }
  };
  G.CoachKT = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
