/* 校级演示版 · 学情聚合纯函数（前后端/测试共用，无 DOM、无网络）
 *
 * 口径：
 *   - 三态/掌握/遗忘直接复用 kt_model.js 的同一套规则（不另写一套算法）；
 *   - 班级聚合只输出 ≥minStudents（默认 5）的考点统计，否则标记 suppressed / 样本不足；
 *   - 不输出任何学生姓名、原始答题流；topForgot/suggestions 都基于聚合值；
 *   - 重复错率沿用学生端口径：错过的题里，错了 ≥2 次的占比（按 学生+题 去重）。
 *
 * 用法：
 *   const stats = require("./school_stats.js");
 *   stats.aggregate({ students, events, stateDocs, courseAtoms, now, minStudents:5 });
 *   stats.studentAtomState(eventsOfStudent, atom, now);
 */
(function (G) {
  "use strict";
  var KT = (G && G.CoachKT) || null;
  if (!KT && typeof require === "function") {
    try { KT = require("./kt_model.js"); } catch (e) { KT = null; }
  }
  var CAUSES = ["knowledge", "concept", "method", "execution", "reading"];
  var ADVICE = {
    knowledge: "建议先回看先修考点/对应网课片段，再回来做 1 道基础题",
    concept: "建议 10 分钟对比易混概念 + 1 道概念判断题",
    method: "建议重走方法步骤 + 1 道同考点变式题",
    execution: "建议练 2 道计算并强调检查点（符号、系数、边界）",
    reading: "建议圈画条件与符号 + 1 道审题练习"
  };
  var DEFAULT_ADVICE = "建议 10 分钟重讲 + 1 道检验题 + 1 道变式题";

  function round(x, n) {
    if (x == null || !isFinite(x)) return null;
    var p = Math.pow(10, n == null ? 3 : n);
    return Math.round(x * p) / p;
  }
  function normEvent(e) {
    if (!e || !e.code || e.num == null || !(Number(e.at) > 0)) return null;
    var coach = e.coach;
    if (typeof coach === "string" && coach) { try { coach = JSON.parse(coach); } catch (err) { coach = null; } }
    if (coach && typeof coach !== "object") coach = null;
    return {
      studentId: e.studentId || e.student_id || "",
      at: Number(e.at) || 0,
      code: String(e.code),
      num: Number(e.num),
      ok: !!e.ok,
      qid: String(e.qid || ""),
      coach: coach ? { h: Math.min(4, Math.max(0, Number(coach.h) || 0)), r: !!coach.r, c: String(coach.c || ""), x: !!coach.x } : null,
      atom: String(e.atom || e.atom_id || ""),
      skipped: !!e.skipped
    };
  }
  function modeOf(e) {
    if (KT && KT._internals && KT._internals.modeOf) return KT._internals.modeOf(e);
    if (e.coach && e.coach.r) return "revealed";
    if (e.coach && Number(e.coach.h) > 0) return "hinted";
    return e.ok ? "independent" : "failed";
  }
  function blankState(P) {
    return { p: Math.max(0.02, Math.min(0.98, P.pL0)), streak: 0, halfDays: P.reviewGaps[0], last: 0, n: 0 };
  }

  /* 单学生单考点状态：与 CoachKT.fit + predict 同口径（测试断言与 CoachKT 一致） */
  function studentAtomState(events, atom, now, params) {
    if (!KT || !KT._internals) return null;
    var P = Object.assign({}, KT._internals.DEFAULT_PARAMS, params || {});
    var list = (Array.isArray(events) ? events : []).map(function (e, i) { return { e: e, i: i }; })
      .filter(function (x) { return x.e && !x.e.skipped && x.e.atom === atom && x.e.code && x.e.num != null; })
      .sort(function (a, b) { return (Number(a.e.at) || 0) - (Number(b.e.at) || 0) || a.i - b.i; });
    if (!list.length) return null;
    var st = blankState(P);
    list.forEach(function (x) {
      var m = modeOf(x.e);
      if (!m) return;
      KT._internals.applyEvent(st, m, x.e.at, P);
    });
    if (!st.n) return null;
    var at = Number(now) || Date.now();
    var pRecall = KT._internals.recallAt(st, at, P);
    var next = st.last ? (st.last + (st.halfDays || 1) * KT._internals.DAY) : 0;
    return {
      atom: atom, pMastered: st.p, pRecall: pRecall, streak: st.streak || 0,
      level: KT._internals.levelOf(st.p), lastAt: st.last, n: st.n,
      nextReviewAt: next, due: !!(next && next <= at)
    };
  }

  function nameOf(atom, courseAtoms) {
    if (courseAtoms && Object.prototype.hasOwnProperty.call(courseAtoms, atom)) {
      var v = courseAtoms[atom];
      return (v && typeof v === "object" && v.name) ? String(v.name) : String(v);
    }
    return atom;
  }
  function validCausesOfState(doc, atomFilter) {
    var out = [];
    var tp = doc && doc.teachingProgress;
    if (!tp || typeof tp !== "object") return out;
    Object.keys(tp).forEach(function (k) {
      var t = tp[k];
      if (!t || typeof t !== "object") return;
      if (atomFilter && t.atom !== atomFilter) return;
      var c = String(t.cause || "");
      if (CAUSES.indexOf(c) >= 0) out.push(c);
    });
    return out;
  }
  function checkStatusOfState(doc) {
    var res = { attempts: 0, passed: 0, failed: 0, testing: 0 };
    var tp = doc && doc.teachingProgress;
    if (!tp || typeof tp !== "object") return res;
    Object.keys(tp).forEach(function (k) {
      var t = tp[k];
      if (!t || typeof t !== "object") return;
      if (t.status === "passed") { res.attempts++; res.passed++; }
      else if (t.status === "failed") { res.attempts++; res.failed++; }
      else if (t.status === "testing") { res.testing++; }
    });
    return res;
  }
  function topCauseOf(causeCounts) {
    var best = "", n = 0;
    CAUSES.forEach(function (c) { if ((causeCounts[c] || 0) > n) { best = c; n = causeCounts[c]; } });
    return best ? { cause: best, count: n } : null;
  }

  function aggregate(input) {
    input = input || {};
    var now = Number(input.now) || Date.now();
    var minStudents = Math.max(1, Number(input.minStudents) || 5);
    var courseAtoms = input.courseAtoms || null;
    var studentList = Array.isArray(input.students) ? input.students.slice() : [];
    var stateDocs = input.stateDocs || {};
    var rawEvents = Array.isArray(input.events) ? input.events : [];
    var events = rawEvents.map(normEvent).filter(function (e) {
      if (!e || e.skipped || !e.atom) return false;
      if (courseAtoms && !Object.prototype.hasOwnProperty.call(courseAtoms, e.atom)) return false;
      return true;
    });

    var studentIds = {};
    if (studentList.length) studentList.forEach(function (s) { studentIds[typeof s === "string" ? s : s.id] = 1; });
    else events.forEach(function (e) { if (e.studentId) studentIds[e.studentId] = 1; });
    var allStudentIds = Object.keys(studentIds);
    var activeIds = {};
    events.forEach(function (e) { if (e.studentId && studentIds[e.studentId]) activeIds[e.studentId] = 1; });

    /* 按考点收集：{eventsByStudent, eventCounts} */
    var atomMap = {};
    events.forEach(function (e) {
      if (!e.studentId || !studentIds[e.studentId]) return;
      var a = atomMap[e.atom] || (atomMap[e.atom] = { byStudent: {}, total: { independent: 0, hinted: 0, revealed: 0, failed: 0 } });
      (a.byStudent[e.studentId] = a.byStudent[e.studentId] || []).push(e);
    });

    var atoms = {}, suppressedAtoms = [];
    var classCauses = { knowledge: 0, concept: 0, method: 0, execution: 0, reading: 0 };
    var classChecks = { attempts: 0, passed: 0, failed: 0 };
    allStudentIds.forEach(function (sid) {
      var doc = stateDocs[sid];
      if (!doc) return;
      validCausesOfState(doc).forEach(function (c) { classCauses[c]++; });
      var cs = checkStatusOfState(doc);
      classChecks.attempts += cs.attempts; classChecks.passed += cs.passed; classChecks.failed += cs.failed;
    });
    classChecks.passRate = classChecks.attempts ? round(classChecks.passed / classChecks.attempts, 3) : null;

    var overall = { independent: 0, hinted: 0, revealed: 0, failed: 0, total: 0 };
    var wrongMap = {};
    events.forEach(function (e) {
      if (!e.studentId || !studentIds[e.studentId]) return;
      var m = modeOf(e);
      if (overall[m] != null) overall[m]++;
      overall.total++;
      if (!e.ok) {
        var k = e.studentId + "|" + (e.qid || (e.code + "-" + e.num));
        wrongMap[k] = (wrongMap[k] || 0) + 1;
      }
    });

    Object.keys(atomMap).forEach(function (atom) {
      var bySt = atomMap[atom].byStudent;
      var sids = Object.keys(bySt);
      var name = nameOf(atom, courseAtoms);
      if (sids.length < minStudents) {
        atoms[atom] = { atom: atom, name: name, students: sids.length, suppressed: true };
        suppressedAtoms.push(atom);
        return;
      }
      var total = { independent: 0, hinted: 0, revealed: 0, failed: 0, events: 0 };
      sids.forEach(function (sid) {
        bySt[sid].forEach(function (e) {
          var m = modeOf(e);
          if (total[m] != null) total[m]++;
          total.events++;
        });
      });
      var sumM = 0, sumR = 0, cntM = 0, dueCount = 0;
      sids.forEach(function (sid) {
        var st = studentAtomState(bySt[sid], atom, now);
        if (!st) return;
        sumM += st.pMastered; sumR += st.pRecall; cntM++;
        if (st.due) dueCount++;
      });
      var causes = { knowledge: 0, concept: 0, method: 0, execution: 0, reading: 0 };
      var cAttempts = 0, cPassed = 0;
      sids.forEach(function (sid) {
        var doc = stateDocs[sid];
        if (!doc) return;
        validCausesOfState(doc, atom).forEach(function (c) { causes[c]++; });
        var tp = doc.teachingProgress || {};
        Object.keys(tp).forEach(function (k) {
          var t = tp[k];
          if (t && t.atom === atom) {
            if (t.status === "passed") { cAttempts++; cPassed++; }
            else if (t.status === "failed") { cAttempts++; }
          }
        });
      });
      var tc = topCauseOf(causes);
      atoms[atom] = {
        atom: atom, name: name, students: sids.length, suppressed: false,
        events: total.events,
        counts: { independent: total.independent, hinted: total.hinted, revealed: total.revealed, failed: total.failed },
        independentRate: round(total.independent / total.events, 3),
        hintedRate: round(total.hinted / total.events, 3),
        revealedRate: round(total.revealed / total.events, 3),
        failedRate: round(total.failed / total.events, 3),
        avgMastery: cntM ? round(sumM / cntM, 3) : null,
        avgRecall: cntM ? round(sumR / cntM, 3) : null,
        dueCount: dueCount,
        checkAttempts: cAttempts,
        checkPassRate: cAttempts ? round(cPassed / cAttempts, 3) : null,
        topCauses: causes,
        topCause: tc ? tc.cause : ""
      };
    });

    var visible = Object.keys(atoms).map(function (a) { return atoms[a]; }).filter(function (x) { return !x.suppressed; });
    var byWeak = visible.slice().sort(function (a, b) {
      return (a.independentRate || 0) - (b.independentRate || 0) ||
        (a.avgRecall || 0) - (b.avgRecall || 0) ||
        (b.failedRate || 0) - (a.failedRate || 0) ||
        (a.atom < b.atom ? -1 : 1);
    });
    var byForgot = visible.filter(function (x) { return x.avgRecall != null; }).sort(function (a, b) {
      return (a.avgRecall - b.avgRecall) || (a.avgMastery - b.avgMastery) || (a.atom < b.atom ? -1 : 1);
    });
    var topForgot = byForgot.slice(0, 3).map(function (x) {
      return { atom: x.atom, name: x.name, students: x.students, avgRecall: x.avgRecall, avgMastery: x.avgMastery, dueCount: x.dueCount, independentRate: x.independentRate, topCause: x.topCause };
    });
    var suggestions = byWeak.slice(0, 3).map(function (x) {
      var advice = ADVICE[x.topCause] || DEFAULT_ADVICE;
      return {
        atom: x.atom, name: x.name, students: x.students,
        independentRate: x.independentRate, avgRecall: x.avgRecall, topCause: x.topCause,
        advice: advice,
        basis: "独立率 " + Math.round((x.independentRate || 0) * 100) + "% · 能想起 " + Math.round((x.avgRecall || 0) * 100) + "%" +
          (x.topCause ? (" · 主要错因：" + x.topCause) : "")
      };
    });

    var wrongKeys = Object.keys(wrongMap);
    var repeated = wrongKeys.filter(function (k) { return wrongMap[k] >= 2; }).length;
    return {
      generatedAt: now, minStudents: minStudents,
      nStudents: allStudentIds.length, nActive: Object.keys(activeIds).length,
      atoms: atoms, suppressedAtoms: suppressedAtoms,
      topForgot: topForgot, suggestions: suggestions,
      causes: classCauses, checks: classChecks,
      rates: {
        events: overall.total,
        independentRate: overall.total ? round(overall.independent / overall.total, 3) : null,
        hintedRate: overall.total ? round(overall.hinted / overall.total, 3) : null,
        revealedRate: overall.total ? round(overall.revealed / overall.total, 3) : null,
        failedRate: overall.total ? round(overall.failed / overall.total, 3) : null,
        repeatedErrorRate: wrongKeys.length ? round(repeated / wrongKeys.length, 3) : null
      }
    };
  }

  var api = {
    aggregate: aggregate, studentAtomState: studentAtomState,
    CAUSES: CAUSES, ADVICE: ADVICE,
    _internals: { round: round, normEvent: normEvent, nameOf: nameOf, validCausesOfState: validCausesOfState }
  };
  if (G) G.CoachStats = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
