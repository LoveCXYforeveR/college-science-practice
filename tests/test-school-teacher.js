/* 校级演示版 S2 · 教师端接口 / 权限 / 隐私回归（MemoryStore + school_core 真跑）
 * 覆盖：
 *   1. 教师邀请码登录 / 学生 token 不能调教师接口 / 未登录 401
 *   2. 班级：仅列本人班级、建班（仅高数 gs）、班级码轮换、跨教师 403
 *   3. 课程考点列表 + 布置任务（校验考点/数量；学生 session 可见任务）
 *   4. 聚合看板：只返回聚合；不含学生姓名/ID/原始事件/token；<5 人考点隐藏为样本不足
 *   5. 导出 md/csv：聚合文本，无个人明细；写审计
 *   6. 学生列表只给匿名身份；个人明细需学生授权（grant）→ 可看并写审计；撤销/过期/他人 403
 * 跑法：node tests/test-school-teacher.js
 */
"use strict";
const path = require("path");
const { createMemoryStore } = require(path.resolve(__dirname, "..", "server", "store_memory.js"));
const core = require(path.resolve(__dirname, "..", "server", "school_core.js"));

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra).slice(0, 420) : "")); }
}
const COURSE = { equiv_inf: { name: "等价无穷小替换" }, domain: { name: "函数定义域" }, lhopital: { name: "洛必达法则" } };
function call(store, method, p, body, token, query, now) {
  return core.handle(store, {
    method: method, path: p, body: body || {}, query: query || {},
    headers: token ? { authorization: "Bearer " + token } : {}
  }, { now: now || Date.now, courseAtoms: COURSE });
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

(async function main() {
  const store = createMemoryStore();
  await store.createTeacher({ id: "t1", name: "林老师", role: "teacher", inviteCode: "T1CODE" });
  await store.createTeacher({ id: "t2", name: "陈老师", role: "teacher", inviteCode: "T2CODE" });
  await store.createClass({ id: "c1", name: "高等数学 · 1 班", courseId: "gs", courseName: "高等数学", joinCode: "GS2026", teacherId: "t1" });

  console.log("\n=== 1. 教师登录与角色隔离 ===");
  let t1Token = "", t2Token = "";
  {
    const bad = await call(store, "POST", "/api/school/teacher/login", { inviteCode: "NOPE" });
    ok(bad.status === 401 && bad.body.code === "bad_invite", "错误邀请码 401", bad.body);
    const empty = await call(store, "POST", "/api/school/teacher/login", {});
    ok(empty.status === 400 && empty.body.code === "bad_invite", "空邀请码 400");
    const l1 = await call(store, "POST", "/api/school/teacher/login", { inviteCode: "t1code" });
    ok(l1.status === 200 && l1.body.ok && /^[a-f0-9]{64}$/.test(l1.body.data.token), "教师邀请码登录成功（大小写不敏感）");
    ok(l1.body.data.teacher.id === "t1" && l1.body.data.teacher.name === "林老师", "返回教师身份");
    t1Token = l1.body.data.token;
    const l2 = await call(store, "POST", "/api/school/teacher/login", { inviteCode: "T2CODE" });
    t2Token = l2.body.data.token;
    const noAuth = await call(store, "GET", "/api/school/teacher/classes");
    ok(noAuth.status === 401, "未登录教师端 401");
    const studentJoin = await call(store, "POST", "/api/school/join", { joinCode: "GS2026", nickname: "小明", consent: true });
    const stuToken = studentJoin.body.data.token;
    const asTeacher = await call(store, "GET", "/api/school/teacher/classes", {}, stuToken);
    ok(asTeacher.status === 401, "学生 token 不能调用教师接口", asTeacher.body);
    const fakeTeacher = await call(store, "GET", "/api/school/teacher/classes", {}, "deadbeef".repeat(8));
    ok(fakeTeacher.status === 401, "伪造教师 token 401");
  }

  console.log("\n=== 2. 班级管理（本人 / 建班 / 轮换码 / 跨教师） ===");
  let newClassId = "", newJoinCode = "";
  {
    const list1 = await call(store, "GET", "/api/school/teacher/classes", {}, t1Token);
    ok(list1.status === 200 && list1.body.data.classes.length === 1 && list1.body.data.classes[0].id === "c1", "教师只看到自己的班级");
    ok(list1.body.data.classes[0].studentCount === 1 && list1.body.data.classes[0].joinCode === "GS2026", "返回人数与班级码");
    const list2 = await call(store, "GET", "/api/school/teacher/classes", {}, t2Token);
    ok(list2.status === 200 && list2.body.data.classes.length === 0, "另一教师看不到别人的班级");
    const wrongCourse = await call(store, "POST", "/api/school/teacher/classes", { name: "线代班", courseId: "la" }, t1Token);
    ok(wrongCourse.status === 400 && wrongCourse.body.code === "course_not_supported", "首版仅开放高数 gs", wrongCourse.body);
    const badName = await call(store, "POST", "/api/school/teacher/classes", { name: "  ", courseId: "gs" }, t1Token);
    ok(badName.status === 400 && badName.body.code === "bad_class_name", "空班级名拒绝");
    const mk = await call(store, "POST", "/api/school/teacher/classes", { name: "<b>高数 2 班</b>", courseId: "gs", term: "2026 秋" }, t1Token);
    ok(mk.status === 200 && mk.body.data.class.id && /^[A-Z0-9]{4,16}$/.test(mk.body.data.class.joinCode), "新建班级生成班级码", mk.body);
    newClassId = mk.body.data.class.id; newJoinCode = mk.body.data.class.joinCode;
    ok(mk.body.data.class.name.indexOf("<b>") < 0 && mk.body.data.class.courseName === "高等数学", "班级名去标签、课程固定高数");
    const cross = await call(store, "GET", "/api/school/teacher/classes/" + newClassId + "/dashboard", {}, t2Token);
    ok(cross.status === 403 && cross.body.code === "forbidden", "跨教师访问班级 403", cross.body);
    const crossRot = await call(store, "POST", "/api/school/teacher/classes/" + newClassId + "/rotate-code", {}, t2Token);
    ok(crossRot.status === 403, "跨教师轮换班级码 403");
    const rot = await call(store, "POST", "/api/school/teacher/classes/" + newClassId + "/rotate-code", {}, t1Token);
    ok(rot.status === 200 && rot.body.data.joinCode && rot.body.data.joinCode !== newJoinCode, "轮换班级码生效", rot.body.data);
    ok((await store.findClassByJoinCode(newJoinCode)) === null, "旧班级码失效");
    const newCode = rot.body.data.joinCode;
    const jOld = await call(store, "POST", "/api/school/join", { joinCode: newJoinCode, nickname: "甲", consent: true });
    ok(jOld.status === 404, "用旧班级码无法入班");
    const jNew = await call(store, "POST", "/api/school/join", { joinCode: newCode, nickname: "甲", consent: true });
    ok(jNew.status === 200, "用新班级码可入班");
    newJoinCode = newCode;
  }

  console.log("\n=== 3. 课程考点 + 布置任务 + 学生可见 ===");
  {
    const atoms = await call(store, "GET", "/api/school/teacher/course-atoms", {}, t1Token);
    ok(atoms.status === 200 && atoms.body.data.atoms.length === 3 && atoms.body.data.atoms.some(a => a.id === "equiv_inf" && a.name === "等价无穷小替换"), "课程考点列表（带名称）", atoms.body);
    const noAuthAtoms = await call(store, "GET", "/api/school/teacher/course-atoms");
    ok(noAuthAtoms.status === 401, "未登录不能取考点列表");
    const badAtom = await call(store, "POST", "/api/school/teacher/classes/c1/assignments", { title: "越界任务", atomIds: ["not_in_course"] }, t1Token);
    ok(badAtom.status === 400 && badAtom.body.code === "bad_atom", "考点不在课程包内拒绝", badAtom.body);
    const empty = await call(store, "POST", "/api/school/teacher/classes/c1/assignments", { title: "空任务", atomIds: [] }, t1Token);
    ok(empty.status === 400 && empty.body.code === "bad_atom", "空考点拒绝");
    const tooMany = await call(store, "POST", "/api/school/teacher/classes/c1/assignments", { title: "太多", atomIds: ["equiv_inf", "equiv_inf", "domain", "lhopital", "equiv_inf", "domain", "lhopital", "equiv_inf", "domain"] }, t1Token);
    ok(tooMany.status === 400, "超过 8 个考点（去重前）拒绝", tooMany.body);
    const good = await call(store, "POST", "/api/school/teacher/classes/c1/assignments", { title: "极限小练", atomIds: ["equiv_inf", "equiv_inf", "domain"] }, t1Token);
    ok(good.status === 200 && good.body.data.assignment.atomIds.length === 2, "布置任务成功且考点去重", good.body.data);
    const stu = await call(store, "POST", "/api/school/join", { joinCode: "GS2026", nickname: "看任务", consent: true });
    const sess = await call(store, "GET", "/api/school/session", {}, stu.body.data.token);
    ok(sess.status === 200 && sess.body.data.assignments.length === 1 && sess.body.data.assignments[0].title === "极限小练", "学生 session 能看到老师布置的任务", sess.body.data.assignments);
    const crossAsg = await call(store, "POST", "/api/school/teacher/classes/c1/assignments", { title: "跨班", atomIds: ["equiv_inf"] }, t2Token);
    ok(crossAsg.status === 403, "跨教师布置任务 403");
  }

  console.log("\n=== 4. 聚合看板：数据正确 + 无个人明细 + 样本保护 ===");
  let dash = null;
  const studentInfo = [];
  {
    /* 清掉前面两个测试学生的影响？保留（已有学生 3 人但事件少）；新建 5 个有数据学生用于 equiv_inf，其中 4 个有 lhopital */
    const base = Date.now();
    for (let i = 1; i <= 5; i++) {
      const j = await call(store, "POST", "/api/school/join", { joinCode: "GS2026", nickname: "同学" + i + "号", consent: true });
      const tok = j.body.data.token;
      const sid = j.body.data.studentId;
      studentInfo.push({ token: tok, sid: sid, anon: j.body.data.anonCode, name: "同学" + i + "号" });
      const evs = [
        { eid: "c1-s" + i + "-a", at: base - 50000 + i * 100, code: "B_gs_limit", num: 101, ok: true, qid: "q101", atom: "equiv_inf", deviceId: "d" + i },
        { eid: "c1-s" + i + "-b", at: base - 40000 + i * 100, code: "B_gs_limit", num: 102, ok: i % 2 === 0, qid: "q102", atom: "equiv_inf", deviceId: "d" + i,
          coach: i === 3 ? { h: 1, r: false } : null }
      ];
      if (i <= 4) evs.push({ eid: "c1-s" + i + "-c", at: base - 30000 + i * 100, code: "B_gs_limit", num: 301, ok: true, qid: "q301", atom: "lhopital", deviceId: "d" + i });
      const sync = await call(store, "POST", "/api/school/sync", {
        baseRev: 0, deviceId: "d" + i, events: evs,
        state: { rev: 1, doc: { teachingProgress: { ["photo:x" + i]: { atom: "equiv_inf", status: i <= 4 ? "passed" : "failed", cause: i <= 3 ? "concept" : "execution" } } } }
      }, tok);
      if (sync.status !== 200) throw new Error("sync failed " + JSON.stringify(sync.body));
    }
    const d = await call(store, "GET", "/api/school/teacher/classes/c1/dashboard", {}, t1Token);
    ok(d.status === 200 && d.body.ok, "教师看板 200");
    dash = d.body.data;
    ok(dash.class.name === "高等数学 · 1 班" && dash.class.joinCode === "GS2026" && dash.class.courseName === "高等数学", "看板带班级信息");
    ok(dash.nStudents === 7 && dash.nActive === 5, "在册 7 人 / 有数据 5 人", { s: dash.nStudents, a: dash.nActive });
    const a = dash.atoms.equiv_inf;
    ok(a && !a.suppressed && a.students === 5 && a.independentRate === 0.7 && a.hintedRate === 0.1 && a.failedRate === 0.2, "equiv_inf 聚合正确（7 独立 / 1 提示后 / 2 错）", a && { i: a.independentRate, h: a.hintedRate, f: a.failedRate });
    ok(a.checkAttempts === 5 && a.checkPassRate === 0.8 && a.topCause === "concept", "equiv_inf 检验通过 4/5、主错因 concept", { att: a.checkAttempts, pr: a.checkPassRate, tc: a.topCause });
    ok(dash.atoms.lhopital && dash.atoms.lhopital.suppressed === true, "lhopital 仅 4 人 → 样本不足隐藏", dash.atoms.lhopital);
    ok(dash.suppressedAtoms.indexOf("lhopital") >= 0, "suppressedAtoms 含 lhopital");
    ok(Array.isArray(dash.topForgot) && dash.topForgot.every(x => x.students >= 5), "topForgot 只含 ≥5 人考点");
    ok(dash.topForgot.some(x => x.atom === "equiv_inf"), "topForgot 含 equiv_inf");
    ok(Array.isArray(dash.suggestions) && dash.suggestions.length >= 1 && dash.suggestions[0].advice, "讲评建议（规则草稿）存在", dash.suggestions);
    ok(dash.rates && dash.rates.events > 0 && typeof dash.rates.independentRate === "number", "整体聚合率存在", dash.rates);
    ok(dash.checks.attempts === 5 && dash.checks.passRate === 0.8, "班级检验聚合正确", dash.checks);
    ok(dash.causes.concept === 3 && dash.causes.execution === 2, "班级错因分布正确", dash.causes);

    const dashJson = JSON.stringify(dash);
    ok(dashJson.indexOf("同学") < 0 && dashJson.indexOf("小明") < 0 && dashJson.indexOf("看任务") < 0, "看板不含任何学生昵称/姓名");
    ok(!/"events"\s*:\s*\[/.test(dashJson) && !/"code"\s*:/.test(dashJson) && !/"qid"\s*:/.test(dashJson), "看板不含原始事件（卷码/题号/qid）");
    ok(studentInfo.every(s => dashJson.indexOf(s.sid) < 0 && dashJson.indexOf(s.token) < 0), "看板不含学生 ID / token");
    ok(dashJson.indexOf("displayName") < 0, "看板不含 displayName 字段");
  }

  console.log("\n=== 5. 导出（聚合、无个人）与审计 ===");
  {
    const md = await call(store, "GET", "/api/school/teacher/classes/c1/export", {}, t1Token, { format: "md" });
    ok(md.status === 200 && md.body.data.format === "md" && /^# 班级聚合学情报告/.test(md.body.data.text), "导出 Markdown 成功");
    const mdTxt = md.body.data.text;
    ok(/样本不足|不含学生姓名/.test(mdTxt) && /等价无穷小替换/.test(mdTxt), "Markdown 含聚合格局与声明");
    ok(mdTxt.indexOf("同学") < 0 && mdTxt.indexOf("小明") < 0 && mdTxt.indexOf("q101") < 0, "Markdown 不含学生昵称/原始题号");
    const csv = await call(store, "GET", "/api/school/teacher/classes/c1/export", {}, t1Token, { format: "csv" });
    ok(csv.status === 200 && csv.body.data.format === "csv" && /考点ID,考点名/.test(csv.body.data.text), "导出 CSV 成功");
    ok(csv.body.data.text.indexOf("等价无穷小替换") >= 0 && csv.body.data.text.indexOf("同学") < 0, "CSV 只含聚合字段");
    const stuExp = await call(store, "GET", "/api/school/teacher/classes/c1/export", {}, studentInfo[0].token);
    ok(stuExp.status === 401, "学生 token 不能导出班级报告");
  }

  console.log("\n=== 6. 学生列表 / L2 授权报告 ===");
  let grantId = "";
  {
    const list = await call(store, "GET", "/api/school/teacher/classes/c1/students", {}, t1Token);
    ok(list.status === 200 && list.body.data.count === 7 && list.body.data.students.every(s => s.anonCode && !s.events), "学生列表只含匿名身份/授权状态", list.body.data && list.body.data.count);
    ok(list.body.data.students.every(s => s.authorized === false), "默认未授权");
    ok(JSON.stringify(list.body.data).indexOf("qid") < 0, "学生列表不含作答事件");

    const target = studentInfo[0];
    const noGrant = await call(store, "GET", "/api/school/teacher/classes/c1/students/" + target.anon + "/report", {}, t1Token);
    ok(noGrant.status === 403 && noGrant.body.code === "no_grant", "未授权查看个人明细 403", noGrant.body);
    const badScope = await call(store, "POST", "/api/school/grant", { scope: "everything" }, target.token);
    ok(badScope.status === 400 && badScope.body.code === "bad_scope", "非法授权范围拒绝");
    const badExp = await call(store, "POST", "/api/school/grant", { expiresAt: Date.now() - 1000 }, target.token);
    ok(badExp.status === 400 && badExp.body.code === "bad_expires", "过期时间不合法拒绝");
    const g = await call(store, "POST", "/api/school/grant", { scope: "report" }, target.token);
    ok(g.status === 200 && g.body.data.grantId, "学生授权成功", g.body.data);
    grantId = g.body.data.grantId;
    const list2 = await call(store, "GET", "/api/school/teacher/classes/c1/students", {}, t1Token);
    const meRow = list2.body.data.students.filter(s => s.anonCode === target.anon)[0];
    ok(meRow && meRow.authorized === true, "授权后学生列表标 authorized=true");

    const rep = await call(store, "GET", "/api/school/teacher/classes/c1/students/" + target.anon + "/report", {}, t1Token);
    ok(rep.status === 200 && rep.body.data.authorized === true && rep.body.data.student.anonCode === target.anon, "授权后教师可看个人报告", rep.body);
    ok(rep.body.data.report && rep.body.data.report.atoms && rep.body.data.report.atoms.equiv_inf, "个人报告含该生考点聚合");
    const other = studentInfo[1];
    const otherNo = await call(store, "GET", "/api/school/teacher/classes/c1/students/" + other.anon + "/report", {}, t1Token);
    ok(otherNo.status === 403, "未授权的另一学生 403");
    const t2Rep = await call(store, "GET", "/api/school/teacher/classes/c1/students/" + target.anon + "/report", {}, t2Token);
    ok(t2Rep.status === 403, "非本班教师不能看报告");
    const audits = await store.listAudits();
    ok(audits.some(a => a.action === "view_student_report" && a.target === target.anon), "查看个人报告写入审计", audits.filter(a => a.action === "view_student_report").length);
    ok(audits.some(a => a.action === "view_dashboard") && audits.some(a => a.action === "export_report") && audits.some(a => a.action === "assignment_create") && audits.some(a => a.action === "grant_create"), "看板/导出/布置/授权均有审计");

    /* 跨学生撤销：学生 B 不能撤销 A 的授权 */
    const crossRev = await call(store, "DELETE", "/api/school/grant/" + grantId, {}, other.token);
    ok(crossRev.status === 404, "他人不能撤销我的授权");
    const rev = await call(store, "DELETE", "/api/school/grant/" + grantId, {}, target.token);
    ok(rev.status === 200 && rev.body.data.revoked === true, "学生撤销授权成功");
    const afterRev = await call(store, "GET", "/api/school/teacher/classes/c1/students/" + target.anon + "/report", {}, t1Token);
    ok(afterRev.status === 403 && afterRev.body.code === "no_grant", "撤销后再次查看 403");

    /* 过期授权 */
    const g2 = await call(store, "POST", "/api/school/grant", { expiresAt: Date.now() + 180 }, target.token);
    ok(g2.status === 200, "创建短时授权");
    await sleep(260);
    const expired = await call(store, "GET", "/api/school/teacher/classes/c1/students/" + target.anon + "/report", {}, t1Token);
    ok(expired.status === 403 && expired.body.code === "no_grant", "过期授权自动失效 403", expired.body);
  }

  console.log("\n" + (fail === 0 ? "✓ 教师端接口/隐私回归全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败（通过 " + pass + "）"));
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });
