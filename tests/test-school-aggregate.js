/* 校级演示版 S2 · 学情聚合纯函数回归（school_stats.js）
 * 覆盖：
 *   1. 与 CoachKT.fit/predict 口径一致性（三态/BKT/遗忘/streak/level/due）
 *   2. 班级聚合：独立率/提示后/看答案/答错率、平均掌握/能想起、检验通过率、错因分布、topForgot、建议
 *   3. 隐私/样本保护：有数据学生 <5 的考点整体隐藏（suppressed），不进入 topForgot/建议
 *   4. 课程包过滤（非本课程考点不计入）；重复错率口径（学生+题 去重，错≥2 占比）
 *   5. 空数据/确定性
 * 跑法：node tests/test-school-aggregate.js
 */
"use strict";
const path = require("path");
const ROOT = path.resolve(__dirname, "..");
const KT = require(path.join(ROOT, "kt_model.js"));
const stats = require(path.join(ROOT, "school_stats.js"));

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra).slice(0, 400) : "")); }
}
const DAY = 86400000;
const NOW = DAY * 10;

/* 事件：code 统一 B_gs_limit，num 通过 numOfAtom 区分考点（为了让 CoachKT.fit 也能映射） */
const ATOM_NUM = { equiv_inf: 101, domain: 201, lhopital: 301, det_calc: 401 };
function ev(atom, num, day, okv, coach) {
  return { studentId: arguments[5] || "", at: day * DAY, code: "B_gs_limit", num: num, ok: okv, qid: "q" + num + "-" + arguments[5], coach: coach || null, atom: atom };
}
function e(sid, atom, day, okv, coach, qid) {
  const num = ATOM_NUM[atom];
  return { studentId: sid, at: day * DAY, code: "B_gs_limit", num: num, ok: okv, qid: qid || ("q" + num), coach: coach || null, atom: atom };
}

/* 生成夹具 */
const students = [{ id: "s1" }, { id: "s2" }, { id: "s3" }, { id: "s4" }, { id: "s5" }];
const events = [
  /* equiv_inf：5 人 10 条 → independent 6, hinted 2, revealed 1, failed 1 */
  e("s1", "equiv_inf", 1, true), e("s1", "equiv_inf", 5, true),
  e("s2", "equiv_inf", 1, true), e("s2", "equiv_inf", 5, true, { h: 1, r: false }),
  e("s3", "equiv_inf", 2, true), e("s3", "equiv_inf", 6, false, null, "q301-bad"),
  e("s4", "equiv_inf", 2, true), e("s4", "equiv_inf", 6, true, { h: 0, r: true }),
  e("s5", "equiv_inf", 3, true, { h: 2, r: false }), e("s5", "equiv_inf", 7, true),
  /* domain：5 人 6 条全失败（s1 同一题 d1 错两次 → 重复错） */
  e("s1", "domain", 1, false, null, "d1"), e("s1", "domain", 2, false, null, "d1"),
  e("s2", "domain", 1, false, null, "d2"),
  e("s3", "domain", 1, false, null, "d3"),
  e("s4", "domain", 1, false, null, "d4"),
  e("s5", "domain", 1, false, null, "d5"),
  /* lhopital：只有 4 人 → 样本不足隐藏 */
  e("s1", "lhopital", 1, true), e("s2", "lhopital", 1, true), e("s3", "lhopital", 1, false), e("s4", "lhopital", 1, true),
  /* det_calc：不在高数课程包 → 过滤 */
  e("s1", "det_calc", 1, true), e("s2", "det_calc", 1, true), e("s3", "det_calc", 1, true), e("s4", "det_calc", 1, true), e("s5", "det_calc", 1, false)
];
const stateDocs = {
  s1: { teachingProgress: { "photo:p1": { atom: "equiv_inf", status: "passed", cause: "concept" } } },
  s2: { teachingProgress: { "photo:p2": { atom: "equiv_inf", status: "passed", cause: "concept" } } },
  s3: { teachingProgress: { "photo:p3": { atom: "equiv_inf", status: "failed", cause: "execution" } } },
  s4: { teachingProgress: { "photo:p4": { atom: "equiv_inf", status: "failed", cause: "execution" }, "photo:p4b": { atom: "domain", status: "testing", cause: "reading" } } },
  s5: { teachingProgress: { "photo:p5": { atom: "equiv_inf", status: "passed", cause: "concept" }, "other:x": { atom: "other_unmapped", status: "failed", cause: "method" } } }
};
const COURSE = {
  equiv_inf: { name: "等价无穷小替换" }, domain: { name: "函数定义域" },
  lhopital: { name: "洛必达法则" }
};

console.log("\n=== 1. 与 CoachKT.fit/predict 口径一致 ===");
{
  /* 设置全局 Q_ATOM 让 CoachKT.fit 能按 code-num 映射 atom */
  global.Q_ATOM = {};
  Object.keys(ATOM_NUM).forEach(a => {
    for (let n = 1; n <= 9; n++) global.Q_ATOM["B_gs_limit-" + ATOM_NUM[a]] = a;
  });
  /* 注意：qid 不同不影响 atomOfEvent；num 固定为 ATOM_NUM */
  const s1Events = events.filter(x => x.studentId === "s1" && x.atom === "equiv_inf");
  const mine = stats.studentAtomState(s1Events, "equiv_inf", NOW);
  /* 给 CoachKT 的事件不带 studentId/atom（它靠 Q_ATOM 解析），coach 字段一致 */
  const ktEvents = s1Events.map(x => ({ at: x.at, code: x.code, num: x.num, ok: x.ok, coach: x.coach, qid: x.qid }));
  const fit = KT.fit(ktEvents);
  const kp = KT.predict(fit, "equiv_inf", NOW);
  ok(!!mine && !!kp, "两边都能算出状态");
  ok(stats._internals.round(mine.pMastered, 3) === kp.pMastered, "pMastered 与 CoachKT 一致（同口径，取 3 位后相等）", { mine: mine.pMastered, kt: kp.pMastered });
  ok(stats._internals.round(mine.pRecall, 3) === kp.pRecall, "pRecall 与 CoachKT 一致（同口径，取 3 位后相等）", { mine: mine.pRecall, kt: kp.pRecall });
  ok(mine.streak === kp.streak && mine.level === kp.level && mine.due === kp.due && mine.nextReviewAt === kp.nextReviewAt, "streak/level/due/nextReviewAt 一致", { mine, kp });
  ok(stats.studentAtomState([], "equiv_inf", NOW) === null, "无事件返回 null");
}

console.log("\n=== 2. 班级聚合指标 ===");
const agg = stats.aggregate({ students, events, stateDocs, courseAtoms: COURSE, now: NOW, minStudents: 5 });
{
  ok(agg.nStudents === 5 && agg.nActive === 5, "nStudents=5 / nActive=5（det_calc 被课程包过滤）", { s: agg.nStudents, a: agg.nActive });
  ok(!agg.atoms.det_calc, "非本课程考点不进入统计");
  const a = agg.atoms.equiv_inf;
  ok(a && !a.suppressed && a.students === 5 && a.events === 10, "equiv_inf：5 人 10 条事件", a && { s: a.students, e: a.events });
  ok(a.counts.independent === 6 && a.counts.hinted === 2 && a.counts.revealed === 1 && a.counts.failed === 1, "四类事件计数正确（6/2/1/1）", a.counts);
  ok(a.independentRate === 0.6 && a.hintedRate === 0.2 && a.revealedRate === 0.1 && a.failedRate === 0.1, "四类比例正确", { i: a.independentRate, h: a.hintedRate, r: a.revealedRate, f: a.failedRate });
  ok(a.checkAttempts === 5 && a.checkPassRate === 0.6, "检验通过率 3/5=0.6（testing 不计入）", { att: a.checkAttempts, pass: a.checkPassRate });
  ok(a.topCauses.concept === 3 && a.topCauses.execution === 2 && a.topCause === "concept", "错因分布与主要错因", a.topCauses);
  ok(a.avgMastery > 0 && a.avgMastery <= 1 && a.avgRecall > 0 && a.avgRecall <= 1 && a.dueCount >= 0, "平均掌握/能想起/待复习人数在合理范围", { m: a.avgMastery, r: a.avgRecall, due: a.dueCount });
  ok(a.name === "等价无穷小替换", "考点使用课程包名称");

  const d = agg.atoms.domain;
  ok(d && d.students === 5 && d.events === 6 && d.failedRate === 1 && d.independentRate === 0, "domain：5 人 6 条全失败", d && { e: d.events, f: d.failedRate, i: d.independentRate });

  ok(agg.causes.concept === 3 && agg.causes.execution === 2 && agg.causes.reading === 1 && agg.causes.method === 1 && agg.causes.knowledge === 0, "班级错因分布（含其他考点/未映射）", agg.causes);
  ok(agg.checks.attempts === 6 && agg.checks.passed === 3 && agg.checks.failed === 3 && agg.checks.passRate === 0.5, "班级检验通过率 3/6（含其他考点、testing 不计）", agg.checks);
  ok(agg.rates.events === 20, "整体事件 20（含课程内样本不足考点，不含 det_calc）", agg.rates.events);
  ok(agg.rates.independentRate === 0.45, "整体独立率 9/20=0.45", agg.rates.independentRate);
  ok(agg.rates.repeatedErrorRate === 0.143, "重复错率 1/7≈0.143（s1 domain d1 错两次）", agg.rates.repeatedErrorRate);
}

console.log("\n=== 3. 样本保护（<5 人） ===");
{
  ok(agg.atoms.lhopital && agg.atoms.lhopital.suppressed === true && agg.atoms.lhopital.students === 4, "lhopital 4 人 → suppressed 且不给指标", agg.atoms.lhopital);
  ok(!agg.atoms.lhopital.independentRate && !agg.atoms.lhopital.avgMastery, "suppressed 考点无掌握/独立率泄漏");
  ok(agg.suppressedAtoms.indexOf("lhopital") >= 0 && agg.suppressedAtoms.indexOf("equiv_inf") < 0, "suppressedAtoms 列表正确");
  ok(agg.topForgot.every(x => x.students >= 5 && x.atom !== "lhopital"), "topForgot 不含样本不足考点", agg.topForgot.map(x => x.atom));
  ok(agg.suggestions.every(x => x.students >= 5 && x.atom !== "lhopital"), "讲评建议不含样本不足考点", agg.suggestions.map(x => x.atom));
  ok(agg.topForgot.length <= 3 && agg.suggestions.length <= 3, "topForgot/建议最多 3 条");
  ok(agg.topForgot[0] && agg.topForgot[0].atom === "domain", "最可能忘：domain 排第一（全错且更早）", agg.topForgot.map(x => [x.atom, x.avgRecall]));
  ok(agg.suggestions[0] && agg.suggestions[0].atom === "domain" && /^建议/.test(agg.suggestions[0].advice) && /审题|计算|方法|概念|重讲/.test(agg.suggestions[0].advice), "最弱考点建议：domain 排第一且按错因给具体建议", agg.suggestions[0]);
  ok(agg.suggestions.every(x => x.basis && /独立率/.test(x.basis)), "每条建议带依据说明");
}

console.log("\n=== 4. 空数据 / 过滤 / 确定性 ===");
{
  const empty = stats.aggregate({ students: [], events: [], stateDocs: {}, courseAtoms: COURSE, now: NOW });
  ok(empty.nStudents === 0 && Object.keys(empty.atoms).length === 0 && empty.topForgot.length === 0 && empty.suggestions.length === 0, "空数据不报错、不编结果");
  ok(empty.rates.independentRate === null && empty.rates.repeatedErrorRate === null && empty.checks.passRate === null, "空数据指标为 null（样本不足）");
  const agg2 = stats.aggregate({ students, events, stateDocs, courseAtoms: COURSE, now: NOW, minStudents: 5 });
  ok(JSON.stringify(agg) === JSON.stringify(agg2), "同输入同 now → 结果确定可复现");
  const agg4 = stats.aggregate({ students, events, stateDocs, courseAtoms: COURSE, now: NOW, minStudents: 4 });
  ok(!agg4.atoms.lhopital.suppressed && agg4.atoms.lhopital.students === 4, "minStudents 可配置（4 → 显示 lhopital）");
  const filtered = stats.aggregate({ students, events, stateDocs, courseAtoms: COURSE, now: NOW });
  ok(!JSON.stringify(filtered).includes("s1") && !JSON.stringify(filtered).includes("displayName"), "聚合结果不含学生 ID / 姓名", Object.keys(filtered));
}

console.log("\n" + (fail === 0 ? "✓ 学情聚合回归全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败（通过 " + pass + "）"));
process.exitCode = fail ? 1 : 0;
