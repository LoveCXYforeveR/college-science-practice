/* 校级演示版 S1 · 学生端班级模式回归（jsdom 加载真实 index.html + school.js，服务端用 MemoryStore 真跑）
 * 覆盖：
 *   1. Solo 默认零侵入：未入班不渲染报错、不发任何 /api/school 请求、首页显示「班级模式 · 未加入」
 *   2. 同意门禁：未勾选同意/班级码错误不入班；弹窗 UI 路径可加入并关闭
 *   3. 入班后回填本地 answerLog；新作答进入 outbox；同步成功 outbox 清空、服务端幂等入账
 *   4. 离线队列：离线时保留 outbox、不丢事件；恢复网络补传成功
 *   5. 远端事件合并：拉取另一设备事件 → 合并进 answerLog、去重重放、派生状态更新；再次同步不重复
 *   6. 状态文档：saveState 触发 stateDirty，同步上传白名单状态；个人导出不含 token
 *   7. 退出班级（保留云端 / 删除云端副本）；退出后恢复 Solo 行为；旧 token 失效
 * 跑法：node tests/test-school-sync.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const ROOT = path.resolve(__dirname, "..");
const { createMemoryStore } = require(path.join(ROOT, "server", "store_memory.js"));
const core = require(path.join(ROOT, "server", "school_core.js"));

let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
[
  "papers_core.js", "papers_extra.js", "knowledge.js", "prereq.js", "practice.js", "solutions.js",
  "hints_by_atom.js", "c_atoms.js", "lessons_by_atom.js", "vendor/katex.min.js", "viz.js", "school.js"
].forEach(f => {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) return;
  const tag = '<script src="' + f + '"></script>';
  const code = "<script>" + fs.readFileSync(p, "utf8") + "</script>";
  if (html.indexOf(tag) < 0) throw new Error("index.html 缺少脚本标签：" + f);
  html = html.replace(tag, function () { return code; });
});

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra).slice(0, 360) : "")); }
}
const wait = (ms) => new Promise(r => setTimeout(r, ms || 30));

(async function main() {
  const store = createMemoryStore();
  await store.createTeacher({ id: "t_demo", name: "林老师", role: "teacher", inviteCode: "TEACH2026" });
  await store.createClass({ id: "c1", name: "高等数学 · 试点班", courseId: "gs", courseName: "高等数学", joinCode: "GS2026", teacherId: "t_demo" });
  await store.createAssignment({ id: "a1", classId: "c1", title: "等价无穷小小练", atomIds: ["equiv_inf"], createdBy: "t_demo" });

  const apiCalls = [];
  async function mockFetch(url, init) {
    const u = new URL(String(url), "http://localhost:8080");
    const method = String((init && init.method) || "GET").toUpperCase();
    const headers = {};
    Object.keys((init && init.headers) || {}).forEach(k => { headers[k.toLowerCase()] = init.headers[k]; });
    let body = {};
    if (init && init.body) { try { body = JSON.parse(init.body); } catch (e) { body = {}; } }
    apiCalls.push({ method: method, path: u.pathname });
    const out = await core.handle(store, {
      method: method, path: u.pathname, query: Object.fromEntries(u.searchParams), body: body, headers: headers
    }, { now: Date.now });
    return {
      ok: out.status >= 200 && out.status < 300, status: out.status,
      json: async function () { return out.body; }
    };
  }

  const dom = new JSDOM(html, {
    runScripts: "dangerously", url: "http://localhost:8080/", pretendToBeVisual: true,
    beforeParse(w) {
      w.scrollTo = () => {};
      w.requestAnimationFrame = cb => { cb(0); return 0; };
      if (!w.matchMedia) w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
      w.indexedDB = { open: () => ({}) };
      w.fetch = mockFetch;
    }
  });
  const w = dom.window;
  await wait(2850);

  console.log("\n=== 1. Solo 默认：零侵入、无请求 ===");
  ok(w.School && typeof w.School.join === "function", "school.js 已加载");
  ok(w.School.status().enabled === false && w.School.status().state === "solo", "默认 Solo 模式");
  const bar = w.document.getElementById("schoolBar");
  ok(!!bar && /班级模式 · 未加入/.test(bar.textContent) && /加入班级/.test(bar.textContent), "首页渲染班级条（未加入）");
  ok(apiCalls.filter(c => c.path.indexOf("/api/school/") === 0).length === 0, "Solo 启动不发送任何 /api/school 请求", apiCalls);

  console.log("\n=== 2. 入班前本地已有作答 → 同意门禁 → 弹窗加入 ===");
  w.eval("appendAnswerLog('B_gs_limit', 1, true, 'q1', null)");
  ok(w.eval("answerLog.length") === 1, "Solo 正常记 1 条本地作答");
  ok(w.School.status().enabled === false && w.School._test.cfg().outbox.length === 0, "未入班不进 outbox");
  let errMsg = "";
  try { await w.School.join("GS2026", "小明", false); } catch (e) { errMsg = e.message; }
  ok(/同意/.test(errMsg) && !w.School.isEnabled(), "未同意拒绝加入（客户端门禁）", errMsg);
  try { await w.School.join("BADCODE", "小明", true); errMsg = ""; } catch (e) { errMsg = e.message; }
  ok(/班级码不对|班级码格式/.test(errMsg) && !w.School.isEnabled(), "错误班级码不入班", errMsg);

  /* 弹窗 UI 路径：未勾选点加入 → 显示错误；勾选后加入成功并关闭弹窗 */
  w.School.openModal();
  const modal = w.document.getElementById("schoolModal");
  ok(!!modal && modal.classList.contains("show"), "弹窗可打开");
  modal.querySelector("#schoolCode").value = "GS2026";
  modal.querySelector("#schoolNick").value = "小林";
  modal.querySelector('[data-school-act="join"]').click();
  await wait(60);
  ok(/同意/.test(modal.querySelector("#schoolErr").textContent), "UI 未勾选同意 → 显示错误", modal.querySelector("#schoolErr").textContent);
  ok(!w.School.isEnabled(), "UI 未勾选不加入");
  modal.querySelector("#schoolConsent").checked = true;
  modal.querySelector('[data-school-act="join"]').click();
  await wait(250);
  await w.School.syncNow();
  ok(w.School.isEnabled() && w.School.status().state !== "solo", "勾选同意后入班成功");
  ok(!modal.classList.contains("show"), "入班成功关闭弹窗");
  ok(/高等数学 · 试点班/.test(w.document.getElementById("schoolBar").textContent), "首页班级条更新为已入班");
  const cfg = w.School._test.cfg();
  ok(/^S-[0-9A-F]{6}$/.test(cfg.anonCode) && !!cfg.token && cfg.className === "高等数学 · 试点班", "匿名编号/班级信息写入本地", { anon: cfg.anonCode, cls: cfg.className });
  ok(store._state.events.filter(e => e.student_id === cfg.studentId).length === 1, "入班时回填了入班前的本地作答（1 条）", store._state.events.length);
  ok(cfg.outbox.length === 0 && w.School.status().state === "synced", "同步完成：outbox 清空、状态 synced", w.School.status());

  console.log("\n=== 3. 新作答 → outbox → 同步 → 幂等 ===");
  w.eval("appendAnswerLog('B_gs_limit', 2, false, 'q2', {h:2, r:false})");
  w.eval("saveState()");
  ok(w.School._test.cfg().outbox.length === 1 && w.School.status().pending === 1, "新作答进入 outbox（待传 1 条）");
  ok(/待传 1 条/.test(w.document.getElementById("schoolBar").textContent), "班级条显示待传状态");
  const r1 = await w.School.syncNow();
  ok(r1 && r1.accepted === 1 && r1.remaining === 0, "同步上传 1 条成功", r1);
  const mine = () => store._state.events.filter(e => e.student_id === cfg.studentId);
  ok(mine().length === 2, "服务端共 2 条事件", mine().length);
  const row2 = mine().filter(e => e.num === 2)[0];
  ok(row2 && row2.coach && row2.coach.h === 2 && row2.ok === 0, "coach 与对错字段正确入账", row2);
  ok(w.School._test.cfg().outbox.length === 0 && w.School.status().state === "synced", "同步后状态 synced");
  const st = await store.getStudentState(cfg.studentId);
  ok(st && st.rev > 0 && JSON.parse(st.doc).teachingProgress !== undefined, "saveState 触发状态上传（含 teachingProgress）");
  ok(w.School._test.cfg().stateDirty === false, "上传后 stateDirty 置空");
  const snap = w.eval("JSON.stringify(snapshot())");
  ok(snap.indexOf(cfg.token) < 0 && snap.indexOf("sd_school") < 0, "本地快照不含班级 token/school 配置");

  console.log("\n=== 4. 离线队列：不丢事件、不阻塞 ==");
  Object.defineProperty(w.navigator, "onLine", { value: false, configurable: true });
  w.eval("appendAnswerLog('B_gs_limit', 3, true, 'q3', null)");
  const offlineRes = await w.School.syncNow();
  ok(offlineRes && offlineRes.offline === true, "离线时 syncNow 返回 offline（不报错）");
  ok(w.School._test.cfg().outbox.length === 1 && w.School.status().pending === 1, "离线事件保留在 outbox");
  ok(/待传 1 条/.test(w.document.getElementById("schoolBar").textContent), "离线状态仍显示待传");
  Object.defineProperty(w.navigator, "onLine", { value: true, configurable: true });
  const back = await w.School.syncNow();
  ok(back && back.accepted === 1 && mine().length === 3, "恢复网络补传成功，服务端 3 条", back);

  console.log("\n=== 5. 拉取远端事件合并（另一设备作答） ===");
  const beforeLen = w.eval("answerLog.length");
  const revNow = w.School._test.cfg().rev;
  const remote = await core.handle(store, {
    method: "POST", path: "/api/school/sync", query: {}, headers: { authorization: "Bearer " + cfg.token },
    body: { baseRev: revNow, deviceId: "d2", events: [{ eid: "remote-d2-1", at: Date.now() - 1000, code: "B_gs_limit", num: 4, ok: true, qid: "q4", atom: "equiv_inf", deviceId: "d2" }] }
  }, { now: Date.now });
  ok(remote.status === 200 && remote.body.data.accepted === 1, "另一设备事件写入服务端");
  const merged = await w.School.syncNow();
  ok(merged && merged.added === 1, "本次同步合并 1 条远端事件", merged);
  ok(w.eval("answerLog.length") === beforeLen + 1, "answerLog 增加 1 条（不丢不重）");
  ok(w.eval("answerLog.some(function(e){ return e.num===4 && e.ok===true && e.qid==='q4'; })"), "远端事件内容进入本地真相源");
  ok(w.eval("reviewSchedule['B_gs_limit-4'] && reviewSchedule['B_gs_limit-4'].dueAt > 0"), "合并后派生复习排期已重建");
  ok(w.eval("!!(coachByQid['q4'] && coachByQid['q4'].events.length===1)"), "合并后 coachByQid 已重建");
  const again = await w.School.syncNow();
  ok(again && again.added === 0 && w.eval("answerLog.length") === beforeLen + 1, "再次同步不重复合并");

  console.log("\n=== 5b. 学生主动授权个人报告 / 撤销（L2） ===");
  {
    w.School.openModal();
    await wait(30);
    const grantBtn = w.document.querySelector('[data-school-act="grant"]');
    ok(!!grantBtn, "已入班弹窗默认显示「允许老师查看我的报告」按钮");
    ok(!w.School._test.cfg().grant, "默认未授权");
    grantBtn.click();
    await wait(180);
    const g = w.School._test.cfg().grant;
    ok(!!(g && g.id && g.expiresAt > Date.now()), "点击授权后本地记录 grant", g);
    const active = await store.findActiveGrant(cfg.studentId, "t_demo", Date.now());
    ok(active && active.id === g.id, "服务端存在有效授权");
    ok(/已允许本班老师查看/.test(w.document.getElementById("schoolModal").innerHTML), "弹窗切换为已授权状态");
    const revBtn = w.document.querySelector('[data-school-act="revoke-grant"]');
    ok(!!revBtn, "弹窗出现撤销授权按钮");
    revBtn.click();
    await wait(180);
    ok(w.School._test.cfg().grant === null, "撤销后本地 grant 清空");
    ok((await store.findActiveGrant(cfg.studentId, "t_demo", Date.now())) === null, "服务端授权已撤销");
    w.School.closeModal();
  }

  console.log("\n=== 5c. 打开「班级同步」弹窗自动刷新会话：老师新布置的任务免 F5 可见 ===");
  {
    ok(!w.School._test.cfg().assignments.some(a => a.title === "极限小练"), "布置前本地缓存里还没有新任务");
    await store.createAssignment({ id: "a2", classId: "c1", title: "极限小练", atomIds: ["equiv_inf"], createdBy: "t_demo" });
    const sessBefore = apiCalls.filter(c => c.method === "GET" && c.path === "/api/school/session").length;
    w.School.openModal();
    const m2 = w.document.getElementById("schoolModal");
    ok(m2.classList.contains("show") && !/极限小练/.test(m2.textContent), "打开时先即时画出本地缓存（还没有新任务，不等网络）");
    await wait(160);
    const sessAfter = apiCalls.filter(c => c.method === "GET" && c.path === "/api/school/session").length;
    ok(sessAfter > sessBefore, "打开弹窗自动请求一次 GET /api/school/session", { sessBefore, sessAfter });
    ok(m2.classList.contains("show") && /极限小练/.test(m2.textContent) && /1 个考点/.test(m2.textContent), "拉到最新会话后弹窗重绘：本周任务出现「极限小练 · 1 个考点」", m2.textContent.replace(/\s+/g, " ").slice(0, 160));
    ok(w.School._test.cfg().assignments.some(a => a.title === "极限小练"), "最新任务也写回本地缓存（下次打开立即可见）");
    w.School.openModal();
    const ref1 = m2.querySelector('[data-school-act="grant"]');
    await wait(160);
    ok(!!ref1 && m2.querySelector('[data-school-act="grant"]') === ref1, "内容未变时后台刷新不重建 DOM（正在点的按钮不被替换）");
    w.School.closeModal();
  }

  console.log("\n=== 6. 退出班级（保留云端）→ Solo；再入班删除云端 ===");
  const localBefore = w.eval("answerLog.length");
  const sidBefore = cfg.studentId, tokBefore = cfg.token;
  await w.School.leave({ deleteCloud: false });
  ok(!w.School.isEnabled() && /未加入/.test(w.document.getElementById("schoolBar").textContent), "退出后回到 Solo 界面");
  ok(w.eval("answerLog.length") === localBefore, "退出保留本地学习记录");
  const oldStudent = await store.getStudent(sidBefore);
  ok(oldStudent && oldStudent.status === "left", "服务端学生状态标 left", oldStudent && oldStudent.status);
  const oldSess = await core.handle(store, { method: "GET", path: "/api/school/session", headers: { authorization: "Bearer " + tokBefore }, body: {}, query: {} }, { now: Date.now });
  ok(oldSess.status === 401, "退出后旧 token 失效");
  const callsBefore = apiCalls.length;
  w.eval("appendAnswerLog('B_gs_limit', 5, true, 'q5', null)");
  ok(w.School._test.cfg().outbox.length === 0 && apiCalls.length === callsBefore, "退出后作答不再进 outbox/不请求");
  ok(w.eval("answerLog.length") === localBefore + 1, "Solo 作答照常入 answerLog");

  /* 再次入班：删除云端副本 */
  const d2 = await w.School.join("GS2026", "临时同学", true);
  await wait(120);
  await w.School.syncNow();
  const sid2 = w.School._test.cfg().studentId;
  const cntBefore = store._state.events.filter(e => e.student_id === sid2).length;
  ok(cntBefore >= 1, "新学生会话/回填已同步到云端（" + cntBefore + " 条）");
  await w.School.leave({ deleteCloud: true });
  ok(store._state.events.filter(e => e.student_id === sid2).length === 0 && (await store.getStudentState(sid2)) === null, "退出并删除云端副本：服务端事件与状态清空");
  ok(w.eval("answerLog.length") > 0 && !w.School.isEnabled(), "删除云端不影响本机记录");

  w.School._test.clearTimers();
  dom.window.close();
  console.log("\n" + (fail === 0 ? "✓ 学生端班级模式回归全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败（通过 " + pass + "）"));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
