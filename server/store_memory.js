/* 校级服务端 · 内存存储适配（仅测试/本地演示用；接口与 SQLite/D1 一致，全部 async） */
"use strict";

function createMemoryStore() {
  const state = {
    teachers: new Map(),
    teacherSessions: new Map(),
    classes: new Map(),
    students: new Map(),
    sessions: new Map(),
    events: [],            // {seq, student_id, class_id, ...}
    seq: 0,
    states: new Map(),     // studentId -> {rev, doc, updatedAt}
    assignments: [],
    grants: new Map(),
    coursePacks: new Map(),
    audits: []
  };
  const clone = (x) => (x == null ? x : JSON.parse(JSON.stringify(x)));

  return {
    _state: state,
    async createTeacher(t) {
      state.teachers.set(t.id, Object.assign({ role: "teacher", status: "active", createdAt: Date.now() }, t));
      return clone(state.teachers.get(t.id));
    },
    async getTeacher(id) { return clone(state.teachers.get(id) || null); },
    async getTeacherByInvite(code) {
      for (const t of state.teachers.values()) {
        if (t.inviteCode && t.inviteCode === code && t.status === "active") return clone(t);
      }
      return null;
    },

    async createTeacherSession({ tokenHash, teacherId, createdAt }) {
      state.teacherSessions.set(tokenHash, { tokenHash, teacherId, createdAt, lastSeenAt: createdAt, revokedAt: null });
    },
    async getTeacherByTokenHash(tokenHash) {
      const sess = state.teacherSessions.get(tokenHash);
      if (!sess || sess.revokedAt) return null;
      const t = state.teachers.get(sess.teacherId);
      if (!t || t.status !== "active") return null;
      sess.lastSeenAt = Date.now();
      return clone(t);
    },

    async createClass(c) {
      state.classes.set(c.id, Object.assign({ active: true, createdAt: Date.now() }, c));
      return clone(state.classes.get(c.id));
    },
    async getClass(id) { return clone(state.classes.get(id) || null); },
    async findClassByJoinCode(code) {
      for (const c of state.classes.values()) {
        if (c.joinCode === code && c.active) return clone(c);
      }
      return null;
    },
    async updateClass(id, patch) {
      const c = state.classes.get(id);
      if (!c) return null;
      Object.assign(c, patch);
      return clone(c);
    },
    async listClassesByTeacher(teacherId) {
      return [...state.classes.values()].filter(c => c.teacherId === teacherId).map(clone);
    },

    async createStudent(s) {
      const row = Object.assign({ status: "active", joinedAt: Date.now(), deletedAt: null }, s);
      state.students.set(row.id, row);
      return clone(row);
    },
    async getStudent(id) { return clone(state.students.get(id) || null); },
    async listStudentsByClass(classId) {
      return [...state.students.values()].filter(s => s.classId === classId).map(clone);
    },
    async updateStudent(id, patch) {
      const s = state.students.get(id);
      if (!s) return null;
      Object.assign(s, patch);
      return clone(s);
    },

    async createStudentSession({ tokenHash, studentId, createdAt }) {
      state.sessions.set(tokenHash, { tokenHash, studentId, createdAt, lastSeenAt: createdAt, revokedAt: null });
    },
    async getStudentByTokenHash(tokenHash) {
      const sess = state.sessions.get(tokenHash);
      if (!sess || sess.revokedAt) return null;
      const s = state.students.get(sess.studentId);
      if (!s || s.status !== "active") return null;
      sess.lastSeenAt = Date.now();
      return clone(s);
    },
    async revokeStudentSessions(studentId) {
      for (const sess of state.sessions.values()) {
        if (sess.studentId === studentId) sess.revokedAt = Date.now();
      }
    },

    async insertEvents(studentId, classId, list, receivedAt) {
      let accepted = 0, dup = 0;
      const have = new Set(state.events.filter(e => e.student_id === studentId).map(e => e.eid));
      for (const ev of list) {
        if (have.has(ev.eid)) { dup++; continue; }
        state.seq++;
        state.events.push({
          seq: state.seq, student_id: studentId, class_id: classId,
          eid: ev.eid, at: ev.at, code: ev.code, num: ev.num, ok: ev.ok ? 1 : 0,
          qid: ev.qid || "", coach: ev.coach || null, atom: ev.atom || "",
          device_id: ev.deviceId || "", src: ev.src || "practice",
          received_at: receivedAt
        });
        have.add(ev.eid);
        accepted++;
      }
      return { accepted, dup };
    },
    async listStudentEventsSince(studentId, sinceSeq) {
      const since = Number(sinceSeq) || 0;
      return state.events.filter(e => e.student_id === studentId && e.seq > since)
        .sort((a, b) => a.seq - b.seq).map(clone);
    },
    async getStudentRev(studentId) {
      return state.events.reduce((m, e) => (e.student_id === studentId && e.seq > m ? e.seq : m), 0);
    },
    async listClassEvents(classId) {
      return state.events.filter(e => e.class_id === classId).sort((a, b) => a.seq - b.seq).map(clone);
    },
    async deleteStudentEvents(studentId) {
      state.events = state.events.filter(e => e.student_id !== studentId);
      state.states.delete(studentId);
    },

    async getStudentState(studentId) {
      const s = state.states.get(studentId);
      return s ? clone(s) : null;
    },
    async upsertStudentState(studentId, rev, doc, updatedAt) {
      state.states.set(studentId, { rev, doc, updatedAt });
    },

    async createAssignment(a) {
      const row = Object.assign({ active: 1, createdAt: Date.now() }, a);
      state.assignments.push(row);
      return clone(row);
    },
    async listAssignmentsByClass(classId) {
      return state.assignments.filter(a => a.classId === classId && a.active).map(clone);
    },

    async createGrant(g) { state.grants.set(g.id, Object.assign({ revokedAt: null }, g)); return clone(state.grants.get(g.id)); },
    async getGrant(id) { return clone(state.grants.get(id) || null); },
    async findActiveGrant(studentId, teacherId, now) {
      for (const g of state.grants.values()) {
        if (g.studentId !== studentId || g.teacherId !== teacherId || g.revokedAt) continue;
        if (g.expiresAt && g.expiresAt <= (now || Date.now())) continue;
        return clone(g);
      }
      return null;
    },
    async revokeGrant(id, at) { const g = state.grants.get(id); if (g) g.revokedAt = at || Date.now(); return clone(g || null); },

    async createCoursePack(p) {
      state.coursePacks.set(p.id, clone(p));
      return clone(p);
    },
    async getCoursePack(id) { return clone(state.coursePacks.get(id) || null); },
    async listCoursePacks() { return [...state.coursePacks.values()].map(clone); },
    async updateCoursePackStatus(id, status) {
      const p = state.coursePacks.get(id);
      if (!p) return null;
      p.status = status;
      return clone(p);
    },

    async addAudit(entry) {
      state.audits.push(Object.assign({ id: state.audits.length + 1, at: Date.now() }, entry));
    },
    async listAudits() { return state.audits.map(clone); }
  };
}

module.exports = { createMemoryStore };
