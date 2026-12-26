/* 校级演示版 S2 · 教师端页面回归（jsdom 加载 teacher.html + teacher.js，接口走 MemoryStore 真跑）
 * 覆盖：
 *   1. 邀请码登录（错误提示 / 正确进入）
 *   2. 班级列表 / 新建班级 / 轮换班级码
 *   3. 聚合看板渲染：统计卡、最可能忘、讲评建议、考点表、错因条、学生匿名列表；页面不含原始事件
 *   4. 布置任务（考点筛选 + 勾选发布 → 服务端出现新任务）
 *   5. 导出 Markdown/CSV（聚合内容、下载或提示）
 *   6. 退出登录
 * 跑法：node tests/test-school-ui.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const ROOT = path.resolve(__dirname, "..");
const { createMemoryStore } = require(path.join(ROOT, "server", "store_memory.js"));
const core = require(path.join(ROOT, "server", "school_core.js"));

let html = fs.readFileSync(path.join(ROOT, "teacher.html"), "utf8");
const tag = '<script src="teacher.js"></script>';
if (html.indexOf(tag) < 0) throw new Error("teacher.html 缺少 teacher.js 引用");
html = html.replace(tag, "<script>" + fs.readFileSync(path.join(ROOT, "teacher.js"), "utf8") + "</script>");

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra).slice(0, 360) : "")); }
}
const wait = (ms) => new Promise(r => setTimeout(r, ms || 40));
const COURSE = { equiv_inf: { name: "等价无穷小替换" }, domain: { name: "函数定义域" }, lhopital: { name: "洛必达法则" } };

(async function main() {
  const store = createMemoryStore();
  await store.createTeacher({ id: "t1", name: "林老师", role: "teacher", inviteCode: "TEACH2026" });
  await store.createTeacher({ id: "admin1", name: "学院管理员", role: "admin", inviteCode: "ADMIN2026" });
  await store.createClass({ id: "c1", name: "高数 · 试点班", courseId: "gs", courseName: "高等数学", term: "2026 秋", joinCode: "GS2026", teacherId: "t1" });
  /* seed 已审核课程包（走管理员接口，验证审核后教师端可见） */
  const admLogin = await core.handle(store, { method: "POST", path: "/api/school/teacher/login", body: { inviteCode: "ADMIN2026" }, headers: {}, query: {} }, { now: Date.now, courseAtoms: COURSE });
  const admTok = admLogin.body.data.token;
  await core.handle(store, {
    method: "POST", path: "/api/school/admin/course-packs", headers: { authorization: "Bearer " + admTok }, query: {},
    body: { pack: { schemaVersion: 1, id: "szu.gs.pack", code: "szu-gs-pack", name: "高数试点课程包", subject: "高等数学", version: "2026.12.1", source: "真实试卷整理；网课外链", atoms: COURSE, qatom: {} } }
  }, { now: Date.now, courseAtoms: COURSE });
  await core.handle(store, { method: "POST", path: "/api/school/admin/course-packs/szu.gs.pack/approve", headers: { authorization: "Bearer " + admTok }, query: {}, body: {} }, { now: Date.now, courseAtoms: COURSE });
  const base = Date.now();
  let firstStudent = null;
  for (let i = 1; i <= 5; i++) {
    const r = await core.handle(store, { method: "POST", path: "/api/school/join", body: { joinCode: "GS2026", nickname: "UI同学" + i + "号", consent: true }, headers: {}, query: {} }, { now: Date.now, courseAtoms: COURSE });
    const tok = r.body.data.token;
    if (i === 1) firstStudent = { token: tok, anon: r.body.data.anonCode };
    const evs = [
      { eid: "ui-" + i + "-1", at: base - 20000 + i * 10, code: "B_gs_limit", num: 101, ok: true, qid: "q101", atom: "equiv_inf", deviceId: "du" + i },
      { eid: "ui-" + i + "-2", at: base - 10000 + i * 10, code: "B_gs_limit", num: 102, ok: i !== 4, qid: "q102", atom: "equiv_inf", deviceId: "du" + i }
    ];
    if (i <= 4) evs.push({ eid: "ui-" + i + "-3", at: base - 5000 + i * 10, code: "B_gs_limit", num: 301, ok: true, qid: "q301", atom: "lhopital", deviceId: "du" + i });
    await core.handle(store, {
      method: "POST", path: "/api/school/sync", headers: { authorization: "Bearer " + tok }, query: {},
      body: { baseRev: 0, deviceId: "du" + i, events: evs, state: { rev: 1, doc: { teachingProgress: { ["photo:u" + i]: { atom: "equiv_inf", status: i <= 4 ? "passed" : "failed", cause: i === 4 ? "execution" : "concept" } } } } }
    }, { now: Date.now, courseAtoms: COURSE });
  }

  const apiCalls = [];
  async function mockFetch(url, init) {
    const u = new URL(String(url), "http://localhost:8080");
    const method = String((init && init.method) || "GET").toUpperCase();
    const headers = {};
    Object.keys((init && init.headers) || {}).forEach(k => { headers[k.toLowerCase()] = init.headers[k]; });
    let body = {};
    if (init && init.body) { try { body = JSON.parse(init.body); } catch (e) { body = {}; } }
    apiCalls.push({ method: method, path: u.pathname, query: u.search });
    const out = await core.handle(store, {
      method: method, path: u.pathname, query: Object.fromEntries(u.searchParams), body: body, headers: headers
    }, { now: Date.now, courseAtoms: COURSE });
    return { ok: out.status >= 200 && out.status < 300, status: out.status, json: async function () { return out.body; } };
  }

  const dom = new JSDOM(html, {
    runScripts: "dangerously", url: "http://localhost:8080/teacher.html", pretendToBeVisual: true,
    beforeParse(w) {
      w.fetch = mockFetch;
      w.confirm = function () { return true; };
    }
  });
  const w = dom.window, d = w.document;
  await wait(120);

  console.log("\n=== 1. 登录 ===");
  ok(!!w.TeacherApp, "teacher.js 已加载");
  ok(!d.getElementById("loginView").hidden && d.getElementById("appView").hidden, "初始显示登录页");
  const form = d.getElementById("loginForm");
  d.getElementById("inviteCode").value = "NOPE";
  form.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await wait(80);
  ok(/邀请码不正确|不正确/.test(d.getElementById("loginErr").textContent), "错误邀请码显示提示", d.getElementById("loginErr").textContent);
  ok(d.getElementById("appView").hidden, "错误邀请码不进入教师端");
  d.getElementById("inviteCode").value = "TEACH2026";
  form.dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await wait(250);
  ok(!d.getElementById("appView").hidden && d.getElementById("loginView").hidden, "正确邀请码进入教师端");
  ok(/林老师/.test(d.getElementById("teacherWho").textContent), "右上角显示教师身份");

  console.log("\n=== 2. 班级列表 / 看板渲染 ===");
  ok(/高数 · 试点班/.test(d.getElementById("classList").textContent), "班级列表渲染");
  ok(d.getElementById("joinCode").textContent === "GS2026", "显示班级码");
  const dashText = d.getElementById("classPanel").textContent;
  ok(/在册学生/.test(d.getElementById("dashStats").textContent) && /5 人/.test(d.getElementById("dashStats").textContent), "统计卡显示在册人数", d.getElementById("dashStats").textContent.slice(0, 120));
  ok(/独立作答率/.test(d.getElementById("dashStats").textContent), "统计卡显示独立作答率");
  ok(/等价无穷小替换/.test(d.getElementById("topForgot").textContent), "最可能忘考点渲染");
  ok(/建议/.test(d.getElementById("suggestions").textContent), "讲评建议渲染");
  ok(/等价无穷小替换/.test(d.getElementById("atomTable").textContent) && /隐藏 1 个样本不足/.test(d.getElementById("atomTable").textContent), "考点表渲染并说明隐藏样本不足考点", d.getElementById("atomTable").textContent.slice(-80));
  ok(/概念混淆/.test(d.getElementById("causeBars").textContent), "错因分布渲染");
  ok(/S-[0-9A-F]{6}/.test(d.getElementById("studentList").textContent) && /仅聚合/.test(d.getElementById("studentList").textContent), "学生匿名列表渲染（默认仅聚合）");
  const aggText = ["dashStats", "topForgot", "suggestions", "atomTable", "causeBars"].map(id => d.getElementById(id).textContent).join("\n");
  ok(aggText.indexOf("UI同学") < 0 && aggText.indexOf("q101") < 0 && aggText.indexOf("q102") < 0, "聚合区域不显示学生昵称/原始题号（仅独立学生列表显示匿名身份）",
    { hasName: aggText.indexOf("UI同学") >= 0, hasQ: aggText.indexOf("q101") >= 0 });
  ok(!apiCalls.some(c => /\/report/.test(c.path)), "未调用任何个人报告接口");
  ok(/高数试点课程包/.test(d.getElementById("coursePacks").textContent) && /2026\.12\.1/.test(d.getElementById("coursePacks").textContent) && /真实试卷整理/.test(d.getElementById("coursePacks").textContent), "已审核课程包（名称/版本/来源）显示");
  ok(d.querySelectorAll("[data-report-anon]").length === 0, "未授权时没有个人报告入口");

  console.log("\n=== 2b. 学生授权后教师查看个人报告 ===");
  {
    const g = await core.handle(store, { method: "POST", path: "/api/school/grant", headers: { authorization: "Bearer " + firstStudent.token }, query: {}, body: { scope: "report" } }, { now: Date.now, courseAtoms: COURSE });
    ok(g.status === 200 && g.body.data.grantId, "学生授予报告权限");
    await w.TeacherApp.showPanel("c1");
    await wait(220);
    const repBtn = d.querySelector('[data-report-anon="' + firstStudent.anon + '"]');
    ok(!!repBtn, "授权后学生列表出现「查看报告」按钮");
    repBtn.click();
    await wait(240);
    const rm = d.getElementById("teacherReportModal");
    ok(rm.classList.contains("show") && rm.textContent.indexOf(firstStudent.anon) >= 0 && /UI同学1号/.test(rm.textContent), "报告弹窗显示匿名编号与授权学生");
    ok(/等价无穷小替换/.test(rm.textContent) && /已获得/.test(rm.textContent) && /审计/.test(rm.textContent), "报告弹窗含个人考点聚合与授权/审计说明");
    ok((await store.listAudits()).some(a => a.action === "view_student_report" && a.target === firstStudent.anon), "查看个人报告已写审计");
    const closeBtn = rm.querySelector("[data-report-close]");
    ok(!!closeBtn, "报告弹窗有关闭按钮");
    closeBtn.click();
    await wait(30);
    ok(!rm.classList.contains("show"), "报告弹窗可关闭");
  }

  console.log("\n=== 3. 布置任务（筛选 + 勾选发布） ===");
  const checks = () => Array.from(d.getElementById("atomChecks").querySelectorAll('input[type="checkbox"]'));
  ok(checks().length === 3, "考点勾选列表加载 3 个考点", checks().length);
  d.getElementById("atomFilter").value = "等价";
  d.getElementById("atomFilter").dispatchEvent(new w.Event("input", { bubbles: true }));
  ok(checks().length === 1 && checks()[0].value === "equiv_inf", "考点筛选生效");
  d.getElementById("atomFilter").value = "";
  d.getElementById("atomFilter").dispatchEvent(new w.Event("input", { bubbles: true }));
  d.getElementById("assignTitle").value = "极限小练";
  checks()[0].checked = true; /* equiv_inf */
  d.getElementById("assignForm").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await wait(200);
  ok(/已发布/.test(d.getElementById("assignMsg").textContent), "发布任务成功提示", d.getElementById("assignMsg").textContent);
  const asgs = await store.listAssignmentsByClass("c1");
  ok(asgs.length === 1 && asgs[0].title === "极限小练" && asgs[0].atomIds.join(",") === "equiv_inf", "服务端出现新任务");
  /* 空标题校验 */
  d.getElementById("assignForm").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await wait(40);
  ok(/标题/.test(d.getElementById("assignMsg").textContent), "空标题前端校验提示");

  console.log("\n=== 4. 导出 Markdown / CSV ===");
  /* jsdom 无 createObjectURL 时 download 会安全回退；这里只验证数据与提示 */
  d.getElementById("exportMd").click();
  await wait(220);
  ok(w.TeacherApp.state.lastExport && w.TeacherApp.state.lastExport.format === "md", "导出 Markdown 请求成功");
  ok(/班级聚合学情报告/.test(w.TeacherApp.state.lastExport.text) && /等价无穷小替换/.test(w.TeacherApp.state.lastExport.text), "导出内容为聚合报告");
  ok(/已生成/.test(d.getElementById("exportMsg").textContent), "导出提示显示", d.getElementById("exportMsg").textContent);
  d.getElementById("exportCsv").click();
  await wait(220);
  ok(w.TeacherApp.state.lastExport.format === "csv" && /考点ID,考点名/.test(w.TeacherApp.state.lastExport.text), "导出 CSV 成功");

  console.log("\n=== 5. 新建班级 / 轮换班级码 / 退出 ===");
  d.getElementById("newClassName").value = "高数 · 2 班";
  d.getElementById("newClassForm").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  await wait(300);
  ok(d.getElementById("classList").textContent.indexOf("高数 · 2 班") >= 0 && /高数 · 2 班/.test(d.getElementById("className").textContent), "新建班级并自动选中");
  const codeBefore = d.getElementById("joinCode").textContent;
  d.getElementById("rotateBtn").click();
  await wait(220);
  const codeAfter = d.getElementById("joinCode").textContent;
  ok(codeAfter && codeAfter !== codeBefore && /^[A-Z0-9]{4,16}$/.test(codeAfter), "轮换班级码生效", { codeBefore, codeAfter });

  console.log("\n=== 5b. 会话过期：自动回登录，重新登录后自动恢复班级与看板 ===");
  {
    await w.TeacherApp.showPanel("c1");
    await wait(260);
    const savedBefore = w.sessionStorage.getItem("sd_teacher");
    ok(!!savedBefore && /token/.test(savedBefore), "已登录且会话写入 sessionStorage");
    w.TeacherApp.state.token = "expired-token";
    d.getElementById("refreshStudents").click();
    await wait(320);
    ok(!d.getElementById("loginView").hidden && d.getElementById("appView").hidden, "token 失效后自动退回登录页（不卡在报错）");
    ok(/登录已过期/.test(d.getElementById("loginErr").textContent), "登录页说明会话已过期", d.getElementById("loginErr").textContent);
    ok(!w.sessionStorage.getItem("sd_teacher") && !w.localStorage.getItem("sd_teacher"), "失效 token 已从会话存储清除");
    ok(apiCalls.some(c => /\/teacher\/classes$/.test(c.path)), "刷新按钮先重拉班级列表（班级人数 / 名称同步）", apiCalls.map(c => c.path));
    ok(w.TeacherApp.state.resumeClassId === "c1", "记住失效前所在班级，待恢复", w.TeacherApp.state.resumeClassId);
    d.getElementById("inviteCode").value = "TEACH2026";
    d.getElementById("loginForm").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
    await wait(460);
    ok(!d.getElementById("appView").hidden && d.getElementById("loginView").hidden, "重新登录成功回到教师端");
    ok(w.TeacherApp.state.currentClassId === "c1", "自动回到失效前的班级", w.TeacherApp.state.currentClassId);
    ok(!d.getElementById("sessionNote").hidden && /已重新登录/.test(d.getElementById("sessionNote").textContent), "顶部提示「已重新登录并刷新看板」", d.getElementById("sessionNote").textContent);
    ok(/等价无穷小替换/.test(d.getElementById("topForgot").textContent), "看板已自动刷新回原班级数据");
    ok(d.getElementById("exportMsg").textContent === "" && d.getElementById("assignMsg").textContent === "", "过期期间的 401 不残留「请求失败 / 看板加载失败」红字", { exp: d.getElementById("exportMsg").textContent, asg: d.getElementById("assignMsg").textContent });
    ok(w.TeacherApp.state.resumeClassId === "", "恢复完成后清空待恢复标记");
  }

  d.getElementById("logoutBtn").click();
  await wait(40);
  ok(!d.getElementById("loginView").hidden && d.getElementById("appView").hidden, "退出登录回到登录页");

  dom.window.close();
  console.log("\n" + (fail === 0 ? "✓ 教师端页面回归全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败（通过 " + pass + "）"));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
