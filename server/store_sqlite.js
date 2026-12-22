/* 校级服务端 · SQLite 存储适配（本地 dev_server 用；接口与 MemoryStore 一致，全部 async）
 * 需要 Node >= 22.5（内置 node:sqlite）。schema 与 Cloudflare D1 共用 schema.sql。 */
"use strict";
const fs = require("fs");
const path = require("path");

function createSqliteStore(dbPath) {
  const { DatabaseSync } = require("node:sqlite");
  const db = new DatabaseSync(dbPath || ":memory:");
  const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
  db.exec(schema);

  function mapTeacher(r) {
    if (!r) return null;
    return {
      id: r.id, name: r.name, email: r.email || "", role: r.role, status: r.status,
      inviteCode: r.invite_code || null, inviteExpiresAt: r.invite_expires_at || null, createdAt: r.created_at
    };
  }
  function mapClass(r) {
    if (!r) return null;
    return {
      id: r.id, name: r.name, courseId: r.course_id, courseName: r.course_name, term: r.term || "",
      joinCode: r.join_code, teacherId: r.teacher_id, active: !!r.active, createdAt: r.created_at
    };
  }
  function mapStudent(r) {
    if (!r) return null;
    return {
      id: r.id, classId: r.class_id, displayName: r.display_name, anonCode: r.anon_code,
      status: r.status, consentAt: r.consent_at, joinedAt: r.joined_at, deletedAt: r.deleted_at || null
    };
  }
  function mapAssignment(r) {
    if (!r) return null;
    let atoms = [];
    try { atoms = JSON.parse(r.atom_ids); } catch (e) { atoms = []; }
    return {
      id: r.id, classId: r.class_id, title: r.title, atomIds: atoms,
      dueAt: r.due_at || 0, createdBy: r.created_by, createdAt: r.created_at, active: !!r.active
    };
  }

  return {
    _db: db,
    close() { try { db.close(); } catch (e) {} },

    async createTeacher(t) {
      db.prepare("INSERT INTO teachers(id,name,email,role,status,invite_code,invite_expires_at,created_at) VALUES(?,?,?,?,?,?,?,?)")
        .run(t.id, t.name, t.email || null, t.role || "teacher", t.status || "active", t.inviteCode || null, t.inviteExpiresAt || null, t.createdAt || Date.now());
      return this.getTeacher(t.id);
    },
    async getTeacher(id) {
      return mapTeacher(db.prepare("SELECT * FROM teachers WHERE id=?").get(id));
    },
    async getTeacherByInvite(code) {
      return mapTeacher(db.prepare("SELECT * FROM teachers WHERE invite_code=? AND status='active'").get(code));
    },

    async createTeacherSession({ tokenHash, teacherId, createdAt }) {
      db.prepare("INSERT INTO teacher_sessions(token_hash,teacher_id,created_at,last_seen_at,revoked_at) VALUES(?,?,?,?,NULL)")
        .run(tokenHash, teacherId, createdAt, createdAt);
    },
    async getTeacherByTokenHash(tokenHash) {
      const r = db.prepare(
        "SELECT t.* FROM teacher_sessions s JOIN teachers t ON t.id=s.teacher_id " +
        "WHERE s.token_hash=? AND s.revoked_at IS NULL AND t.status='active'"
      ).get(tokenHash);
      if (!r) return null;
      db.prepare("UPDATE teacher_sessions SET last_seen_at=? WHERE token_hash=?").run(Date.now(), tokenHash);
      return mapTeacher(r);
    },

    async createClass(c) {
      db.prepare("INSERT INTO classes(id,name,course_id,course_name,term,join_code,teacher_id,active,created_at) VALUES(?,?,?,?,?,?,?,?,?)")
        .run(c.id, c.name, c.courseId || "gs", c.courseName || "高等数学", c.term || null, c.joinCode, c.teacherId, c.active === false ? 0 : 1, c.createdAt || Date.now());
      return this.getClass(c.id);
    },
    async getClass(id) {
      return mapClass(db.prepare("SELECT * FROM classes WHERE id=?").get(id));
    },
    async findClassByJoinCode(code) {
      return mapClass(db.prepare("SELECT * FROM classes WHERE join_code=? AND active=1").get(code));
    },
    async updateClass(id, patch) {
      const cur = await this.getClass(id);
      if (!cur) return null;
      const next = Object.assign({}, cur, patch);
      db.prepare("UPDATE classes SET name=?,course_id=?,course_name=?,term=?,join_code=?,active=? WHERE id=?")
        .run(next.name, next.courseId, next.courseName, next.term || null, next.joinCode, next.active ? 1 : 0, id);
      return this.getClass(id);
    },
    async listClassesByTeacher(teacherId) {
      return db.prepare("SELECT * FROM classes WHERE teacher_id=? ORDER BY created_at DESC").all(teacherId).map(mapClass);
    },

    async createStudent(s) {
      db.prepare("INSERT INTO students(id,class_id,display_name,anon_code,status,consent_at,joined_at,deleted_at) VALUES(?,?,?,?,?,?,?,?)")
        .run(s.id, s.classId, s.displayName, s.anonCode, s.status || "active", s.consentAt, s.joinedAt || Date.now(), s.deletedAt || null);
      return this.getStudent(s.id);
    },
    async getStudent(id) {
      return mapStudent(db.prepare("SELECT * FROM students WHERE id=?").get(id));
    },
    async listStudentsByClass(classId) {
      return db.prepare("SELECT * FROM students WHERE class_id=? ORDER BY joined_at ASC").all(classId).map(mapStudent);
    },
    async updateStudent(id, patch) {
      const cur = await this.getStudent(id);
      if (!cur) return null;
      const next = Object.assign({}, cur, patch);
      db.prepare("UPDATE students SET display_name=?,anon_code=?,status=?,deleted_at=? WHERE id=?")
        .run(next.displayName, next.anonCode, next.status, next.deletedAt || null, id);
      return this.getStudent(id);
    },

    async createStudentSession({ tokenHash, studentId, createdAt }) {
      db.prepare("INSERT INTO student_sessions(token_hash,student_id,created_at,last_seen_at,revoked_at) VALUES(?,?,?,?,NULL)")
        .run(tokenHash, studentId, createdAt, createdAt);
    },
    async getStudentByTokenHash(tokenHash) {
      const r = db.prepare(
        "SELECT st.* FROM student_sessions s JOIN students st ON st.id=s.student_id " +
        "WHERE s.token_hash=? AND s.revoked_at IS NULL AND st.status='active'"
      ).get(tokenHash);
      if (!r) return null;
      db.prepare("UPDATE student_sessions SET last_seen_at=? WHERE token_hash=?").run(Date.now(), tokenHash);
      return mapStudent(r);
    },
    async revokeStudentSessions(studentId) {
      db.prepare("UPDATE student_sessions SET revoked_at=? WHERE student_id=? AND revoked_at IS NULL").run(Date.now(), studentId);
    },

    async insertEvents(studentId, classId, list, receivedAt) {
      let accepted = 0, dup = 0;
      const stmt = db.prepare(
        "INSERT OR IGNORE INTO events(student_id,class_id,eid,at,code,num,ok,qid,coach,atom,device_id,src,received_at) " +
        "VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)"
      );
      db.exec("BEGIN");
      try {
        for (const ev of list) {
          const r = stmt.run(
            studentId, classId, ev.eid, ev.at, ev.code, ev.num, ev.ok ? 1 : 0,
            ev.qid || "", ev.coach ? JSON.stringify(ev.coach) : null,
            ev.atom || "", ev.deviceId || "", ev.src || "practice", receivedAt
          );
          if (r.changes > 0) accepted++; else dup++;
        }
        db.exec("COMMIT");
      } catch (e) {
        try { db.exec("ROLLBACK"); } catch (e2) {}
        throw e;
      }
      return { accepted, dup };
    },
    async listStudentEventsSince(studentId, sinceSeq) {
      return db.prepare("SELECT * FROM events WHERE student_id=? AND seq>? ORDER BY seq ASC").all(studentId, Number(sinceSeq) || 0);
    },
    async getStudentRev(studentId) {
      const r = db.prepare("SELECT MAX(seq) AS m FROM events WHERE student_id=?").get(studentId);
      return Number(r && r.m) || 0;
    },
    async listClassEvents(classId) {
      return db.prepare("SELECT * FROM events WHERE class_id=? ORDER BY seq ASC").all(classId);
    },
    async deleteStudentEvents(studentId) {
      db.prepare("DELETE FROM events WHERE student_id=?").run(studentId);
      db.prepare("DELETE FROM student_state WHERE student_id=?").run(studentId);
    },

    async getStudentState(studentId) {
      const r = db.prepare("SELECT * FROM student_state WHERE student_id=?").get(studentId);
      return r ? { rev: Number(r.rev) || 0, doc: r.doc, updatedAt: Number(r.updated_at) || 0 } : null;
    },
    async upsertStudentState(studentId, rev, doc, updatedAt) {
      db.prepare(
        "INSERT INTO student_state(student_id,rev,doc,updated_at) VALUES(?,?,?,?) " +
        "ON CONFLICT(student_id) DO UPDATE SET rev=excluded.rev, doc=excluded.doc, updated_at=excluded.updated_at"
      ).run(studentId, rev, doc, updatedAt);
    },

    async createAssignment(a) {
      db.prepare("INSERT INTO assignments(id,class_id,title,atom_ids,due_at,created_by,created_at,active) VALUES(?,?,?,?,?,?,?,?)")
        .run(a.id, a.classId, a.title, JSON.stringify(a.atomIds || []), a.dueAt || null, a.createdBy || "system", a.createdAt || Date.now(), 1);
      const r = db.prepare("SELECT * FROM assignments WHERE id=?").get(a.id);
      return mapAssignment(r);
    },
    async listAssignmentsByClass(classId) {
      return db.prepare("SELECT * FROM assignments WHERE class_id=? AND active=1 ORDER BY created_at DESC").all(classId).map(mapAssignment);
    },

    async createGrant(g) {
      db.prepare("INSERT INTO grants(id,student_id,teacher_id,scope,expires_at,created_at,revoked_at) VALUES(?,?,?,?,?,?,NULL)")
        .run(g.id, g.studentId, g.teacherId, g.scope || "report", g.expiresAt || null, g.createdAt || Date.now());
      return this.getGrant(g.id);
    },
    async getGrant(id) {
      const r = db.prepare("SELECT * FROM grants WHERE id=?").get(id);
      return r ? { id: r.id, studentId: r.student_id, teacherId: r.teacher_id, scope: r.scope, expiresAt: r.expires_at, createdAt: r.created_at, revokedAt: r.revoked_at } : null;
    },
    async findActiveGrant(studentId, teacherId, now) {
      const r = db.prepare(
        "SELECT * FROM grants WHERE student_id=? AND teacher_id=? AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at>?) ORDER BY created_at DESC LIMIT 1"
      ).get(studentId, teacherId, now || Date.now());
      return r ? { id: r.id, studentId: r.student_id, teacherId: r.teacher_id, scope: r.scope, expiresAt: r.expires_at, createdAt: r.created_at, revokedAt: r.revoked_at } : null;
    },
    async revokeGrant(id, at) {
      db.prepare("UPDATE grants SET revoked_at=? WHERE id=?").run(at || Date.now(), id);
      return this.getGrant(id);
    },

    async createCoursePack(p) {
      db.prepare(
        "INSERT INTO course_packs(id,code,name,subject,version,schema_version,status,manifest,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)"
      ).run(p.id, p.code, p.name, p.subject || "", p.version, p.schemaVersion || 1, p.status || "draft", JSON.stringify(p.manifest || p), p.createdBy || "", p.createdAt || Date.now());
      return this.getCoursePack(p.id);
    },
    async getCoursePack(id) {
      const r = db.prepare("SELECT * FROM course_packs WHERE id=?").get(id);
      if (!r) return null;
      let manifest = {};
      try { manifest = JSON.parse(r.manifest || "{}"); } catch (e) { manifest = {}; }
      return {
        id: r.id, code: r.code, name: r.name, subject: r.subject || "", version: r.version,
        schemaVersion: Number(r.schema_version) || 1, status: r.status, manifest: manifest,
        createdBy: r.created_by || "", createdAt: Number(r.created_at) || 0
      };
    },
    async listCoursePacks() {
      return db.prepare("SELECT * FROM course_packs ORDER BY created_at DESC").all().map(r => {
        let manifest = {};
        try { manifest = JSON.parse(r.manifest || "{}"); } catch (e) { manifest = {}; }
        return {
          id: r.id, code: r.code, name: r.name, subject: r.subject || "", version: r.version,
          schemaVersion: Number(r.schema_version) || 1, status: r.status, manifest: manifest,
          createdBy: r.created_by || "", createdAt: Number(r.created_at) || 0
        };
      });
    },
    async updateCoursePackStatus(id, status) {
      db.prepare("UPDATE course_packs SET status=? WHERE id=?").run(status, id);
      return this.getCoursePack(id);
    },

    async addAudit(entry) {
      db.prepare("INSERT INTO audit_logs(at,actor_role,actor_id,class_id,action,target,detail) VALUES(?,?,?,?,?,?,?)")
        .run(entry.at || Date.now(), entry.actorRole || "", entry.actorId || "", entry.classId || "", entry.action || "", entry.target || "", entry.detail || "");
    },
    async listAudits() {
      return db.prepare("SELECT * FROM audit_logs ORDER BY id ASC").all();
    }
  };
}

module.exports = { createSqliteStore };
