/* 校级演示版 S3 · 课程包 v1 校验/审核 + 学生会话授权字段回归（MemoryStore + core）
 * 覆盖：
 *   1. 课程包校验：schemaVersion / id / 名称 / 学科 / version / 来源 / atoms 数量与名称 / qatom 指向 / 大小上限
 *   2. 权限：非管理员不能创建/审核；教师只能看已审核；管理员可见草稿
 *   3. 流程：创建草稿 → 审核通过 → 教师列表可见；重复 id 409；审计写入
 *   4. 学生会话 grant 字段：默认 null；授权后带 grant；撤销后恢复 null
 * 跑法：node tests/test-school-pack.js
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
const COURSE = { equiv_inf: { name: "等价无穷小替换" }, domain: { name: "函数定义域" } };
function call(store, method, p, body, token, query) {
  return core.handle(store, {
    method: method, path: p, body: body || {}, query: query || {},
    headers: token ? { authorization: "Bearer " + token } : {}
  }, { now: Date.now, courseAtoms: COURSE });
}
function goodPack() {
  return {
    schemaVersion: 1, id: "szu.gs.2026", code: "szu-gs-2026", name: "深大高数 · 2026 秋季课程包",
    subject: "高等数学", version: "2026.12.1",
    source: "题库来自真实试卷整理；网课为 B 站已核对分P外链（不内嵌）",
    scopeNote: "覆盖高数核心考点；其他学科另包",
    atoms: { equiv_inf: { name: "等价无穷小替换" }, domain: "函数定义域" },
    qatom: { "B_gs_limit-101": "equiv_inf" }
  };
}

(async function main() {
  const store = createMemoryStore();
  await store.createTeacher({ id: "t1", name: "林老师", role: "teacher", inviteCode: "T1CODE" });
  await store.createTeacher({ id: "a1", name: "学院管理员", role: "admin", inviteCode: "A1CODE" });
  await store.createClass({ id: "c1", name: "高数 1 班", courseId: "gs", courseName: "高等数学", joinCode: "GS2026", teacherId: "t1" });

  const tLogin = await call(store, "POST", "/api/school/teacher/login", { inviteCode: "T1CODE" });
  const aLogin = await call(store, "POST", "/api/school/teacher/login", { inviteCode: "A1CODE" });
  const tTok = tLogin.body.data.token, aTok = aLogin.body.data.token;

  console.log("\n=== 1. 权限与初始列表 ===");
  {
    const noAuth = await call(store, "GET", "/api/school/teacher/course-packs");
    ok(noAuth.status === 401, "未登录不能看课程包");
    const tList = await call(store, "GET", "/api/school/teacher/course-packs", {}, tTok);
    ok(tList.status === 200 && tList.body.data.packs.length === 0, "初始无已审核课程包");
    const tCreate = await call(store, "POST", "/api/school/admin/course-packs", { pack: goodPack() }, tTok);
    ok(tCreate.status === 403 && tCreate.body.code === "forbidden", "普通教师不能创建课程包", tCreate.body);
    const aList0 = await call(store, "GET", "/api/school/teacher/course-packs", {}, aTok);
    ok(aList0.status === 200 && aList0.body.data.packs.length === 0, "管理员初始列表为空");
  }

  console.log("\n=== 2. 校验：缺字段/错类型全部拒绝 ===");
  {
    const cases = [
      ["schemaVersion != 1", p => { p.schemaVersion = 2; }],
      ["id 非法", p => { p.id = "x"; }],
      ["空名称", p => { p.name = "  "; }],
      ["空学科", p => { p.subject = ""; }],
      ["version 非法", p => { p.version = "2026 秋!"; }],
      ["缺来源", p => { p.source = ""; }],
      ["atoms 为空", p => { p.atoms = {}; }],
      ["atoms 非对象", p => { p.atoms = []; }],
      ["考点 id 非法", p => { p.atoms["../evil"] = { name: "坏" }; }],
      ["考点缺名称", p => { p.atoms.dead = { name: "" }; }],
      ["qatom 指向未知考点", p => { p.qatom["B_gs_limit-9"] = "unknown_atom"; }],
      ["qatom 键不合法", p => { p.qatom["bad key"] = "equiv_inf"; }],
      ["atoms 超 300", p => { p.atoms = {}; for (let i = 0; i < 301; i++) p.atoms["a_" + i] = { name: "点" + i }; }]
    ];
    for (const [label, mutate] of cases) {
      const p = goodPack(); mutate(p);
      const r = await call(store, "POST", "/api/school/admin/course-packs", { pack: p }, aTok);
      ok(r.status === 400 && r.body.code === "bad_pack", "拒绝：" + label, r.body);
    }
    const notObj = await call(store, "POST", "/api/school/admin/course-packs", { pack: "不是对象" }, aTok);
    ok(notObj.status === 400 && notObj.body.code === "bad_pack", "非对象课程包拒绝");
  }

  console.log("\n=== 3. 创建草稿 → 审核 → 教师可见 ===");
  let packId = "";
  {
    const created = await call(store, "POST", "/api/school/admin/course-packs", { pack: goodPack() }, aTok);
    ok(created.status === 200 && created.body.ok, "管理员创建课程包草稿成功", created.body);
    const p = created.body.data.pack;
    packId = p.id;
    ok(p.status === "draft" && p.atomsCount === 2 && p.qatomCount === 1, "草稿摘要：atomsCount=2 qatomCount=1", p);
    ok(/^fnv1a:[0-9a-f]{8}$/.test(p.checksum), "服务端计算校验和", p.checksum);
    ok(p.atoms === undefined && p.qatom === undefined, "摘要不返回完整 atoms/qatom 表");
    const dup = await call(store, "POST", "/api/school/admin/course-packs", { pack: goodPack() }, aTok);
    ok(dup.status === 409 && dup.body.code === "pack_exists", "重复 id 409", dup.body);

    const tBefore = await call(store, "GET", "/api/school/teacher/course-packs", {}, tTok);
    ok(tBefore.body.data.packs.length === 0, "未审核的草稿对教师不可见");
    const aDraft = await call(store, "GET", "/api/school/teacher/course-packs", {}, aTok);
    ok(aDraft.body.data.packs.length === 1 && aDraft.body.data.packs[0].status === "draft", "管理员可见草稿");

    const tApprove = await call(store, "POST", "/api/school/admin/course-packs/" + packId + "/approve", {}, tTok);
    ok(tApprove.status === 403, "普通教师不能审核课程包");
    const aApprove = await call(store, "POST", "/api/school/admin/course-packs/" + packId + "/approve", {}, aTok);
    ok(aApprove.status === 200 && aApprove.body.data.pack.status === "approved", "管理员审核通过", aApprove.body);
    const notFound = await call(store, "POST", "/api/school/admin/course-packs/nope/approve", {}, aTok);
    ok(notFound.status === 404, "审核不存在的课程包 404");

    const tAfter = await call(store, "GET", "/api/school/teacher/course-packs", {}, tTok);
    const list = tAfter.body.data.packs;
    ok(list.length === 1 && list[0].id === packId && list[0].name === "深大高数 · 2026 秋季课程包" && list[0].version === "2026.12.1", "审核后教师可见", list);
    ok(list[0].source.indexOf("真实试卷") >= 0 && list[0].scopeNote.length > 0, "列表带来源与覆盖范围说明");
    ok(list[0].atomsCount === 2 && list[0].checksum === p.checksum, "摘要一致");
    const audits = await store.listAudits();
    ok(audits.some(a => a.action === "course_pack_create" && a.target === packId) && audits.some(a => a.action === "course_pack_approve" && a.target === packId), "课程包创建/审核写审计");
    const stored = await store.getCoursePack(packId);
    ok(stored.status === "approved" && stored.manifest.atoms.equiv_inf.name === "等价无穷小替换" && stored.manifest.qatom["B_gs_limit-101"] === "equiv_inf", "服务端保存完整课程包与审核状态");
  }

  console.log("\n=== 4. 学生会话 grant 字段 ===");
  {
    const j = await call(store, "POST", "/api/school/join", { joinCode: "GS2026", nickname: "授权测试", consent: true });
    const tok = j.body.data.token;
    const s0 = await call(store, "GET", "/api/school/session", {}, tok);
    ok(s0.status === 200 && s0.body.data.grant === null, "未授权时 session.grant = null");
    const g = await call(store, "POST", "/api/school/grant", { scope: "report" }, tok);
    ok(g.status === 200, "学生授权成功");
    const s1 = await call(store, "GET", "/api/school/session", {}, tok);
    ok(s1.body.data.grant && s1.body.data.grant.id === g.body.data.grantId && s1.body.data.grant.expiresAt === g.body.data.expiresAt, "授权后 session 带 grant", s1.body.data.grant);
    const rev = await call(store, "DELETE", "/api/school/grant/" + g.body.data.grantId, {}, tok);
    ok(rev.status === 200 && rev.body.data.revoked === true, "撤销授权成功");
    const s2 = await call(store, "GET", "/api/school/session", {}, tok);
    ok(s2.body.data.grant === null, "撤销后 session.grant 恢复 null");
  }

  console.log("\n" + (fail === 0 ? "✓ 课程包与授权会话回归全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败（通过 " + pass + "）"));
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });
