/* 校级服务端核心（S1：入班 / 会话 / 同步 / 退出 / 导出 / 健康检查）
 *
 * 特点：
 *   - 纯业务函数，不绑定运行环境：传入 store（Memory / SQLite / D1 同一接口）+ 请求即可；
 *   - 所有输入白名单校验；事件按 (student_id, eid) 幂等；同步返回 since 之后的增量；
 *   - 不收集学号/手机号；不存 AI Key；学生 token 只存 SHA-256；错误信息可读但不泄露内部细节。
 *
 * 用法（Node）：
 *   const core = require("./school_core.js");
 *   const res = await core.handle(store, { method:"POST", path:"/api/school/join", body:{...}, headers:{} });
 */
"use strict";
const crypto = require("crypto");
const stats = require("../school_stats.js");

const MAX_EVENTS_PER_SYNC = 500;
const MAX_STATE_BYTES = 64 * 1024;
const EVENT_AHEAD_MS = 2 * 86400000;
const JOIN_CODE_RE = /^[A-Z0-9]{4,16}$/;
const EID_RE = /^[A-Za-z0-9_.:-]{1,80}$/;
const ATOM_RE = /^[A-Za-z0-9_]{1,60}$/;
const CODE_RE = /^[A-Za-z0-9_\-]{1,40}$/;

class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function sha256(s) { return crypto.createHash("sha256").update(String(s)).digest("hex"); }
function rid(prefix, bytes) { return prefix + "_" + crypto.randomBytes(bytes || 12).toString("hex"); }
function nowMs(opts) { return typeof opts.now === "function" ? Number(opts.now()) : (Number(opts.now) || Date.now()); }
function isPlainObject(x) { return !!x && typeof x === "object" && !Array.isArray(x); }
function str(x, max) { return typeof x === "string" ? x.trim().slice(0, max) : ""; }
function intIn(v, lo, hi) { return typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi; }

function cleanNickname(raw) {
  let s = typeof raw === "string" ? raw : "";
  s = s.replace(/[\u0000-\u001f\u007f]/g, "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
  if (!s) throw new ApiError(400, "bad_nickname", "请填写昵称（1–16 个字）");
  if ([...s].length > 16) s = [...s].slice(0, 16).join("");
  return s;
}

function normalizeJoinCode(raw) {
  const s = str(raw, 32).toUpperCase();
  if (!JOIN_CODE_RE.test(s)) throw new ApiError(400, "bad_join_code", "班级码格式不对（4–16 位字母或数字）");
  return s;
}

function cleanCoach(raw) {
  if (raw == null) return null;
  if (!isPlainObject(raw)) throw new ApiError(400, "bad_event", "coach 字段格式不对");
  return {
    h: intIn(raw.h, 0, 4) ? raw.h : 0,
    r: raw.r === true || raw.r === 1,
    c: str(raw.c, 16),
    x: raw.x === true || raw.x === 1
  };
}

function normalizeEvent(raw, i, now) {
  if (!isPlainObject(raw)) throw new ApiError(400, "bad_event", "第 " + (i + 1) + " 条事件不是对象");
  const eid = str(raw.eid, 80);
  if (!EID_RE.test(eid)) throw new ApiError(400, "bad_event", "第 " + (i + 1) + " 条事件 eid 不合法");
  if (!intIn(raw.at, 1, now + EVENT_AHEAD_MS)) throw new ApiError(400, "bad_event", "第 " + (i + 1) + " 条事件时间不合法");
  const code = str(raw.code, 40);
  if (!CODE_RE.test(code)) throw new ApiError(400, "bad_event", "第 " + (i + 1) + " 条事件卷码不合法");
  if (!intIn(raw.num, 1, 100000)) throw new ApiError(400, "bad_event", "第 " + (i + 1) + " 条事件题号不合法");
  if (typeof raw.ok !== "boolean" && raw.ok !== 0 && raw.ok !== 1) throw new ApiError(400, "bad_event", "第 " + (i + 1) + " 条事件 ok 不合法");
  const atom = str(raw.atom, 60);
  if (atom && !ATOM_RE.test(atom)) throw new ApiError(400, "bad_event", "第 " + (i + 1) + " 条事件 atom 不合法");
  return {
    eid: eid,
    at: raw.at,
    code: code,
    num: raw.num,
    ok: raw.ok === true || raw.ok === 1,
    qid: str(raw.qid, 80),
    coach: cleanCoach(raw.coach),
    atom: atom,
    deviceId: str(raw.deviceId, 40),
    src: str(raw.src, 20) || "practice"
  };
}

function cleanStateDoc(raw) {
  if (!isPlainObject(raw)) throw new ApiError(400, "bad_state", "state.doc 必须是对象");
  const doc = {};
  if (isPlainObject(raw.teachingProgress)) {
    const tp = {};
    Object.keys(raw.teachingProgress).slice(0, 200).forEach(function (k) {
      if (typeof k !== "string" || k.length > 80) return;
      const v = raw.teachingProgress[k];
      if (!isPlainObject(v)) return;
      tp[k] = {
        at: Number(v.at) || 0,
        subject: str(v.subject, 30),
        kp: str(v.kp, 80),
        atom: ATOM_RE.test(String(v.atom || "")) ? String(v.atom) : "",
        status: ["testing", "passed", "failed", "error"].indexOf(v.status) >= 0 ? v.status : "",
        tries: Number(v.tries) || 0,
        cause: ["knowledge", "concept", "method", "execution", "reading", ""].indexOf(v.cause) >= 0 ? v.cause : "",
        causeSrc: v.causeSrc === "user" ? "user" : (v.causeSrc === "ai" ? "ai" : ""),
        causeAi: ["knowledge", "concept", "method", "execution", "reading", ""].indexOf(v.causeAi) >= 0 ? v.causeAi : ""
      };
    });
    doc.teachingProgress = tp;
  }
  if (isPlainObject(raw.prefs)) {
    const p = {};
    if (raw.prefs.dailyGoal != null) p.dailyGoal = Math.max(1, Math.min(200, Number(raw.prefs.dailyGoal) || 10));
    if (Array.isArray(raw.prefs.smartSubjects)) p.smartSubjects = raw.prefs.smartSubjects.filter(function (x) { return typeof x === "string"; }).slice(0, 8).map(function (x) { return x.slice(0, 20); });
    if (typeof raw.prefs.nickname === "string") p.nickname = raw.prefs.nickname.slice(0, 16);
    doc.prefs = p;
  }
  if (isPlainObject(raw.summary)) {
    doc.summary = {
      masteredCount: Math.max(0, Number(raw.summary.masteredCount) || 0),
      dueCount: Math.max(0, Number(raw.summary.dueCount) || 0)
    };
  }
  if (Buffer.byteLength(JSON.stringify(doc), "utf8") > MAX_STATE_BYTES) {
    throw new ApiError(413, "state_too_large", "状态文档过大（上限 64KB）");
  }
  return doc;
}

function rowToEnvelope(row) {
  let coach = row.coach;
  if (typeof coach === "string" && coach) { try { coach = JSON.parse(coach); } catch (e) { coach = null; } }
  return {
    eid: row.eid, at: Number(row.at), code: row.code, num: Number(row.num), ok: !!row.ok,
    qid: row.qid || "", coach: coach || null, atom: row.atom || "",
    deviceId: row.device_id || "", src: row.src || "practice", seq: Number(row.seq)
  };
}

function tokenFromReq(req) {
  const h = (req && req.headers) || {};
  const auth = h.authorization || h.Authorization || "";
  const m = /^Bearer\s+([A-Fa-f0-9]{32,128})$/.exec(String(auth).trim());
  return m ? m[1] : "";
}

async function requireStudent(store, req, opts) {
  const token = tokenFromReq(req);
  if (!token) throw new ApiError(401, "unauthorized", "请先加入班级");
  const student = await store.getStudentByTokenHash(sha256(token));
  if (!student) throw new ApiError(401, "unauthorized", "会话已失效，请重新加入班级");
  const cls = await store.getClass(student.classId);
  if (!cls || !cls.active) throw new ApiError(403, "class_closed", "班级已关闭");
  return { student, cls };
}

async function requireTeacher(store, req) {
  const token = tokenFromReq(req);
  if (!token) throw new ApiError(401, "unauthorized", "请先登录教师端");
  const teacher = await store.getTeacherByTokenHash(sha256(token));
  if (!teacher) throw new ApiError(401, "unauthorized", "教师会话已失效，请重新登录");
  return teacher;
}

function courseAtomsOf(opts) {
  return (opts && opts.courseAtoms && typeof opts.courseAtoms === "object") ? opts.courseAtoms : null;
}
function requireAdmin(teacher) {
  if (!teacher || teacher.role !== "admin") throw new ApiError(403, "forbidden", "需要管理员权限");
}
function stableStringify(v) {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(stableStringify).join(",") + "]";
  return "{" + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ":" + stableStringify(v[k]); }).join(",") + "}";
}
function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  return ("00000000" + h.toString(16)).slice(-8);
}
/* 课程包 v1 校验：schemaVersion=1；必须含来源、考点清单（≤300）、可选题-考点映射（≤5000） */
function validateCoursePack(raw) {
  if (!isPlainObject(raw)) throw new ApiError(400, "bad_pack", "课程包必须是对象");
  if (raw.schemaVersion !== 1) throw new ApiError(400, "bad_pack", "仅支持 schemaVersion=1 的课程包");
  const id = str(raw.id, 40);
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{2,40}$/.test(id)) throw new ApiError(400, "bad_pack", "课程包 id 不合法（3–40 位字母数字 . _ -）");
  const code = str(raw.code, 40);
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{2,40}$/.test(code)) throw new ApiError(400, "bad_pack", "课程包 code 不合法");
  const name = str(raw.name, 60);
  if (!name) throw new ApiError(400, "bad_pack", "请填写课程包名称");
  const subject = str(raw.subject, 20);
  if (!subject) throw new ApiError(400, "bad_pack", "请填写学科");
  const version = str(raw.version, 20);
  if (!/^[A-Za-z0-9._-]{1,20}$/.test(version)) throw new ApiError(400, "bad_pack", "课程包 version 不合法（如 2026.12.1）");
  const source = str(raw.source, 200);
  if (!source) throw new ApiError(400, "bad_pack", "必须写明来源（题库/网课/版权说明）");
  const scopeNote = str(raw.scopeNote, 200);
  if (!isPlainObject(raw.atoms)) throw new ApiError(400, "bad_pack", "缺少考点清单 atoms");
  const ak = Object.keys(raw.atoms);
  if (!ak.length || ak.length > 300) throw new ApiError(400, "bad_pack", "考点数量需在 1–300 之间");
  const atoms = {};
  for (const a of ak) {
    if (!ATOM_RE.test(a)) throw new ApiError(400, "bad_pack", "考点 id 不合法：" + String(a).slice(0, 30));
    const v = raw.atoms[a];
    const nm = typeof v === "string" ? v : (isPlainObject(v) ? str(v.name, 80) : "");
    if (!nm) throw new ApiError(400, "bad_pack", "考点缺少名称：" + a);
    atoms[a] = { name: nm };
  }
  let qatom = {};
  if (raw.qatom != null) {
    if (!isPlainObject(raw.qatom)) throw new ApiError(400, "bad_pack", "qatom 必须是对象");
    const qk = Object.keys(raw.qatom);
    if (qk.length > 5000) throw new ApiError(400, "bad_pack", "qatom 最多 5000 条");
    for (const key of qk) {
      if (!/^[A-Za-z0-9_-]{1,40}-\d{1,6}$/.test(key)) throw new ApiError(400, "bad_pack", "题-考点映射键不合法：" + key.slice(0, 30));
      const v = str(raw.qatom[key], 60);
      if (!atoms[v]) throw new ApiError(400, "bad_pack", "题-考点映射指向未收录考点：" + v.slice(0, 30));
      qatom[key] = v;
    }
  }
  const corePack = { schemaVersion: 1, id: id, code: code, name: name, subject: subject, version: version, source: source, scopeNote: scopeNote, atoms: atoms, qatom: qatom };
  corePack.checksum = "fnv1a:" + fnv1a(stableStringify(corePack));
  return corePack;
}
function packSummary(p) {
  const m = p.manifest || p;
  const atoms = (m && m.atoms && typeof m.atoms === "object") ? m.atoms : {};
  return {
    id: p.id, code: p.code, name: p.name, subject: p.subject || "", version: p.version,
    schemaVersion: p.schemaVersion || 1, status: p.status || "draft",
    source: (m && m.source) || "", scopeNote: (m && m.scopeNote) || "",
    atomsCount: Object.keys(atoms).length, qatomCount: (m && m.qatom) ? Object.keys(m.qatom).length : 0,
    checksum: (m && m.checksum) || "", createdAt: p.createdAt || 0
  };
}
function validAtomInCourse(atom, opts) {
  const ca = courseAtomsOf(opts);
  if (ca) return Object.prototype.hasOwnProperty.call(ca, atom);
  return ATOM_RE.test(atom);
}
function genJoinCode() {
  return ("G" + crypto.randomBytes(3).toString("hex").toUpperCase()).slice(0, 7);
}
async function uniqueJoinCode(store) {
  for (let i = 0; i < 20; i++) {
    const code = genJoinCode();
    const hit = await store.findClassByJoinCode(code);
    if (!hit) return code;
  }
  throw new ApiError(500, "server_error", "班级码生成失败，请重试");
}
function mapRowEvent(r) {
  let coach = r.coach;
  if (typeof coach === "string" && coach) { try { coach = JSON.parse(coach); } catch (e) { coach = null; } }
  return {
    studentId: r.student_id || r.studentId || "", at: Number(r.at) || 0,
    code: r.code, num: Number(r.num) || 0, ok: !!r.ok, qid: r.qid || "",
    coach: coach || null, atom: r.atom || ""
  };
}
function parseStateDoc(st) {
  if (!st || !st.doc) return null;
  if (typeof st.doc === "object") return st.doc;
  try { return JSON.parse(st.doc); } catch (e) { return null; }
}
async function requireOwnClass(store, teacher, classId) {
  const cls = await store.getClass(classId);
  if (!cls || cls.teacherId !== teacher.id) throw new ApiError(403, "forbidden", "无权访问该班级");
  return cls;
}
async function buildDashboard(store, cls, opts, now) {
  const all = await store.listStudentsByClass(cls.id);
  const students = all.filter(function (s) { return s.status === "active" && !s.deletedAt; });
  const ids = {};
  students.forEach(function (s) { ids[s.id] = 1; });
  const rows = await store.listClassEvents(cls.id);
  const events = rows.filter(function (r) { return ids[r.student_id]; }).map(mapRowEvent);
  const stateDocs = {};
  for (const s of students) {
    const st = await store.getStudentState(s.id);
    const doc = parseStateDoc(st);
    if (doc) stateDocs[s.id] = doc;
  }
  const agg = stats.aggregate({
    students: students.map(function (s) { return { id: s.id }; }),
    events: events, stateDocs: stateDocs, courseAtoms: courseAtomsOf(opts), now: now, minStudents: 5
  });
  return Object.assign({
    class: {
      id: cls.id, name: cls.name, courseId: cls.courseId, courseName: cls.courseName,
      term: cls.term || "", joinCode: cls.joinCode, active: !!cls.active, createdAt: cls.createdAt
    },
    nStudents: students.length, minStudents: 5
  }, agg);
}
function fmtPct(x) { return x == null ? "样本不足" : Math.round(x * 100) + "%"; }
function csvCell(v) {
  const s = String(v == null ? "" : v);
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function buildExportText(dash, format, now) {
  const atoms = Object.keys(dash.atoms || {}).map(function (k) { return dash.atoms[k]; }).filter(function (x) { return !x.suppressed; });
  const causes = dash.causes || {};
  const causeTxt = ["knowledge", "concept", "method", "execution", "reading"].map(function (c) { return c + " " + (causes[c] || 0); }).join(" · ");
  if (format === "csv") {
    const head = ["考点ID", "考点名", "有数据学生数", "事件数", "独立率", "提示后做对率", "看答案率", "答错率", "平均掌握度", "平均能想起", "待复习人数", "检验通过率", "主要错因"];
    const lines = [head.join(",")];
    atoms.forEach(function (a) {
      lines.push([
        a.atom, a.name, a.students, a.events, a.independentRate, a.hintedRate, a.revealedRate, a.failedRate,
        a.avgMastery, a.avgRecall, a.dueCount, a.checkPassRate == null ? "" : a.checkPassRate, a.topCause || ""
      ].map(csvCell).join(","));
    });
    return "\uFEFF" + lines.join("\r\n") + "\r\n";
  }
  let md = "# 班级聚合学情报告\n\n";
  md += "- 班级：" + dash.class.name + "（" + dash.class.courseName + "）\n";
  md += "- 生成时间：" + new Date(dash.generatedAt || now).toLocaleString() + "\n";
  md += "- 在册学生：" + dash.nStudents + " 人 · 近 7 天/有数据活跃：" + dash.nActive + " 人（最小展示样本 " + dash.minStudents + " 人）\n\n";
  md += "> 本报告只含**班级聚合数据**，不含学生姓名、原始答题流或个人明细；有数据学生 <5 人的考点按“样本不足”隐藏。\n\n";
  md += "## 一、班级整体\n- 独立作答率：" + fmtPct(dash.rates && dash.rates.independentRate) + "；提示后做对率：" + fmtPct(dash.rates && dash.rates.hintedRate) +
    "；看答案率：" + fmtPct(dash.rates && dash.rates.revealedRate) + "；答错率：" + fmtPct(dash.rates && dash.rates.failedRate) + "\n";
  md += "- 重复错率：" + fmtPct(dash.rates && dash.rates.repeatedErrorRate) + "；检验通过率：" + fmtPct(dash.checks && dash.checks.passRate) + "\n";
  md += "- 错因分布（五类）：" + causeTxt + "\n\n";
  md += "## 二、最可能忘的考点\n";
  if (!dash.topForgot || !dash.topForgot.length) md += "- 样本不足（需要 ≥5 名学生在同一考点有作答数据）\n";
  else dash.topForgot.forEach(function (x, i) {
    md += (i + 1) + ". **" + x.name + "**：能想起 " + fmtPct(x.avgRecall) + " · 掌握 " + fmtPct(x.avgMastery) + " · " + x.students + " 人有数据\n";
  });
  md += "\n## 三、讲评建议（规则草稿，请老师确认）\n";
  if (!dash.suggestions || !dash.suggestions.length) md += "- 样本不足，暂不生成建议\n";
  else dash.suggestions.forEach(function (s, i) {
    md += (i + 1) + ". **" + s.name + "**：" + s.advice + "（依据：" + s.basis + "；" + s.students + " 人有数据）\n";
  });
  md += "\n## 四、考点明细（仅展示 ≥5 人数据的考点；隐藏 " + (dash.suppressedAtoms ? dash.suppressedAtoms.length : 0) + " 个样本不足考点）\n";
  if (!atoms.length) md += "- 暂无满足展示条件的考点\n";
  else {
    md += "| 考点 | 学生数 | 独立率 | 提示后 | 看答案 | 答错 | 平均掌握 | 能想起 | 待复习 | 检验通过 | 主要错因 |\n|---|---|---|---|---|---|---|---|---|---|---|\n";
    atoms.forEach(function (a) {
      md += "| " + a.name + " | " + a.students + " | " + fmtPct(a.independentRate) + " | " + fmtPct(a.hintedRate) + " | " +
        fmtPct(a.revealedRate) + " | " + fmtPct(a.failedRate) + " | " + fmtPct(a.avgMastery) + " | " + fmtPct(a.avgRecall) + " | " +
        (a.dueCount || 0) + " | " + fmtPct(a.checkPassRate) + " | " + (a.topCause || "—") + " |\n";
    });
  }
  return md;
}

function publicClass(cls) {
  return { id: cls.id, name: cls.name, courseId: cls.courseId, courseName: cls.courseName, term: cls.term || "" };
}

function publicAssignments(list) {
  return (list || []).map(function (a) {
    let atoms = a.atomIds;
    if (typeof atoms === "string") { try { atoms = JSON.parse(atoms); } catch (e) { atoms = []; } }
    return {
      id: a.id, title: a.title, atomIds: Array.isArray(atoms) ? atoms : [],
      dueAt: Number(a.dueAt) || 0, createdAt: Number(a.createdAt) || 0
    };
  });
}

async function logAudit(store, entry, now) {
  try {
    await store.addAudit(Object.assign({ at: now, actorRole: "", actorId: "", classId: "", action: "", target: "", detail: "" }, entry));
  } catch (e) { /* 审计失败不影响主流程（但测试会检查是否写入） */ }
}

async function handle(store, req, opts) {
  opts = opts || {};
  const now = nowMs(opts);
  const method = String((req && req.method) || "GET").toUpperCase();
  const path = String((req && req.path) || "").split("?")[0].replace(/\/+$/, "") || "/";
  const body = (req && req.body && typeof req.body === "object") ? req.body : {};
  const query = (req && req.query) || {};

  try {
    /* ---- 健康检查 ---- */
    if (method === "GET" && path === "/api/school/health") {
      return { status: 200, body: { ok: true, data: { service: "school", time: now, version: 1 } } };
    }

    /* ---- 学生加入班级 ---- */
    if (method === "POST" && path === "/api/school/join") {
      if (body.consent !== true) throw new ApiError(400, "no_consent", "请先阅读并同意隐私说明");
      const nickname = cleanNickname(body.nickname);
      const joinCode = normalizeJoinCode(body.joinCode);
      const cls = await store.findClassByJoinCode(joinCode);
      if (!cls) throw new ApiError(404, "class_not_found", "班级码不对，或班级已关闭");
      let anonCode = "", student = null;
      for (let i = 0; i < 6; i++) {
        anonCode = "S-" + crypto.randomBytes(4).toString("hex").toUpperCase().slice(0, 6);
        const exists = (await store.listStudentsByClass(cls.id)).some(function (s) { return s.anonCode === anonCode; });
        if (!exists) break;
      }
      const token = crypto.randomBytes(32).toString("hex");
      student = await store.createStudent({
        id: rid("stu", 12), classId: cls.id, displayName: nickname, anonCode: anonCode,
        status: "active", consentAt: now, joinedAt: now, deletedAt: null
      });
      await store.createStudentSession({ tokenHash: sha256(token), studentId: student.id, createdAt: now });
      await logAudit(store, { at: now, actorRole: "student", actorId: student.id, classId: cls.id, action: "student_join", target: student.anonCode, detail: "" }, now);
      return {
        status: 200,
        body: {
          ok: true,
          data: {
            token: token, studentId: student.id, anonCode: student.anonCode,
            nickname: student.displayName, classId: cls.id, className: cls.name,
            courseName: cls.courseName, courseId: cls.courseId, rev: 0
          }
        }
      };
    }

    /* ---- 会话信息 ---- */
    if (method === "GET" && path === "/api/school/session") {
      const { student, cls } = await requireStudent(store, req, opts);
      const [assignments, rev, activeGrant] = await Promise.all([
        store.listAssignmentsByClass(cls.id),
        store.getStudentRev(student.id),
        store.findActiveGrant(student.id, cls.teacherId, now)
      ]);
      return {
        status: 200,
        body: {
          ok: true,
          data: {
            studentId: student.id, anonCode: student.anonCode, nickname: student.displayName,
            class: publicClass(cls), assignments: publicAssignments(assignments), serverRev: rev,
            grant: activeGrant ? { id: activeGrant.id, scope: activeGrant.scope, expiresAt: activeGrant.expiresAt } : null
          }
        }
      };
    }

    /* ---- 组合同步：上传 outbox + 可选状态文档 + 拉取增量 ---- */
    if (method === "POST" && (path === "/api/school/sync" || path === "/api/school/sync/push")) {
      const { student, cls } = await requireStudent(store, req, opts);
      const baseRev = Number(body.baseRev);
      if (!Number.isInteger(baseRev) || baseRev < 0) throw new ApiError(400, "bad_rev", "baseRev 不合法");
      const rawEvents = body.events == null ? [] : body.events;
      if (!Array.isArray(rawEvents)) throw new ApiError(400, "bad_events", "events 必须是数组");
      if (rawEvents.length > MAX_EVENTS_PER_SYNC) throw new ApiError(413, "too_many_events", "单次同步最多 " + MAX_EVENTS_PER_SYNC + " 条事件，请分批上传");
      const list = rawEvents.map(function (ev, i) { return normalizeEvent(ev, i, now); });

      let stateInfo = null;
      let stateStored = false, stateIgnored = false;
      if (body.state != null) {
        if (!isPlainObject(body.state)) throw new ApiError(400, "bad_state", "state 格式不对");
        const srev = Number(body.state.rev);
        if (!Number.isInteger(srev) || srev < 0) throw new ApiError(400, "bad_state", "state.rev 不合法");
        const doc = cleanStateDoc(body.state.doc);
        const cur = await store.getStudentState(student.id);
        if (cur && Number(cur.rev) > srev) {
          stateIgnored = true;
        } else {
          await store.upsertStudentState(student.id, srev, JSON.stringify(doc), now);
          stateStored = true;
        }
      }

      const ins = await store.insertEvents(student.id, cls.id, list, now);
      const rev = await store.getStudentRev(student.id);
      const rows = path === "/api/school/sync/push" ? [] : await store.listStudentEventsSince(student.id, baseRev);
      const serverState = await store.getStudentState(student.id);
      let serverDoc = null;
      if (serverState) {
        try { serverDoc = JSON.parse(serverState.doc); } catch (e) { serverDoc = null; }
      }
      if (path === "/api/school/sync" && (ins.accepted || stateStored)) {
        await logAudit(store, {
          at: now, actorRole: "student", actorId: student.id, classId: cls.id, action: "sync",
          target: "rev:" + rev, detail: JSON.stringify({ accepted: ins.accepted, dup: ins.dup, stateStored: stateStored })
        }, now);
      }
      return {
        status: 200,
        body: {
          ok: true,
          data: {
            rev: rev, accepted: ins.accepted, dup: ins.dup,
            events: rows.map(rowToEnvelope),
            state: serverState ? { rev: Number(serverState.rev), doc: serverDoc } : null,
            stateStored: stateStored, stateIgnored: stateIgnored
          }
        }
      };
    }

    /* ---- 只拉取 ---- */
    if (method === "GET" && path === "/api/school/sync/pull") {
      const { student, cls } = await requireStudent(store, req, opts);
      const since = Number(query.since || 0);
      if (!Number.isInteger(since) || since < 0) throw new ApiError(400, "bad_rev", "since 不合法");
      const [rows, rev, serverState] = await Promise.all([
        store.listStudentEventsSince(student.id, since),
        store.getStudentRev(student.id),
        store.getStudentState(student.id)
      ]);
      let doc = null;
      if (serverState) { try { doc = JSON.parse(serverState.doc); } catch (e) { doc = null; } }
      return {
        status: 200,
        body: {
          ok: true,
          data: {
            rev: rev, classId: cls.id, className: cls.name,
            events: rows.map(rowToEnvelope),
            state: serverState ? { rev: Number(serverState.rev), doc: doc } : null
          }
        }
      };
    }

    /* ---- 导出自己的云端数据 ---- */
    if (method === "GET" && path === "/api/school/export") {
      const { student, cls } = await requireStudent(store, req, opts);
      const rows = await store.listStudentEventsSince(student.id, 0);
      const st = await store.getStudentState(student.id);
      let doc = null;
      if (st) { try { doc = JSON.parse(st.doc); } catch (e) { doc = null; } }
      await logAudit(store, { at: now, actorRole: "student", actorId: student.id, classId: cls.id, action: "export", target: student.anonCode, detail: "" }, now);
      return {
        status: 200,
        body: {
          ok: true,
          data: {
            exportedAt: now, student: { id: student.id, anonCode: student.anonCode, nickname: student.displayName },
            class: publicClass(cls), events: rows.map(rowToEnvelope), state: st ? { rev: st.rev, doc: doc } : null
          }
        }
      };
    }

    /* ---- 退出班级（可选删除云端副本） ---- */
    if (method === "POST" && path === "/api/school/leave") {
      const { student, cls } = await requireStudent(store, req, opts);
      const deleteCloud = body.deleteCloud === true;
      await store.revokeStudentSessions(student.id);
      await store.updateStudent(student.id, { status: "left", deletedAt: now });
      if (deleteCloud) {
        await store.deleteStudentEvents(student.id);
      }
      await logAudit(store, {
        at: now, actorRole: "student", actorId: student.id, classId: cls.id, action: "student_leave",
        target: student.anonCode, detail: JSON.stringify({ deleteCloud: deleteCloud })
      }, now);
      return { status: 200, body: { ok: true, data: { left: true, cloudDeleted: deleteCloud } } };
    }

    /* ---- 学生授权教师查看个人报告（L2，可撤销/过期） ---- */
    if (method === "POST" && path === "/api/school/grant") {
      const { student, cls } = await requireStudent(store, req, opts);
      const scope = str(body.scope, 20) || "report";
      if (scope !== "report") throw new ApiError(400, "bad_scope", "仅支持授权查看个人报告");
      let expiresAt = Number(body.expiresAt);
      if (!Number.isFinite(expiresAt) || expiresAt <= 0) expiresAt = now + 7 * 86400000;
      if (expiresAt <= now || expiresAt > now + 365 * 86400000) throw new ApiError(400, "bad_expires", "授权有效期不合法");
      const g = await store.createGrant({
        id: rid("gr", 8), studentId: student.id, teacherId: cls.teacherId,
        scope: scope, expiresAt: expiresAt, createdAt: now, revokedAt: null
      });
      await logAudit(store, { at: now, actorRole: "student", actorId: student.id, classId: cls.id, action: "grant_create", target: g.id, detail: "" }, now);
      return { status: 200, body: { ok: true, data: { grantId: g.id, scope: g.scope, expiresAt: g.expiresAt } } };
    }
    {
      const gm = /^\/api\/school\/grant\/([^/]+)$/.exec(path);
      if (method === "DELETE" && gm) {
        const { student, cls } = await requireStudent(store, req, opts);
        const g = await store.getGrant(gm[1]);
        if (!g || g.studentId !== student.id) throw new ApiError(404, "not_found", "授权记录不存在");
        await store.revokeGrant(g.id, now);
        await logAudit(store, { at: now, actorRole: "student", actorId: student.id, classId: cls.id, action: "grant_revoke", target: g.id, detail: "" }, now);
        return { status: 200, body: { ok: true, data: { revoked: true } } };
      }
    }

    /* ---- 教师端：邀请码登录 ---- */
    if (method === "POST" && path === "/api/school/teacher/login") {
      const code = str(body.inviteCode, 40).toUpperCase();
      if (!code) throw new ApiError(400, "bad_invite", "请填写教师邀请码");
      const teacher = await store.getTeacherByInvite(code);
      if (!teacher || (teacher.inviteExpiresAt && Number(teacher.inviteExpiresAt) <= now)) {
        throw new ApiError(401, "bad_invite", "邀请码不正确或已失效");
      }
      const token = crypto.randomBytes(32).toString("hex");
      await store.createTeacherSession({ tokenHash: sha256(token), teacherId: teacher.id, createdAt: now });
      await logAudit(store, { at: now, actorRole: teacher.role, actorId: teacher.id, classId: "", action: "teacher_login", target: teacher.id, detail: "" }, now);
      return { status: 200, body: { ok: true, data: { token: token, teacher: { id: teacher.id, name: teacher.name, role: teacher.role } } } };
    }

    /* ---- 课程包 v1：教师查看已审核列表；管理员创建草稿/审核 ---- */
    if (method === "GET" && path === "/api/school/teacher/course-packs") {
      const teacher = await requireTeacher(store, req);
      const all = await store.listCoursePacks();
      const list = all.filter(function (p) { return teacher.role === "admin" ? true : p.status === "approved"; });
      list.sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
      return { status: 200, body: { ok: true, data: { packs: list.map(packSummary) } } };
    }
    if (method === "POST" && path === "/api/school/admin/course-packs") {
      const teacher = await requireTeacher(store, req);
      requireAdmin(teacher);
      const pack = validateCoursePack(body.pack != null ? body.pack : body);
      const exists = await store.getCoursePack(pack.id);
      if (exists) throw new ApiError(409, "pack_exists", "课程包 id 已存在（请升级 version 或换 id）");
      const stored = await store.createCoursePack({
        id: pack.id, code: pack.code, name: pack.name, subject: pack.subject, version: pack.version,
        schemaVersion: 1, status: "draft", manifest: pack, createdBy: teacher.id, createdAt: now
      });
      await logAudit(store, { at: now, actorRole: teacher.role, actorId: teacher.id, classId: "", action: "course_pack_create", target: pack.id, detail: JSON.stringify({ version: pack.version }) }, now);
      return { status: 200, body: { ok: true, data: { pack: packSummary(stored) } } };
    }
    {
      const pm = /^\/api\/school\/admin\/course-packs\/([^/]+)\/approve$/.exec(path);
      if (method === "POST" && pm) {
        const teacher = await requireTeacher(store, req);
        requireAdmin(teacher);
        const cur = await store.getCoursePack(pm[1]);
        if (!cur) throw new ApiError(404, "not_found", "课程包不存在");
        let validated = null;
        try { validated = validateCoursePack(cur.manifest || cur); } catch (e) {
          throw new ApiError(400, "bad_pack", "课程包校验未通过，不能审核：" + (e && e.message ? e.message : ""));
        }
        const updated = await store.updateCoursePackStatus(cur.id, "approved");
        if (updated && validated) updated.manifest = validated;
        await logAudit(store, { at: now, actorRole: teacher.role, actorId: teacher.id, classId: "", action: "course_pack_approve", target: cur.id, detail: JSON.stringify({ version: cur.version, atoms: Object.keys(validated.atoms).length }) }, now);
        return { status: 200, body: { ok: true, data: { pack: packSummary(Object.assign({}, updated, { manifest: validated })) } } };
      }
    }

    /* ---- 教师端：本课程考点列表（用于布置任务） ---- */
    if (method === "GET" && path === "/api/school/teacher/course-atoms") {
      await requireTeacher(store, req);
      const ca = courseAtomsOf(opts) || {};
      const list = Object.keys(ca).map(function (id) {
        const v = ca[id];
        return { id: id, name: (v && typeof v === "object" && v.name) ? String(v.name) : String(v || id) };
      }).sort(function (a, b) { return a.name.localeCompare(b.name, "zh-CN"); });
      return { status: 200, body: { ok: true, data: { courseId: "gs", courseName: "高等数学", atoms: list } } };
    }

    /* ---- 教师端：我的班级 / 新建班级 ---- */
    if (path === "/api/school/teacher/classes") {
      const teacher = await requireTeacher(store, req);
      if (method === "GET") {
        const classes = await store.listClassesByTeacher(teacher.id);
        const out = [];
        for (const c of classes) {
          const sts = await store.listStudentsByClass(c.id);
          out.push({
            id: c.id, name: c.name, courseId: c.courseId, courseName: c.courseName, term: c.term || "",
            joinCode: c.joinCode, active: !!c.active, createdAt: c.createdAt,
            studentCount: sts.filter(function (s) { return s.status === "active" && !s.deletedAt; }).length
          });
        }
        out.sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
        return { status: 200, body: { ok: true, data: { classes: out } } };
      }
      if (method === "POST") {
        let name = String(body.name == null ? "" : body.name).replace(/[\u0000-\u001f\u007f]/g, "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
        if (!name) throw new ApiError(400, "bad_class_name", "请填写班级名称（1–30 个字）");
        if ([...name].length > 30) name = [...name].slice(0, 30).join("");
        const courseId = str(body.courseId, 20) || "gs";
        if (courseId !== "gs") throw new ApiError(400, "course_not_supported", "首版仅开放高等数学（gs）");
        const joinCode = await uniqueJoinCode(store);
        const cls = await store.createClass({
          id: rid("cls", 8), name: name, courseId: "gs", courseName: "高等数学",
          term: str(body.term, 20), joinCode: joinCode, teacherId: teacher.id, active: true, createdAt: now
        });
        await logAudit(store, { at: now, actorRole: teacher.role, actorId: teacher.id, classId: cls.id, action: "class_create", target: cls.id, detail: "" }, now);
        return {
          status: 200,
          body: { ok: true, data: { class: { id: cls.id, name: cls.name, courseId: cls.courseId, courseName: cls.courseName, term: cls.term || "", joinCode: cls.joinCode, createdAt: cls.createdAt, studentCount: 0 } } }
        };
      }
    }

    /* ---- 教师端：单个班级下的操作 ---- */
    {
      const mm = /^\/api\/school\/teacher\/classes\/([^/]+)\/(rotate-code|assignments|dashboard|students|export|suggestions)$/.exec(path);
      if (mm) {
        const teacher = await requireTeacher(store, req);
        const classId = mm[1], action = mm[2];
        const cls = await requireOwnClass(store, teacher, classId);

        if (action === "rotate-code" && method === "POST") {
          const joinCode = await uniqueJoinCode(store);
          await store.updateClass(cls.id, { joinCode: joinCode });
          await logAudit(store, { at: now, actorRole: teacher.role, actorId: teacher.id, classId: cls.id, action: "class_rotate_code", target: cls.id, detail: "" }, now);
          return { status: 200, body: { ok: true, data: { joinCode: joinCode } } };
        }

        if (action === "assignments" && method === "POST") {
          let title = String(body.title == null ? "" : body.title).replace(/[\u0000-\u001f\u007f]/g, "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
          if (!title) throw new ApiError(400, "bad_title", "请填写任务标题（1–40 个字）");
          if ([...title].length > 40) title = [...title].slice(0, 40).join("");
          const rawAtoms = Array.isArray(body.atomIds) ? body.atomIds : [];
          if (rawAtoms.length > 8) throw new ApiError(400, "bad_atom", "单次最多布置 8 个考点");
          const atoms = [];
          for (const a of rawAtoms) {
            const id = str(a, 60);
            if (!id) continue;
            if (!ATOM_RE.test(id) || !validAtomInCourse(id, opts)) throw new ApiError(400, "bad_atom", "考点不在本课程包内：" + id.slice(0, 30));
            if (atoms.indexOf(id) < 0) atoms.push(id);
          }
          if (!atoms.length) throw new ApiError(400, "bad_atom", "请至少选择 1 个考点");
          if (atoms.length > 8) throw new ApiError(400, "bad_atom", "单次最多布置 8 个考点");
          const dueAt = (body.dueAt == null || body.dueAt === "") ? null : Number(body.dueAt);
          if (dueAt != null && (!Number.isFinite(dueAt) || dueAt < now - 1000)) throw new ApiError(400, "bad_due", "截止时间不合法");
          const asg = await store.createAssignment({
            id: rid("asg", 8), classId: cls.id, title: title, atomIds: atoms,
            dueAt: dueAt, createdBy: teacher.id, createdAt: now
          });
          await logAudit(store, { at: now, actorRole: teacher.role, actorId: teacher.id, classId: cls.id, action: "assignment_create", target: asg.id, detail: JSON.stringify({ atoms: atoms.length }) }, now);
          return { status: 200, body: { ok: true, data: { assignment: { id: asg.id, title: asg.title, atomIds: asg.atomIds, dueAt: asg.dueAt || 0, createdAt: asg.createdAt } } } };
        }

        if (action === "dashboard" && method === "GET") {
          const dash = await buildDashboard(store, cls, opts, now);
          await logAudit(store, { at: now, actorRole: teacher.role, actorId: teacher.id, classId: cls.id, action: "view_dashboard", target: cls.id, detail: "" }, now);
          return { status: 200, body: { ok: true, data: dash } };
        }

        if (action === "students" && method === "GET") {
          const all = await store.listStudentsByClass(cls.id);
          const list = [];
          for (const s of all) {
            if (s.status !== "active" || s.deletedAt) continue;
            const g = await store.findActiveGrant(s.id, teacher.id, now);
            list.push({ anonCode: s.anonCode, displayName: s.displayName, status: s.status, authorized: !!g });
          }
          return { status: 200, body: { ok: true, data: { classId: cls.id, count: list.length, students: list } } };
        }

        if (action === "suggestions" && method === "POST") {
          const dash = await buildDashboard(store, cls, opts, now);
          return { status: 200, body: { ok: true, data: { suggestions: dash.suggestions, generatedAt: now } } };
        }

        if (action === "export" && method === "GET") {
          const fmt = (str(query.format, 10) || "md").toLowerCase() === "csv" ? "csv" : "md";
          const dash = await buildDashboard(store, cls, opts, now);
          const text = buildExportText(dash, fmt, now);
          const safeName = cls.name.replace(/[\\/:*?"<>|\s]+/g, "_").slice(0, 20) || "class";
          await logAudit(store, { at: now, actorRole: teacher.role, actorId: teacher.id, classId: cls.id, action: "export_report", target: fmt, detail: "" }, now);
          return {
            status: 200,
            body: { ok: true, data: { format: fmt, filename: "班级学情-" + safeName + (fmt === "csv" ? ".csv" : ".md"), mime: fmt === "csv" ? "text/csv;charset=utf-8" : "text/markdown;charset=utf-8", text: text } }
          };
        }
      }
    }

    /* ---- 教师端：查看某个学生个人报告（L2：仅学生授权后） ---- */
    {
      const rm = /^\/api\/school\/teacher\/classes\/([^/]+)\/students\/([^/]+)\/report$/.exec(path);
      if (method === "GET" && rm) {
        const teacher = await requireTeacher(store, req);
        const cls = await requireOwnClass(store, teacher, rm[1]);
        const anonCode = rm[2];
        const list = await store.listStudentsByClass(cls.id);
        const student = list.filter(function (s) { return s.anonCode === anonCode && s.status === "active"; })[0];
        if (!student) throw new ApiError(404, "not_found", "学生不存在");
        const grant = await store.findActiveGrant(student.id, teacher.id, now);
        if (!grant) throw new ApiError(403, "no_grant", "学生尚未授权查看个人明细");
        const rows = (await store.listClassEvents(cls.id)).filter(function (r) { return r.student_id === student.id; }).map(mapRowEvent);
        const st = await store.getStudentState(student.id);
        const doc = parseStateDoc(st);
        const stateDocs = {};
        if (doc) stateDocs[student.id] = doc;
        const report = stats.aggregate({
          students: [{ id: student.id }], events: rows, stateDocs: stateDocs,
          courseAtoms: courseAtomsOf(opts), now: now, minStudents: 1
        });
        await logAudit(store, { at: now, actorRole: teacher.role, actorId: teacher.id, classId: cls.id, action: "view_student_report", target: student.anonCode, detail: JSON.stringify({ grantId: grant.id }) }, now);
        return {
          status: 200,
          body: {
            ok: true,
            data: {
              student: { anonCode: student.anonCode, displayName: student.displayName, status: student.status },
              authorized: true, grantId: grant.id, report: report
            }
          }
        };
      }
    }

    /* ---- 未知路由 ---- */
    throw new ApiError(404, "not_found", "接口不存在");
  } catch (e) {
    if (e instanceof ApiError) {
      return { status: e.status, body: { ok: false, error: e.message, code: e.code } };
    }
    return { status: 500, body: { ok: false, error: "服务暂时不可用，请稍后重试", code: "server_error" } };
  }
}

module.exports = {
  handle: handle,
  ApiError: ApiError,
  _internals: {
    sha256, normalizeEvent, cleanStateDoc, cleanNickname, normalizeJoinCode, tokenFromReq, rowToEnvelope,
    validateCoursePack, packSummary, fnv1a, stableStringify
  }
};
