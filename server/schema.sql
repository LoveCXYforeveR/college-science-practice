-- 「思阶」校级演示版 · 服务端最小表结构（SQLite / Cloudflare D1 兼容）
-- S1 先落地：教师/班级/学生/会话/作答事件/状态文档/任务/审计；其余表为后续 S2–S3 预留。
-- 原则：不收集学号/手机号；事件只含匿名学生 ID；不存 AI Key；不存学生聊天原文。

CREATE TABLE IF NOT EXISTS teachers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT,
  role TEXT NOT NULL DEFAULT 'teacher' CHECK(role IN ('teacher','admin')),
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','disabled')),
  invite_code TEXT UNIQUE,
  invite_expires_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS teacher_sessions (
  token_hash TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER,
  revoked_at INTEGER
);
CREATE INDEX IF NOT EXISTS ix_teacher_sessions_teacher ON teacher_sessions(teacher_id);

CREATE TABLE IF NOT EXISTS classes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  course_id TEXT NOT NULL DEFAULT 'gs',
  course_name TEXT NOT NULL DEFAULT '高等数学',
  term TEXT,
  join_code TEXT NOT NULL UNIQUE,
  teacher_id TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  anon_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','left')),
  consent_at INTEGER NOT NULL,
  joined_at INTEGER NOT NULL,
  deleted_at INTEGER
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_students_anon ON students(class_id, anon_code);

CREATE TABLE IF NOT EXISTS student_sessions (
  token_hash TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER,
  revoked_at INTEGER
);
CREATE INDEX IF NOT EXISTS ix_sessions_student ON student_sessions(student_id);

CREATE TABLE IF NOT EXISTS events (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id TEXT NOT NULL,
  class_id TEXT NOT NULL,
  eid TEXT NOT NULL,
  at INTEGER NOT NULL,
  code TEXT NOT NULL,
  num INTEGER NOT NULL,
  ok INTEGER NOT NULL,
  qid TEXT,
  coach TEXT,
  atom TEXT,
  device_id TEXT,
  src TEXT DEFAULT 'practice',
  received_at INTEGER NOT NULL,
  UNIQUE(student_id, eid)
);
CREATE INDEX IF NOT EXISTS ix_events_class_atom ON events(class_id, atom);
CREATE INDEX IF NOT EXISTS ix_events_student_seq ON events(student_id, seq);
CREATE INDEX IF NOT EXISTS ix_events_class_seq ON events(class_id, seq);

CREATE TABLE IF NOT EXISTS student_state (
  student_id TEXT PRIMARY KEY,
  rev INTEGER NOT NULL DEFAULT 0,
  doc TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS assignments (
  id TEXT PRIMARY KEY,
  class_id TEXT NOT NULL,
  title TEXT NOT NULL,
  atom_ids TEXT NOT NULL,
  due_at INTEGER,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  active INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS ix_assignments_class ON assignments(class_id);

CREATE TABLE IF NOT EXISTS grants (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  teacher_id TEXT NOT NULL,
  scope TEXT NOT NULL DEFAULT 'report',
  expires_at INTEGER,
  created_at INTEGER NOT NULL,
  revoked_at INTEGER
);

CREATE TABLE IF NOT EXISTS course_packs (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  subject TEXT,
  version TEXT NOT NULL,
  schema_version INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','approved','retired')),
  manifest TEXT NOT NULL,
  created_by TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,
  actor_role TEXT,
  actor_id TEXT,
  class_id TEXT,
  action TEXT NOT NULL,
  target TEXT,
  detail TEXT
);
CREATE INDEX IF NOT EXISTS ix_audit_class ON audit_logs(class_id, at);
