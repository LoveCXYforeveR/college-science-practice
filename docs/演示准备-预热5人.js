#!/usr/bin/env node
/* 「思阶」演示环境预热：给试点班 GS2026 入 5 名演示学生，并写入与真实作答同结构的
 * 作答事件 + 学习状态，让教师端看板现场就能展示「≥5 人样本」的真实聚合
 * （独立作答率 / 提示后 / 看答案 / 重复错率 / 检验通过率 / 最可能忘的考点 / 错因分布）。
 *
 * 用法（先在 作品/ 目录起服务：node server/dev_server.js --fresh）：
 *   node 演示准备-预热5人.js
 *
 * 说明：
 *   - 只调用与学生端完全相同的 /api/school/join 与 /api/school/sync 接口，不直接改数据库；
 *   - 数据是构造的演示样本（不是真实学生），昵称用「同学A…同学E」以便和现场入班的「小林」区分；
 *   - 重复运行不会重复建人（检测到 5 名「同学A–E」即跳过写入）；
 *   - 想从零开始干净演示：重启服务加 --fresh，再跑一次本脚本。
 */
"use strict";

const BASE = (process.env.SCHOOL_BASE || "http://127.0.0.1:8788").replace(/\/+$/, "");
const JOIN_CODE = process.env.SCHOOL_JOIN_CODE || "GS2026";
const TEACHER_INVITE = process.env.SCHOOL_TEACHER_INVITE || "TEACH2026";

async function api(method, path, body, token) {
  const headers = { "Accept": "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = "Bearer " + token;
  const res = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const j = await res.json().catch(() => null);
  if (!res.ok || !j || j.ok === false) {
    throw new Error(method + " " + path + " → HTTP " + res.status + " " + ((j && (j.error || j.code)) || ""));
  }
  return j.data;
}

/* 5 名演示学生的作答与状态剧本：
 *   equiv_inf（等价无穷小替换）+ lhopital（洛必达法则）各 5 人都有数据 → 两个考点都能在看板显示；
 *   里面混了独立做对 / 用提示 / 看答案 / 答错 / 同题再错 / 检验通过与否，四张指标卡与错因分布都非空。 */
function buildPlan(baseT) {
  const mkEv = (i, k, code, num, ok, atom, coach) => {
    const ev = {
      eid: "demo-warm-" + i + "-" + k,
      at: baseT - 3600 * 1000 + i * 70000 + k * 42000,
      code: code, num: num, ok: !!ok, qid: "q" + num, atom: atom, deviceId: "demo-dev-" + i, src: "practice"
    };
    if (coach) ev.coach = coach;
    return ev;
  };
  const plan = [
    { name: "同学A", // 等价错两次（概念混淆），洛必达独立做对
      events: [
        mkEv(1, 1, "B_gs_limit", 101, true, "equiv_inf"),
        mkEv(1, 2, "B_gs_limit", 102, false, "equiv_inf", { c: "concept" }),
        mkEv(1, 3, "B_gs_limit", 102, false, "equiv_inf", { c: "concept" }),
        mkEv(1, 4, "B_gs_limit", 301, true, "lhopital")
      ],
      tp: { "tp-eq": { atom: "equiv_inf", cause: "concept", status: "failed" }, "tp-lh": { atom: "lhopital", cause: "method", status: "passed" } } },
    { name: "同学B", // 等价看了提示仍错，洛必达做对
      events: [
        mkEv(2, 1, "B_gs_limit", 101, true, "equiv_inf"),
        mkEv(2, 2, "B_gs_limit", 102, false, "equiv_inf", { h: 1, c: "concept" }),
        mkEv(2, 3, "B_gs_limit", 301, true, "lhopital")
      ],
      tp: { "tp-eq": { atom: "equiv_inf", cause: "concept", status: "failed" }, "tp-lh": { atom: "lhopital", cause: "method", status: "passed" } } },
    { name: "同学C", // 等价独立做对，洛必达提示后仍错
      events: [
        mkEv(3, 1, "B_gs_limit", 101, true, "equiv_inf"),
        mkEv(3, 2, "B_gs_limit", 102, true, "equiv_inf"),
        mkEv(3, 3, "B_gs_limit", 301, false, "lhopital", { h: 1 })
      ],
      tp: { "tp-eq": { atom: "equiv_inf", cause: "method", status: "passed" }, "tp-lh": { atom: "lhopital", cause: "execution", status: "failed" } } },
    { name: "同学D", // 等价直接看答案+再错，洛必达做对
      events: [
        mkEv(4, 1, "B_gs_limit", 101, false, "equiv_inf", { r: true }),
        mkEv(4, 2, "B_gs_limit", 102, false, "equiv_inf"),
        mkEv(4, 3, "B_gs_limit", 301, true, "lhopital")
      ],
      tp: { "tp-eq": { atom: "equiv_inf", cause: "execution", status: "testing" }, "tp-lh": { atom: "lhopital", cause: "method", status: "passed" } } },
    { name: "同学E", // 等价独立做对，洛必达审题错
      events: [
        mkEv(5, 1, "B_gs_limit", 101, true, "equiv_inf"),
        mkEv(5, 2, "B_gs_limit", 102, true, "equiv_inf"),
        mkEv(5, 3, "B_gs_limit", 301, false, "lhopital")
      ],
      tp: { "tp-eq": { atom: "equiv_inf", cause: "concept", status: "passed" }, "tp-lh": { atom: "lhopital", cause: "reading", status: "failed" } } }
  ];
  return plan;
}

function pct(x) { return (x == null || !isFinite(x)) ? "样本不足" : Math.round(Number(x) * 100) + "%"; }

async function printSummary(tTok, cls) {
  const dash = await api("GET", "/api/school/teacher/classes/" + encodeURIComponent(cls.id) + "/dashboard", undefined, tTok);
  const students = (await api("GET", "/api/school/teacher/classes/" + encodeURIComponent(cls.id) + "/students", undefined, tTok)).students || [];
  const r = dash.rates || {}, c = dash.checks || {};
  console.log("\n—— 教师端看板当前状态（" + cls.name + " / 班级码 " + cls.joinCode + "）——");
  console.log("  在册学生：" + dash.nStudents + " 人（有作答数据 " + dash.nActive + " 人）");
  console.log("  独立作答率：" + pct(r.independentRate) + " ｜ 提示后：" + pct(r.hintedRate) + " ｜ 看答案：" + pct(r.revealedRate));
  console.log("  重复错率：" + pct(r.repeatedErrorRate) + " ｜ 检验通过率：" + pct(c.passRate) + "（" + (c.passed || 0) + " / " + (c.attempts || 0) + "）");
  console.log("  最可能忘的考点：" + ((dash.topForgot || []).map(x => x.name + "（" + x.students + " 人）").join("、") || "（空）"));
  const vis = Object.keys(dash.atoms || {}).map(k => dash.atoms[k]).filter(x => !x.suppressed);
  console.log("  看板可见考点：" + (vis.map(x => x.name + "（独立率 " + pct(x.independentRate) + "，主要错因 " + (x.topCause || "—") + "）").join("；") || "（空）"));
  console.log("  错因分布：" + Object.keys(dash.causes || {}).map(k => k + " " + dash.causes[k]).join(" · "));
  console.log("  学生列表：" + students.map(s => s.anonCode + "/" + s.displayName + (s.authorized ? "（已授权）" : "（仅聚合）")).join("、"));
  console.log("  （被隐私阈值隐藏的样本不足考点：" + ((dash.suppressedAtoms || []).length) + " 个）");
  return { dash, students };
}

(async () => {
  console.log("目标服务：" + BASE);
  const health = await api("GET", "/api/school/health").catch(() => null);
  if (!health) {
    console.error("连不上服务。请先在 作品/ 目录执行：node server/dev_server.js --fresh");
    process.exit(1);
  }
  console.log("服务正常：" + health.service + " v" + health.version + "（" + new Date(health.time).toLocaleString() + "）");

  const login = await api("POST", "/api/school/teacher/login", { inviteCode: TEACHER_INVITE });
  const tTok = login.token;
  const classes = (await api("GET", "/api/school/teacher/classes", undefined, tTok)).classes || [];
  const cls = classes.find(c => c.joinCode === JOIN_CODE) || classes[0];
  if (!cls) throw new Error("教师端没有可用班级（先确认服务是 --fresh 启动的）");

  const existing = (await api("GET", "/api/school/teacher/classes/" + encodeURIComponent(cls.id) + "/students", undefined, tTok)).students || [];
  const pre = existing.filter(s => /^同学[A-E]$/.test(s.displayName || ""));
  if (pre.length >= 5) {
    console.log("检测到已有 " + pre.length + " 名「同学A–E」，跳过写入（不重复建人）。");
    await printSummary(tTok, cls);
    return;
  }

  const baseT = Date.now();
  const plan = buildPlan(baseT);
  for (let i = 0; i < plan.length; i++) {
    const p = plan[i];
    const join = await api("POST", "/api/school/join", { joinCode: JOIN_CODE, nickname: p.name, consent: true });
    const sTok = join.token;
    const sync = await api("POST", "/api/school/sync", {
      baseRev: 0,
      deviceId: "demo-dev-" + (i + 1),
      events: p.events,
      state: { rev: 1, doc: { teachingProgress: p.tp } }
    }, sTok);
    console.log("  ✓ 已加入并同步：" + p.name + " → " + join.anonCode + "（事件 " + p.events.length + " 条，服务端接受 " + ((sync && sync.accepted) != null ? sync.accepted : "?") + " 条）");
  }
  await printSummary(tTok, cls);
  console.log("\n预热完成。演示时：无痕窗口打开 " + BASE + "/index.html 入班（班级码 " + JOIN_CODE + "）会作为第 6 名学生出现；教师端 " + BASE + "/teacher.html（邀请码 " + TEACHER_INVITE + "）即可看到 5 人以上的聚合看板。");
})().catch(e => { console.error("预热失败：" + (e && e.message || e)); process.exit(1); });
