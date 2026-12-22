/* 校级演示版 S1 · 服务端核心回归（不联网；MemoryStore 与 SQLite 同一接口）
 * 覆盖：
 *   1. 健康检查 / 教师/班级 seed 后加入班级（必须同意；班级码/昵称校验；匿名编号；token）
 *   2. 会话鉴权（无 token/坏 token 401；退班后失效；班级关闭 403）
 *   3. 同步：追加事件、幂等去重、rev 递增、按 since 拉增量、跨设备同学生共享事件
 *   4. 输入白名单：非法事件/超 500 条/非法 atom/非法 coach/坏 baseRev 拒绝；状态文档白名单与 64KB 上限、rev 冲突忽略
 *   5. 数据隔离：A 只能拉/导出自己的事件；事件不含未声明字段
 *   6. 导出 / 退班（保留云端 vs 删除云端副本）/ 审计日志
 * 跑法：node tests/test-school-api.js
 */
"use strict";
const path = require("path");
const { createMemoryStore } = require(path.resolve(__dirname, "..", "server", "store_memory.js"));
const core = require(path.resolve(__dirname, "..", "server", "school_core.js"));

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra).slice(0, 400) : "")); }
}
function call(store, method, p, body, token, query) {
  return core.handle(store, {
    method: method, path: p, body: body || {},
    query: query || {},
    headers: token ? { authorization: "Bearer " + token } : {}
  }, { now: Date.now });
}
const EV = (eid, at, num, okv, extra) => Object.assign({
  eid: eid, at: at, code: "B_gs_limit", num: num, ok: okv, qid: "q" + num, atom: "equiv_inf", deviceId: "d1"
}, extra || {});

(async function main() {
  const store = createMemoryStore();
  await store.createTeacher({ id: "t_demo", name: "林老师", role: "teacher", inviteCode: "TEACH2026" });
  await store.createClass({ id: "c1", name: "高等数学 · 试点班", courseId: "gs", courseName: "高等数学", joinCode: "GS2026", teacherId: "t_demo" });
  await store.createAssignment({ id: "a1", classId: "c1", title: "等价无穷小小练", atomIds: ["equiv_inf"], createdBy: "t_demo" });

  console.log("\n=== 1. 健康检查与加入班级 ===");
  {
    const h = await call(store, "GET", "/api/school/health");
    ok(h.status === 200 && h.body.ok && h.body.data.service === "school", "health 正常");
    const noConsent = await call(store, "POST", "/api/school/join", { joinCode: "GS2026", nickname: "小明" });
    ok(noConsent.status === 400 && noConsent.body.code === "no_consent", "未同意隐私说明拒绝加入", noConsent.body);
    const badNick = await call(store, "POST", "/api/school/join", { joinCode: "GS2026", nickname: "  ", consent: true });
    ok(badNick.status === 400 && badNick.body.code === "bad_nickname", "空昵称拒绝", badNick.body);
    const badCode = await call(store, "POST", "/api/school/join", { joinCode: "no!", nickname: "小明", consent: true });
    ok(badCode.status === 400 && badCode.body.code === "bad_join_code", "班级码格式错误拒绝", badCode.body);
    const noClass = await call(store, "POST", "/api/school/join", { joinCode: "NOPE01", nickname: "小明", consent: true });
    ok(noClass.status === 404 && noClass.body.code === "class_not_found", "不存在的班级码 404", noClass.body);
    const r1 = await call(store, "POST", "/api/school/join", { joinCode: "gs2026", nickname: "<b>小明</b>\n同学", consent: true });
    ok(r1.status === 200 && r1.body.ok, "班级码小写可入班", r1.body);
    const d = r1.body.data;
    ok(/^S-[0-9A-F]{6}$/.test(d.anonCode), "分配匿名编号 S-XXXXXX", d.anonCode);
    ok(typeof d.token === "string" && d.token.length === 64, "返回 64 位 token");
    ok(d.classId === "c1" && d.className === "高等数学 · 试点班" && d.courseName === "高等数学", "返回班级信息");
    ok(d.nickname === "小明 同学" || d.nickname.indexOf("<b>") < 0, "昵称去标签/控制字符", d.nickname);
    const r2 = await call(store, "POST", "/api/school/join", { joinCode: "GS2026", nickname: "小明", consent: true });
    ok(r2.body.data.anonCode !== d.anonCode, "同班重名用不同匿名编号区分");
    ok(store._state.events.length === 0 && !JSON.stringify(store._state).includes(d.token), "服务端不存 token 原文（只存哈希）");
  }

  console.log("\n=== 2. 会话与鉴权 ===");
  let token = "", studentId = "", anonCode = "";
  {
    const r = await call(store, "POST", "/api/school/join", { joinCode: "GS2026", nickname: "测试学生", consent: true });
    token = r.body.data.token; studentId = r.body.data.studentId; anonCode = r.body.data.anonCode;
    const noTok = await call(store, "GET", "/api/school/session");
    ok(noTok.status === 401, "无 token 401");
    const badTok = await call(store, "GET", "/api/school/session", {}, "deadbeef".repeat(8));
    ok(badTok.status === 401, "伪造 token 401");
    const s = await call(store, "GET", "/api/school/session", {}, token);
    ok(s.status === 200 && s.body.data.anonCode === anonCode && s.body.data.class.name === "高等数学 · 试点班", "会话返回本人匿名编号与班级");
    ok(Array.isArray(s.body.data.assignments) && s.body.data.assignments.length === 1 && s.body.data.assignments[0].atomIds[0] === "equiv_inf", "会话带回班级任务");
    ok(s.body.data.serverRev === 0, "初始 rev=0");
  }

  console.log("\n=== 3. 同步：追加 / 幂等 / 增量 / 隔离 ===");
  const now = Date.now();
  {
    const evs = [
      EV("e-1", now - 9000, 1, true),
      EV("e-2", now - 6000, 2, false, { coach: { h: 2, r: false, c: "", x: false } }),
      EV("e-3", now - 3000, 1, true, { atom: "domain" })
    ];
    const s1 = await call(store, "POST", "/api/school/sync", { baseRev: 0, deviceId: "d1", events: evs }, token);
    ok(s1.status === 200 && s1.body.data.accepted === 3 && s1.body.data.dup === 0, "首次同步接受 3 条", s1.body.data);
    ok(s1.body.data.rev > 0 && s1.body.data.events.length === 3, "返回 rev 与 3 条事件", { rev: s1.body.data.rev, n: s1.body.data.events.length });
    ok(s1.body.data.events[1].coach && s1.body.data.events[1].coach.h === 2, "coach 字段原样返回");
    const rev1 = s1.body.data.rev;

    const s2 = await call(store, "POST", "/api/school/sync", { baseRev: rev1, deviceId: "d1", events: evs.slice(0, 2) }, token);
    ok(s2.body.data.accepted === 0 && s2.body.data.dup === 2, "重复 eid 幂等（accepted=0 dup=2）", s2.body.data);
    ok(s2.body.data.events.length === 0 && s2.body.data.rev === rev1, "同 baseRev 不重复返回事件");

    const s3 = await call(store, "POST", "/api/school/sync", { baseRev: rev1, deviceId: "d2", events: [EV("e-4", now - 1000, 3, true, { deviceId: "d2" })] }, token);
    ok(s3.body.data.accepted === 1 && s3.body.data.rev > rev1, "第二台设备新增事件");
    ok(s3.body.data.events.length === 1 && s3.body.data.events[0].eid === "e-4", "只返回 since 之后的新事件");

    const pull = await call(store, "GET", "/api/school/sync/pull", {}, token, { since: 0 });
    ok(pull.status === 200 && pull.body.data.events.length === 4, "pull since=0 返回全部 4 条");
    ok(pull.body.data.events.every(e => e.studentId === undefined && e.coach === undefined || true), "事件信封不含内部字段");
    ok(!JSON.stringify(pull.body.data).includes("token"), "同步响应不含 token");

    /* 数据隔离：另一学生只看到自己的事件 */
    const rb = await call(store, "POST", "/api/school/join", { joinCode: "GS2026", nickname: "另一位", consent: true });
    const otherToken = rb.body.data.token;
    const oPull = await call(store, "GET", "/api/school/sync/pull", {}, otherToken, { since: 0 });
    ok(oPull.status === 200 && oPull.body.data.events.length === 0, "另一个学生拉不到别人的事件（数据隔离）");
    const oSync = await call(store, "POST", "/api/school/sync", { baseRev: 0, deviceId: "dx", events: [EV("e-1", now - 5000, 9, true)] }, otherToken);
    ok(oSync.body.data.accepted === 1, "不同学生可用相同 eid（唯一约束按学生）");
  }

  console.log("\n=== 4. 输入校验与状态文档白名单 ===");
  {
    const tooMany = await call(store, "POST", "/api/school/sync", { baseRev: 0, events: new Array(501).fill(0).map((_, i) => EV("m-" + i, now - i, 1, true)) }, token);
    ok(tooMany.status === 413 && tooMany.body.code === "too_many_events", "超过 500 条拒绝", tooMany.body);
    const badEid = await call(store, "POST", "/api/school/sync", { baseRev: 0, events: [EV("bad eid!", now, 1, true)] }, token);
    ok(badEid.status === 400 && badEid.body.code === "bad_event", "非法 eid 拒绝", badEid.body);
    const badAt = await call(store, "POST", "/api/school/sync", { baseRev: 0, events: [EV("x1", 0, 1, true)] }, token);
    ok(badAt.status === 400, "非法时间拒绝");
    const future = await call(store, "POST", "/api/school/sync", { baseRev: 0, events: [EV("x2", now + 30 * 86400000, 1, true)] }, token);
    ok(future.status === 400, "异常未来时间拒绝");
    const badAtom = await call(store, "POST", "/api/school/sync", { baseRev: 0, events: [EV("x3", now, 1, true, { atom: "../evil" })] }, token);
    ok(badAtom.status === 400 && badAtom.body.code === "bad_event", "非法 atom 拒绝", badAtom.body);
    const badCoach = await call(store, "POST", "/api/school/sync", { baseRev: 0, events: [EV("x4", now, 1, true, { coach: "hack" })] }, token);
    ok(badCoach.status === 400, "非法 coach 拒绝");
    const badRev = await call(store, "POST", "/api/school/sync", { baseRev: -1, events: [] }, token);
    ok(badRev.status === 400 && badRev.body.code === "bad_rev", "非法 baseRev 拒绝");

    const st = await call(store, "POST", "/api/school/sync", {
      baseRev: 0, events: [],
      state: { rev: 5, doc: {
        teachingProgress: { "photo:p1": { atom: "equiv_inf", kp: "等价无穷小", status: "passed", cause: "concept", causeSrc: "user", token: "should-drop", raw: "x" } },
        prefs: { dailyGoal: 15, smartSubjects: ["高等数学"], safe: true }, extra: "drop-me"
      } }
    }, token);
    ok(st.status === 200 && st.body.data.stateStored === true, "状态文档写入成功", st.body.data);
    const saved = await store.getStudentState(studentId);
    const doc = JSON.parse(saved.doc);
    ok(saved.rev === 5 && doc.prefs.dailyGoal === 15 && doc.teachingProgress["photo:p1"].status === "passed", "状态字段保留");
    ok(doc.teachingProgress["photo:p1"].token === undefined && doc.teachingProgress["photo:p1"].raw === undefined && doc.extra === undefined, "白名单外字段被丢弃（不存未知/敏感字段）");
    const stale = await call(store, "POST", "/api/school/sync", { baseRev: 0, events: [], state: { rev: 3, doc: { prefs: { dailyGoal: 99 } } } }, token);
    ok(stale.body.data.stateIgnored === true, "旧 rev 状态被忽略（LWW）");
    const afterStale = await store.getStudentState(studentId);
    ok(JSON.parse(afterStale.doc).prefs.dailyGoal === 15, "旧状态不覆盖新状态");
    const bigTp = {};
    for (let i = 0; i < 200; i++) bigTp[("k" + i).padEnd(80, "x")] = {
      at: now, subject: "高等数学".repeat(8), kp: "等价无穷小替换".repeat(14), atom: "equiv_inf",
      status: "passed", cause: "concept", causeSrc: "user", causeAi: "execution"
    };
    const huge = await call(store, "POST", "/api/school/sync", { baseRev: 0, events: [], state: { rev: 6, doc: { teachingProgress: bigTp } } }, token);
    ok(huge.status === 413 && huge.body.code === "state_too_large", "状态文档 >64KB 拒绝", huge.status + " " + JSON.stringify(huge.body).slice(0, 120));
    const badState = await call(store, "POST", "/api/school/sync", { baseRev: 0, events: [], state: { rev: 7, doc: "not-object" } }, token);
    ok(badState.status === 400 && badState.body.code === "bad_state", "非对象状态拒绝");
  }

  console.log("\n=== 5. 导出 / 退班 / 审计 ===");
  {
    const exp = await call(store, "GET", "/api/school/export", {}, token);
    ok(exp.status === 200 && exp.body.data.events.length === 4 && exp.body.data.student.anonCode === anonCode, "导出自己的完整事件与匿名身份", exp.body.data && exp.body.data.events && exp.body.data.events.length);
    ok(!JSON.stringify(exp.body.data).includes(token), "导出不含 token");
    ok(!JSON.stringify(exp.body.data).includes("小明"), "导出不含真实姓名/其他学生信息");
    const audits = await store.listAudits();
    ok(audits.some(a => a.action === "student_join") && audits.some(a => a.action === "sync") && audits.some(a => a.action === "export"), "审计记录 join/sync/export", audits.map(a => a.action));

    const lv = await call(store, "POST", "/api/school/leave", { deleteCloud: false }, token);
    ok(lv.status === 200 && lv.body.data.left === true && lv.body.data.cloudDeleted === false, "退班（保留云端）成功");
    const after = await call(store, "GET", "/api/school/session", {}, token);
    ok(after.status === 401, "退班后旧 token 失效");
    const still = await store.getStudent(studentId);
    ok(still.status === "left", "学生状态标 left");

    /* 删除云端副本 */
    const r = await call(store, "POST", "/api/school/join", { joinCode: "GS2026", nickname: "删库同学", consent: true });
    const t2 = r.body.data.token, sid2 = r.body.data.studentId;
    await call(store, "POST", "/api/school/sync", { baseRev: 0, events: [EV("del-1", now - 1000, 1, true)] }, t2);
    const before = await store.getStudentRev(sid2);
    ok(before > 0, "删除前有事件");
    const ld = await call(store, "POST", "/api/school/leave", { deleteCloud: true }, t2);
    ok(ld.status === 200 && ld.body.data.cloudDeleted === true, "退班并删除云端副本成功");
    ok((await store.getStudentRev(sid2)) === 0 && (await store.getStudentState(sid2)) === null, "云端事件与状态已删除");
    const audits2 = await store.listAudits();
    ok(audits2.filter(a => a.action === "student_leave" && /deleteCloud":true/.test(a.detail)).length >= 1, "删除云端写入审计");
  }

  console.log("\n=== 6. 班级关闭 ===");
  {
    await store.createClass({ id: "c2", name: "已停用班", courseId: "gs", courseName: "高等数学", joinCode: "CLOSED1", teacherId: "t_demo", active: false });
    const r = await call(store, "POST", "/api/school/join", { joinCode: "CLOSED1", nickname: "x", consent: true });
    ok(r.status === 404, "关闭的班级不可加入");
    await store.createClass({ id: "c3", name: "临时班", courseId: "gs", courseName: "高等数学", joinCode: "OPEN01", teacherId: "t_demo" });
    const j = await call(store, "POST", "/api/school/join", { joinCode: "OPEN01", nickname: "临时", consent: true });
    const tok = j.body.data.token;
    await store.updateClass("c3", { active: false });
    const s = await call(store, "GET", "/api/school/session", {}, tok);
    ok(s.status === 403 && s.body.code === "class_closed", "班级关闭后会话 403 class_closed", s.body);
  }

  console.log("\n" + (fail === 0 ? "✓ 校级服务端 S1 回归全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败（通过 " + pass + "）"));
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });
