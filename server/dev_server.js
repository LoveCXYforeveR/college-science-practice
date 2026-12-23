#!/usr/bin/env node
/* 校级演示版 · 本地开发服务（S1）
 *
 * 同一端口提供：
 *   - 静态页面：作品/index.html、teacher.html（后续）、privacy.html、school.js、app.css 等
 *   - 接口：/api/school/*（复用 school_core.js；SQLite 持久化到 server/dev_school.db）
 *
 * 用法（本地演示/联调，**不要直接用于公网**）：
 *   node server/dev_server.js                 # 默认 http://127.0.0.1:8788/
 *   node server/dev_server.js --fresh         # 清空 dev_school.db 重新建库并 seed 演示班级
 *   SCHOOL_PORT=9000 node server/dev_server.js
 *
 * 首次建库会自动 seed：
 *   教师：林老师（邀请码 TEACH2026，后续教师端用）
 *   班级：高等数学 · 试点班（班级码 GS2026）
 *   任务：等价无穷小小练（equiv_inf）
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const core = require("./school_core.js");
const { createSqliteStore } = require("./store_sqlite.js");

const ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.env.SCHOOL_PORT) || 8788;
const HOST = process.env.SCHOOL_HOST || "127.0.0.1";
const DB_PATH = process.env.SCHOOL_DB || path.join(__dirname, "dev_school.db");
const FRESH = process.argv.includes("--fresh");
const MAX_BODY = 2 * 1024 * 1024;

const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".png": "image/png", ".svg": "image/svg+xml", ".ico": "image/x-icon",
  ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8"
};
/* 只开放静态站点需要的文件，避免把 server/ 与源码外文件暴露出去 */
const STATIC_ALLOW = /^\/(index\.html|privacy\.html|teacher\.html|teacher\.js|school\.js|school_stats\.js|app\.css|favicon\.ico|manifest\.json|update\.js|kt_model\.js|retrieval\.js|knowledge\.js|prereq\.js|teach_refs\.js|hints_by_atom\.js|lessons_by_atom\.js|papers_core\.js|papers_extra\.js|practice\.js|c_atoms\.js|diagnostic\.js|diagnostic\.json|viz\.js|variant\.js|steps\.js|concepts\.js|solutions\.js|solutions_papers\.js|solutions_bank\.js|solution_traps\.js|solution_fix\.js|solution_ai_answers\.js|solution_extra\.js|solutions_a2\.js|vendor\/.*|icons\/.*|scripts\/lib\/domain\.js|bank\.js|bank\.json|bank_extra.*\.js|bank_fixes\.js|sw\.js|docs\/.*)$/;

if (FRESH) {
  for (const f of [DB_PATH, DB_PATH + "-wal", DB_PATH + "-shm"]) {
    try { if (fs.existsSync(f)) fs.unlinkSync(f); } catch (e) {}
  }
}

const store = createSqliteStore(DB_PATH);

/* 高数课程包考点（从现有 knowledge.js 生成；用于教师端布置任务与看板过滤） */
let COURSE_ATOMS = {};
try {
  const gs = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "gs_atoms.json"), "utf8"));
  COURSE_ATOMS = gs.atoms || {};
} catch (e) {
  console.warn("未能加载 server/data/gs_atoms.json：教师端考点列表为空（" + e.message + "）");
}

async function seed() {
  let cls = await store.findClassByJoinCode("GS2026");
  let teacher = await store.getTeacher("t_demo");
  if (!teacher) {
    teacher = await store.createTeacher({ id: "t_demo", name: "林老师", email: "", role: "teacher", status: "active", inviteCode: "TEACH2026" });
  }
  let admin = await store.getTeacher("t_admin");
  if (!admin) {
    admin = await store.createTeacher({ id: "t_admin", name: "学院管理员", email: "", role: "admin", status: "active", inviteCode: "ADMIN2026" });
  }
  if (!cls) {
    cls = await store.createClass({
      id: "c_gs_demo", name: "高等数学 · 试点班", courseId: "gs", courseName: "高等数学",
      term: "2026 秋", joinCode: "GS2026", teacherId: teacher.id
    });
    await store.createAssignment({
      id: "a_demo_1", classId: cls.id, title: "等价无穷小小练", atomIds: ["equiv_inf"],
      createdBy: teacher.id
    });
  }
  /* 默认已审核课程包（高数 110 考点；来源与覆盖范围如实标注） */
  try {
    const packs = await store.listCoursePacks();
    if (!packs.length) {
      const pack = core._internals.validateCoursePack({
        schemaVersion: 1, id: "szu.gs.2026", code: "szu-gs-2026",
        name: "深大高数 · 2026 秋季课程包", subject: "高等数学", version: "2026.12.1",
        source: "题库来自真实试卷整理；网课为 B 站已核对分P外链（不内嵌）；仅用于试点教学",
        scopeNote: "覆盖高等数学 110 考点；线代/大物/大化暂未纳入本次试点", atoms: COURSE_ATOMS, qatom: {}
      });
      await store.createCoursePack({
        id: pack.id, code: pack.code, name: pack.name, subject: pack.subject, version: pack.version,
        schemaVersion: 1, status: "approved", manifest: pack, createdBy: admin.id, createdAt: Date.now()
      });
    }
  } catch (e) {
    console.warn("默认课程包 seed 失败（不影响启动）：" + e.message);
  }
  return cls;
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store"
  });
  res.end(body);
}

function readBody(req) {
  return new Promise(function (resolve, reject) {
    let size = 0;
    const chunks = [];
    req.on("data", function (c) {
      size += c.length;
      if (size > MAX_BODY) { reject(new Error("too_large")); req.destroy(); return; }
      chunks.push(c);
    });
    req.on("end", function () { resolve(Buffer.concat(chunks).toString("utf8")); });
    req.on("error", reject);
  });
}

function serveStatic(req, res, pathname) {
  let rel = pathname === "/" ? "/index.html" : pathname;
  if (!STATIC_ALLOW.test(rel)) { sendJson(res, 404, { ok: false, error: "not found", code: "not_found" }); return; }
  const fp = path.join(ROOT, rel.replace(/^\/+/, ""));
  if (!fp.startsWith(ROOT)) { sendJson(res, 403, { ok: false, error: "forbidden", code: "forbidden" }); return; }
  fs.readFile(fp, function (err, buf) {
    if (err) { sendJson(res, 404, { ok: false, error: "not found", code: "not_found" }); return; }
    res.writeHead(200, {
      "Content-Type": MIME[path.extname(fp).toLowerCase()] || "application/octet-stream",
      "Content-Length": buf.length,
      "Cache-Control": "no-store"
    });
    res.end(buf);
  });
}

const server = http.createServer(async function (req, res) {
  let u;
  try { u = new URL(req.url, "http://127.0.0.1"); } catch (e) { sendJson(res, 400, { ok: false, error: "bad url" }); return; }
  const pathname = decodeURIComponent(u.pathname);

  /* 开发用 CORS：允许本地页面/端口联调 */
  res.setHeader("Access-Control-Allow-Origin", req.headers.origin || "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  if (req.method === "OPTIONS") { res.writeHead(204); res.end(); return; }

  if (pathname.startsWith("/api/school/")) {
    let body = {};
    if (req.method === "POST" || req.method === "PUT") {
      try {
        const raw = await readBody(req);
        body = raw ? JSON.parse(raw) : {};
      } catch (e) {
        sendJson(res, e && e.message === "too_large" ? 413 : 400,
          { ok: false, error: e && e.message === "too_large" ? "请求体过大" : "请求体不是合法 JSON", code: "bad_body" });
        return;
      }
    }
    const query = {};
    u.searchParams.forEach(function (v, k) { query[k] = v; });
    const out = await core.handle(store, {
      method: req.method, path: pathname, query: query, body: body,
      headers: { authorization: req.headers.authorization || "" }
    }, { now: Date.now, courseAtoms: COURSE_ATOMS });
    sendJson(res, out.status, out.body);
    return;
  }

  if (req.method === "GET") { serveStatic(req, res, pathname); return; }
  sendJson(res, 405, { ok: false, error: "method not allowed", code: "method_not_allowed" });
});

seed().then(function (cls) {
  server.listen(PORT, HOST, function () {
    console.log("校级演示服务（本地开发）已启动：http://" + HOST + ":" + PORT + "/");
    console.log("  学生端：http://" + HOST + ":" + PORT + "/index.html  （加入班级 → 班级码 " + cls.joinCode + "）");
    console.log("  教师端：http://" + HOST + ":" + PORT + "/teacher.html  （教师邀请码 TEACH2026；管理员邀请码 ADMIN2026）");
    console.log("  隐私说明：http://" + HOST + ":" + PORT + "/privacy.html");
    console.log("  数据库：" + DB_PATH + "  （仅本地开发；公网部署见 server/cloudflare 说明）");
  });
}).catch(function (e) {
  console.error("启动失败：", e);
  process.exit(1);
});

function shutdown() {
  try { server.close(); } catch (e) {}
  try { store.close(); } catch (e) {}
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
