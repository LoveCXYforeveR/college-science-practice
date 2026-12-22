/* Cloudflare D1 存储适配（与 MemoryStore / SqliteStore 同一接口，全部 async）
 * 需在 Pages Functions 中绑定 D1：变量名 DB（见 README）。
 * 说明：基于 D1 prepare()/bind()/first()/all()/run() API；本地 dev_server 使用 SqliteStore（同 schema）。
 */
"use strict";

function createD1Store(envOrDb) {
  const db = envOrDb && envOrDb.DB ? envOrDb.DB : envOrDb;
  if (!db || typeof db.prepare !== "function") throw new Error("D1 binding DB 未配置");

  async function one(sql, args) {
    const stmt = args && args.length ? db.prepare(sql).bind.apply(db.prepare(sql), args) : db.prepare(sql);
    return stmt.first();
  }
  async function all(sql, args) {
    const stmt = args && args.length ? db.prepare(sql).bind.apply(db.prepare(sql), args) : db.prepare(sql);
    const r = await stmt.all();
    return (r && r.results) || [];
  }
  async function run(sql, args) {
    const stmt = args && args.length ? db.prepare(sql).bind.apply(db.prepare(sql), args) : db.prepare(sql);
    return stmt.run();
  }
  function mapTeacher(r) {
    return r ? { id: r.id, name: r.name, email: r.email || "", role: r.role, status: r.status, inviteCode: r.invite_code || null, inviteExpiresAt: r.invite_expires_at || null, createdAt: r.created_at } : null;
  }
  function mapClass(r) {
    return r ? { id: r.id, name: r.name, courseId: r.course_id, courseName: r.course_name, term: r.term || "", joinCode: r.join_code, teacherId: r.teacher_id, active: !!r.active, createdAt: r.created_at } : null;
  }
  function mapStudent(r) {
    return r ? { id: r.id, classId: r.class_id, displayName: r.display_name, anonCode: r.anon_code, status: r.status, consentAt: r.consent_at, joinedAt: r.joined_at, deletedAt: r.deleted_at || null } : null;
  }
  function mapAssignment(r) {
    let atoms = [];
    try { atoms = JSON.parse(r.atom_ids); } catch (e) { atoms = []; }
    return { id: r.id, classId: r.class_id, title: r.title, atomIds: atoms, dueAt: r.due_at || 0, createdBy: r.created_by, createdAt: r.created_at, active: !!r.active };
  }
  function mapGrant(r) {
    return r ? { id: r.id, studentId: r.student_id, teacherId: r.teacher_id, scope: r.scope, expiresAt: r.expires_at, createdAt: r.created_at, revokedAt: r.revoked_at } : null;
  }
  function mapPack(r) {
    if (!r) return null;
    let manifest = {};
    try { manifest = JSON.parse(r.manifest || "{}"); } catch (e) { manifest = {}; }
    return { id: r.id, code: r.code, name: r.name, subject: r.subject || "", version: r.version, schemaVersion: Number(r.schema_version) || 1, status: r.status, manifest: manifest, createdBy: r.created_by || "", createdAt: Number(r.created_at) || 0 };
  }

  const store = {
    async createTeacher(t) {
      await run("INSERT INTO teachers(id,name,email,role,status,invite_code,invite_expires_at,created_at) VALUES(?,?,?,?,?,?,?,?)",
        [t.id, t.name, t.email || null, t.role || "teacher", t.status || "active", t.inviteCode || null, t.inviteExpiresAt || null, t.createdAt || Date.now()]);
      return store.getTeacher(t.id);
    },
    async getTeacher(id) { return mapTeacher(await one("SELECT * FROM teachers WHERE id=?", [id])); },
    async getTeacherByInvite(code) { return mapTeacher(await one("SELECT * FROM teachers WHERE invite_code=? AND status='active'", [code])); },
    async createTeacherSession({ tokenHash, teacherId, createdAt }) {
      await run("INSERT INTO teacher_sessions(token_hash,teacher_id,created_at,last_seen_at,revoked_at) VALUES(?,?,?,?,NULL)", [tokenHash, teacherId, createdAt, createdAt]);
    },
    async getTeacherByTokenHash(tokenHash) {
      const r = await one("SELECT t.* FROM teacher_sessions s JOIN teachers t ON t.id=s.teacher_id WHERE s.token_hash=? AND s.revoked_at IS NULL AND t.status='active'", [tokenHash]);
      if (!r) return null;
      await run("UPDATE teacher_sessions SET last_seen_at=? WHERE token_hash=?", [Date.now(), tokenHash]);
      return mapTeacher(r);
    },

    async createClass(c) {
      await run("INSERT INTO classes(id,name,course_id,course_name,term,join_code,teacher_id,active,created_at) VALUES(?,?,?,?,?,?,?,?,?)",
        [c.id, c.name, c.courseId || "gs", c.courseName || "高等数学", c.term || null, c.joinCode, c.teacherId, c.active === false ? 0 : 1, c.createdAt || Date.now()]);
      return store.getClass(c.id);
    },
    async getClass(id) { return mapClass(await one("SELECT * FROM classes WHERE id=?", [id])); },
    async findClassByJoinCode(code) { return mapClass(await one("SELECT * FROM classes WHERE join_code=? AND active=1", [code])); },
    async updateClass(id, patch) {
      const cur = await store.getClass(id);
      if (!cur) return null;
      const n = Object.assign({}, cur, patch);
      await run("UPDATE classes SET name=?,course_id=?,course_name=?,term=?,join_code=?,active=? WHERE id=?", [n.name, n.courseId, n.courseName, n.term || null, n.joinCode, n.active ? 1 : 0, id]);
      return store.getClass(id);
    },
    async listClassesByTeacher(teacherId) { return (await all("SELECT * FROM classes WHERE teacher_id=? ORDER BY created_at DESC", [teacherId])).map(mapClass); },

    async createStudent(s) {
      await run("INSERT INTO students(id,class_id,display_name,anon_code,status,consent_at,joined_at,deleted_at) VALUES(?,?,?,?,?,?,?,?)",
        [s.id, s.classId, s.displayName, s.anonCode, s.status || "active", s.consentAt, s.joinedAt || Date.now(), s.deletedAt || null]);
      return store.getStudent(s.id);
    },
    async getStudent(id) { return mapStudent(await one("SELECT * FROM students WHERE id=?", [id])); },
    async listStudentsByClass(classId) { return (await all("SELECT * FROM students WHERE class_id=? ORDER BY joined_at ASC", [classId])).map(mapStudent); },
    async updateStudent(id, patch) {
      const cur = await store.getStudent(id);
      if (!cur) return null;
      const n = Object.assign({}, cur, patch);
      await run("UPDATE students SET display_name=?,anon_code=?,status=?,deleted_at=? WHERE id=?", [n.displayName, n.anonCode, n.status, n.deletedAt || null, id]);
      return store.getStudent(id);
    },

    async createStudentSession({ tokenHash, studentId, createdAt }) {
      await run("INSERT INTO student_sessions(token_hash,student_id,created_at,last_seen_at,revoked_at) VALUES(?,?,?,?,NULL)", [tokenHash, studentId, createdAt, createdAt]);
    },
    async getStudentByTokenHash(tokenHash) {
      const r = await one("SELECT st.* FROM student_sessions s JOIN students st ON st.id=s.student_id WHERE s.token_hash=? AND s.revoked_at IS NULL AND st.status='active'", [tokenHash]);
      if (!r) return null;
      await run("UPDATE student_sessions SET last_seen_at=? WHERE token_hash=?", [Date.now(), tokenHash]);
      return mapStudent(r);
    },
    async revokeStudentSessions(studentId) { await run("UPDATE student_sessions SET revoked_at=? WHERE student_id=? AND revoked_at IS NULL", [Date.now(), studentId]); },

    async insertEvents(studentId, classId, list, receivedAt) {
      let accepted = 0, dup = 0;
      for (const ev of list) {
        const r = await run(
          "INSERT OR IGNORE INTO events(student_id,class_id,eid,at,code,num,ok,qid,coach,atom,device_id,src,received_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
          [studentId, classId, ev.eid, ev.at, ev.code, ev.num, ev.ok ? 1 : 0, ev.qid || "", ev.coach ? JSON.stringify(ev.coach) : null, ev.atom || "", ev.deviceId || "", ev.src || "practice", receivedAt]
        );
        const ch = (r && r.meta && Number(r.meta.changes)) || 0;
        if (ch > 0) accepted++; else dup++;
      }
      return { accepted, dup };
    },
    async listStudentEventsSince(studentId, sinceSeq) { return all("SELECT * FROM events WHERE student_id=? AND seq>? ORDER BY seq ASC", [studentId, Number(sinceSeq) || 0]); },
    async getStudentRev(studentId) {
      const r = await one("SELECT MAX(seq) AS m FROM events WHERE student_id=?", [studentId]);
      return Number(r && r.m) || 0;
    },
    async listClassEvents(classId) { return all("SELECT * FROM events WHERE class_id=? ORDER BY seq ASC", [classId]); },
    async deleteStudentEvents(studentId) {
      await run("DELETE FROM events WHERE student_id=?", [studentId]);
      await run("DELETE FROM student_state WHERE student_id=?", [studentId]);
    },

    async getStudentState(studentId) {
      const r = await one("SELECT * FROM student_state WHERE student_id=?", [studentId]);
      return r ? { rev: Number(r.rev) || 0, doc: r.doc, updatedAt: Number(r.updated_at) || 0 } : null;
    },
    async upsertStudentState(studentId, rev, doc, updatedAt) {
      await run("INSERT INTO student_state(student_id,rev,doc,updated_at) VALUES(?,?,?,?) ON CONFLICT(student_id) DO UPDATE SET rev=excluded.rev, doc=excluded.doc, updated_at=excluded.updated_at",
        [studentId, rev, doc, updatedAt]);
    },

    async createAssignment(a) {
      await run("INSERT INTO assignments(id,class_id,title,atom_ids,due_at,created_by,created_at,active) VALUES(?,?,?,?,?,?,?,?)",
        [a.id, a.classId, a.title, JSON.stringify(a.atomIds || []), a.dueAt || null, a.createdBy || "system", a.createdAt || Date.now(), 1]);
      return mapAssignment(await one("SELECT * FROM assignments WHERE id=?", [a.id]));
    },
    async listAssignmentsByClass(classId) { return (await all("SELECT * FROM assignments WHERE class_id=? AND active=1 ORDER BY created_at DESC", [classId])).map(mapAssignment); },

    async createGrant(g) {
      await run("INSERT INTO grants(id,student_id,teacher_id,scope,expires_at,created_at,revoked_at) VALUES(?,?,?,?,?,?,NULL)",
        [g.id, g.studentId, g.teacherId, g.scope || "report", g.expiresAt || null, g.createdAt || Date.now()]);
      return store.getGrant(g.id);
    },
    async getGrant(id) { return mapGrant(await one("SELECT * FROM grants WHERE id=?", [id])); },
    async findActiveGrant(studentId, teacherId, now) {
      return mapGrant(await one("SELECT * FROM grants WHERE student_id=? AND teacher_id=? AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at>?) ORDER BY created_at DESC LIMIT 1", [studentId, teacherId, now || Date.now()]));
    },
    async revokeGrant(id, at) {
      await run("UPDATE grants SET revoked_at=? WHERE id=?", [at || Date.now(), id]);
      return store.getGrant(id);
    },

    async createCoursePack(p) {
      await run("INSERT INTO course_packs(id,code,name,subject,version,schema_version,status,manifest,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)",
        [p.id, p.code, p.name, p.subject || "", p.version, p.schemaVersion || 1, p.status || "draft", JSON.stringify(p.manifest || p), p.createdBy || "", p.createdAt || Date.now()]);
      return store.getCoursePack(p.id);
    },
    async getCoursePack(id) { return mapPack(await one("SELECT * FROM course_packs WHERE id=?", [id])); },
    async listCoursePacks() { return (await all("SELECT * FROM course_packs ORDER BY created_at DESC")).map(mapPack); },
    async updateCoursePackStatus(id, status) {
      await run("UPDATE course_packs SET status=? WHERE id=?", [status, id]);
      return store.getCoursePack(id);
    },

    async addAudit(entry) {
      await run("INSERT INTO audit_logs(at,actor_role,actor_id,class_id,action,target,detail) VALUES(?,?,?,?,?,?,?)",
        [entry.at || Date.now(), entry.actorRole || "", entry.actorId || "", entry.classId || "", entry.action || "", entry.target || "", entry.detail || ""]);
    },
    async listAudits() { return all("SELECT * FROM audit_logs ORDER BY id ASC"); }
  };
  return store;
}

module.exports = { createD1Store };
