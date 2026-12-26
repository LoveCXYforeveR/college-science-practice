/* 校级演示版 · 学生端班级模式（S1：班级码入班 + 最小云同步 + 离线队列 + 退出）
 *
 * 边界：
 *   - 只增强，不改 Solo 个人模式：没加入班级时所有函数空操作、不发请求；
 *   - 本地真相源仍是 answerLog；School 只负责把作答事件按 eid 幂等上传、拉取合并；
 *   - 不存 AI Key；token 只在本机 localStorage["sd_school"]，导出/快照不包含它；
 *   - 网络失败不阻塞答题：事件留在 outbox，联网后再补传。
 *
 * 对外：
 *   School.boot() / join(code, nickname, consent) / syncNow() / leave({deleteCloud}) / openModal()
 *   School.onAnswerLogged(ev) / onStateSaved() / status()
 */
(function (G) {
  "use strict";
  var LS_KEY = "sd_school";
  var OUTBOX_MAX = 5000;
  var BATCH = 200;
  var SEEN_MAX = 3000;
  var SYNC_DEBOUNCE = 1400;
  var cfg = null;
  var seenSet = null;
  var timers = { sync: null, retry: null };
  var inflight = null;
  var booted = false;

  function defaults() {
    return {
      version: 1, enabled: false, base: "", classId: "", className: "", courseName: "", courseId: "",
      studentId: "", anonCode: "", nickname: "", token: "", consentAt: 0,
      deviceId: "", rev: 0, outbox: [], seen: [], assignments: [], grant: null,
      stateRev: 0, stateDirty: false, lastSyncAt: 0, lastError: ""
    };
  }
  function load() {
    cfg = defaults();
    try {
      var raw = G.localStorage && G.localStorage.getItem(LS_KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (d && typeof d === "object") {
          Object.keys(cfg).forEach(function (k) { if (d[k] !== undefined && d[k] !== null) cfg[k] = d[k]; });
          if (!Array.isArray(cfg.outbox)) cfg.outbox = [];
          if (!Array.isArray(cfg.seen)) cfg.seen = [];
          if (!Array.isArray(cfg.assignments)) cfg.assignments = [];
        }
      }
    } catch (e) { cfg = defaults(); }
    if (!cfg.deviceId) cfg.deviceId = "d" + Math.random().toString(36).slice(2, 8) + Date.now().toString(36);
    seenSet = {};
    cfg.seen.slice(-SEEN_MAX).forEach(function (x) { seenSet[x] = 1; });
    return cfg;
  }
  function persist() {
    try {
      if (!cfg) return;
      cfg.seen = cfg.seen.slice(-SEEN_MAX);
      G.localStorage && G.localStorage.setItem(LS_KEY, JSON.stringify(cfg));
    } catch (e) {}
  }
  function markSeen(eid) {
    if (!eid || !seenSet) return;
    if (!seenSet[eid]) { seenSet[eid] = 1; cfg.seen.push(eid); }
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function fnv1a(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return ("00000000" + h.toString(16)).slice(-8);
  }
  function coachSig(c) {
    if (!c || typeof c !== "object") return "";
    return [Math.min(4, Math.max(0, Number(c.h) || 0)), c.r ? 1 : 0, String(c.c || ""), c.x ? 1 : 0].join("/");
  }
  function sigOf(e) {
    if (!e) return "";
    return [Number(e.at) || 0, String(e.code || ""), Number(e.num) || 0, e.ok ? 1 : 0, String(e.qid || ""), coachSig(e.coach)].join("|");
  }
  function eidOf(e) { return "e-" + fnv1a(sigOf(e)); }
  function buildEnvelope(e) {
    var env = {
      eid: eidOf(e), at: Number(e.at) || 0, code: String(e.code || ""), num: Number(e.num),
      ok: !!e.ok, qid: String(e.qid || ""), deviceId: cfg.deviceId, src: "practice"
    };
    if (e.coach && typeof e.coach === "object") {
      env.coach = { h: Math.min(4, Math.max(0, Number(e.coach.h) || 0)), r: !!e.coach.r, c: String(e.coach.c || "").slice(0, 16), x: !!e.coach.x };
    }
    try {
      if (typeof G.atomOf === "function") {
        var a = G.atomOf(env.code, env.num);
        if (a) env.atom = String(a);
      } else if (typeof atomOf === "function") {
        var a2 = atomOf(env.code, env.num);
        if (a2) env.atom = String(a2);
      }
    } catch (err) {}
    return env;
  }
  function apiUrl(path) {
    var base = cfg && cfg.base ? String(cfg.base) : (G.SCHOOL_API_BASE ? String(G.SCHOOL_API_BASE) : "");
    return (base.replace(/\/+$/, "")) + path;
  }
  function api(method, path, body) {
    var f = G.fetch || (typeof fetch === "function" ? fetch : null);
    if (!f) return Promise.reject(new Error("当前环境不支持联网同步"));
    try {
      if (G.location && G.location.protocol === "file:" && !(cfg && cfg.base) && !G.SCHOOL_API_BASE) {
        return Promise.reject(new Error("班级同步需要通过网页版或桌面服务打开（当前是本地文件）"));
      }
    } catch (e) {}
    var headers = { "Accept": "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (cfg && cfg.token) headers["Authorization"] = "Bearer " + cfg.token;
    var ctrl = null, timer = null;
    var opts = { method: method, headers: headers };
    if (body !== undefined) opts.body = JSON.stringify(body);
    try {
      if (typeof G.AbortController === "function") {
        ctrl = new G.AbortController();
        opts.signal = ctrl.signal;
        timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 15000);
      }
    } catch (e) {}
    return Promise.resolve().then(function () { return f(apiUrl(path), opts); }).then(function (res) {
      if (timer) clearTimeout(timer);
      return res.json().catch(function () { return null; }).then(function (j) {
        if (!res.ok || !j || j.ok === false) {
          var msg = (j && j.error) || ("服务返回 " + res.status);
          var er = new Error(msg); er.code = (j && j.code) || ("http_" + res.status); er.status = res.status;
          throw er;
        }
        return j.data;
      });
    }, function (e) {
      if (timer) clearTimeout(timer);
      var msg = (e && e.name === "AbortError") ? "同步超时，稍后自动重试" : ((e && e.message) || "网络错误");
      throw new Error(msg);
    });
  }

  function collectStateDoc() {
    var doc = { prefs: {}, teachingProgress: {}, summary: { masteredCount: 0, dueCount: 0 } };
    try {
      if (typeof teachingProgress !== "undefined" && teachingProgress && typeof teachingProgress === "object") {
        var keys = Object.keys(teachingProgress).slice(-200);
        keys.forEach(function (k) {
          var t = teachingProgress[k];
          if (!t || typeof t !== "object") return;
          doc.teachingProgress[k] = {
            at: Number(t.at) || 0,
            subject: String(t.subject || "").slice(0, 30),
            kp: String(t.kp || "").slice(0, 80),
            atom: String(t.atom || "").slice(0, 60),
            status: String(t.status || ""),
            tries: Number(t.tries) || 0,
            cause: String(t.cause || ""),
            causeSrc: String(t.causeSrc || ""),
            causeAi: String(t.causeAi || "")
          };
        });
      }
    } catch (e) {}
    try {
      if (typeof dailyGoal !== "undefined") doc.prefs.dailyGoal = Number(dailyGoal) || 10;
      if (typeof smartSubjects !== "undefined" && Array.isArray(smartSubjects)) doc.prefs.smartSubjects = smartSubjects.slice(0, 8);
      if (typeof nickname !== "undefined") doc.prefs.nickname = String(nickname || "").slice(0, 16);
    } catch (e) {}
    try {
      if (typeof masteredAt !== "undefined" && masteredAt) doc.summary.masteredCount = Object.keys(masteredAt).length;
      if (typeof reviewSchedule !== "undefined" && reviewSchedule) {
        var now = Date.now(), due = 0;
        Object.keys(reviewSchedule).forEach(function (k) {
          var r = reviewSchedule[k];
          if (r && r.dueAt && r.dueAt <= now) due++;
        });
        doc.summary.dueCount = due;
      }
    } catch (e) {}
    return doc;
  }

  function pendingCount() { return cfg ? cfg.outbox.length : 0; }
  function isEnabled() { return !!(cfg && cfg.enabled && cfg.token); }

  function onAnswerLogged(e) {
    if (!isEnabled() || !e) return false;
    var env = buildEnvelope(e);
    if (!env.at || !env.code || !env.num) return false;
    if (seenSet[env.eid]) return false;
    for (var i = 0; i < cfg.outbox.length; i++) if (cfg.outbox[i].eid === env.eid) return false;
    cfg.outbox.push(env);
    if (cfg.outbox.length > OUTBOX_MAX) cfg.outbox = cfg.outbox.slice(-OUTBOX_MAX);
    persist();
    renderBar();
    scheduleSync(SYNC_DEBOUNCE);
    return true;
  }
  function onStateSaved() {
    if (!isEnabled()) return;
    cfg.stateDirty = true;
    cfg.stateRev = (Number(cfg.stateRev) || 0) + 1;
    scheduleSync(SYNC_DEBOUNCE + 400);
  }
  function backfillExisting() {
    if (!isEnabled()) return 0;
    var log = [];
    try { if (typeof answerLog !== "undefined" && Array.isArray(answerLog)) log = answerLog; } catch (e) {}
    var added = 0;
    log.forEach(function (e) {
      if (!e || !e.code || e.num == null || !(Number(e.at) > 0)) return;
      var env = buildEnvelope(e);
      if (seenSet[env.eid]) return;
      for (var i = 0; i < cfg.outbox.length; i++) if (cfg.outbox[i].eid === env.eid) return;
      cfg.outbox.push(env); added++;
    });
    if (cfg.outbox.length > OUTBOX_MAX) cfg.outbox = cfg.outbox.slice(-OUTBOX_MAX);
    if (added) { persist(); renderBar(); }
    return added;
  }

  function scheduleSync(ms) {
    if (!isEnabled()) return;
    if (timers.sync) clearTimeout(timers.sync);
    timers.sync = setTimeout(function () { timers.sync = null; syncNow().catch(function () {}); }, Math.max(50, ms || SYNC_DEBOUNCE));
  }
  function syncNow(opts) {
    opts = opts || {};
    if (!isEnabled()) return Promise.resolve(null);
    if (inflight) return inflight;
    if (G.navigator && G.navigator.onLine === false) {
      cfg.lastError = "当前离线：已存本机，联网后自动补传";
      renderBar();
      return Promise.resolve({ offline: true });
    }
    var batch = cfg.outbox.slice(0, opts.batch || BATCH);
    var body = { baseRev: Number(cfg.rev) || 0, deviceId: cfg.deviceId, events: batch };
    var sentState = false;
    if (cfg.stateDirty && Number(cfg.stateRev) > 0) {
      body.state = { rev: Number(cfg.stateRev), doc: collectStateDoc() };
      sentState = true;
    }
    cfg.syncing = true;
    renderBar();
    inflight = api("POST", "/api/school/sync", body).then(function (data) {
      var sent = {};
      batch.forEach(function (env) { sent[env.eid] = 1; markSeen(env.eid); });
      cfg.outbox = cfg.outbox.filter(function (env) { return !sent[env.eid]; });
      cfg.rev = Math.max(Number(cfg.rev) || 0, Number(data && data.rev) || 0);
      cfg.lastSyncAt = Date.now();
      cfg.lastError = "";
      if (sentState && data && (data.stateStored || data.stateIgnored)) cfg.stateDirty = false;
      var incoming = (data && Array.isArray(data.events)) ? data.events : [];
      var fresh = [];
      incoming.forEach(function (env) {
        if (!env || !env.eid) return;
        if (seenSet[env.eid]) return;
        markSeen(env.eid);
        fresh.push(env);
      });
      var added = 0;
      if (fresh.length) {
        try {
          if (typeof G.schoolMergeRemoteEvents === "function") added = Number(G.schoolMergeRemoteEvents(fresh)) || 0;
          else if (typeof schoolMergeRemoteEvents === "function") added = Number(schoolMergeRemoteEvents(fresh)) || 0;
        } catch (e) {}
      }
      persist();
      cfg.syncing = false;
      renderBar();
      if (cfg.outbox.length > 0) scheduleSync(350);
      if (opts.retryOnIncoming && added) {}
      return { rev: cfg.rev, accepted: (data && data.accepted) || 0, dup: (data && data.dup) || 0, added: added, remaining: cfg.outbox.length };
    }, function (e) {
      cfg.syncing = false;
      cfg.lastError = (e && e.message) ? String(e.message).slice(0, 80) : "同步失败";
      persist();
      renderBar();
      if (isEnabled() && !opts.noRetry) {
        if (timers.retry) clearTimeout(timers.retry);
        timers.retry = setTimeout(function () { timers.retry = null; syncNow({ noRetry: false }).catch(function () {}); }, 20000);
      }
      return null;
    }).then(function (r) { inflight = null; return r; }, function (e) { inflight = null; throw e; });
    return inflight;
  }

  function refreshSession() {
    if (!isEnabled()) return Promise.resolve(null);
    return api("GET", "/api/school/session").then(function (d) {
      if (!d) return null;
      if (d.className || (d.class && d.class.name)) cfg.className = d.class ? d.class.name : (d.className || cfg.className);
      if (d.courseName || (d.class && d.class.courseName)) cfg.courseName = d.class ? d.class.courseName : (d.courseName || cfg.courseName);
      if (d.nickname) cfg.nickname = d.nickname;
      if (Array.isArray(d.assignments)) cfg.assignments = d.assignments.slice(0, 12);
      if (Object.prototype.hasOwnProperty.call(d, "grant")) {
        cfg.grant = d.grant ? { id: d.grant.id, scope: d.grant.scope || "report", expiresAt: Number(d.grant.expiresAt) || 0 } : null;
      }
      persist();
      renderBar();
      return d;
    }).catch(function () { return null; });
  }

  function join(code, nick, consent) {
    if (consent !== true) return Promise.reject(new Error("请先阅读并勾选同意隐私说明"));
    var c = String(code || "").trim().toUpperCase();
    var n = String(nick || "").trim();
    if (!c) return Promise.reject(new Error("请填写班级码"));
    if (!n) return Promise.reject(new Error("请填写昵称（1–16 个字）"));
    if (!cfg) load();
    return api("POST", "/api/school/join", { joinCode: c, nickname: n, consent: true }).then(function (d) {
      if (!cfg.deviceId) cfg.deviceId = "d" + Math.random().toString(36).slice(2, 8) + Date.now().toString(36);
      cfg.enabled = true;
      cfg.classId = d.classId; cfg.className = d.className; cfg.courseId = d.courseId || ""; cfg.courseName = d.courseName || "";
      cfg.studentId = d.studentId; cfg.anonCode = d.anonCode; cfg.nickname = d.nickname || n;
      cfg.token = d.token; cfg.consentAt = Date.now();
      cfg.rev = 0; cfg.outbox = []; cfg.seen = []; seenSet = {}; cfg.assignments = []; cfg.grant = null;
      cfg.stateRev = 1; cfg.stateDirty = true; cfg.lastSyncAt = 0; cfg.lastError = "";
      persist();
      backfillExisting();
      renderBar();
      closeModal();
      refreshSession().catch(function () {});
      syncNow({ noRetry: false }).catch(function () {});
      return d;
    });
  }
  function leave(opts) {
    opts = opts || {};
    if (!cfg) load();
    var req = isEnabled()
      ? api("POST", "/api/school/leave", { deleteCloud: !!opts.deleteCloud }).catch(function () { return null; })
      : Promise.resolve(null);
    return req.then(function () {
      cfg.enabled = false; cfg.token = ""; cfg.classId = ""; cfg.className = ""; cfg.courseName = ""; cfg.courseId = "";
      cfg.studentId = ""; cfg.anonCode = ""; cfg.nickname = "";
      cfg.rev = 0; cfg.outbox = []; cfg.seen = []; seenSet = {}; cfg.assignments = []; cfg.grant = null;
      cfg.stateRev = 0; cfg.stateDirty = false; cfg.lastSyncAt = 0; cfg.lastError = "";
      persist();
      renderBar();
      return { left: true, cloudDeleted: !!opts.deleteCloud };
    });
  }

  function status() {
    if (!cfg) load();
    var s = "solo";
    if (isEnabled()) {
      var offline = /^当前离线/.test(String(cfg.lastError || ""));
      if (cfg.syncing) s = "syncing";
      else if (offline) s = pendingCount() > 0 ? "pending" : "offline";
      else if (cfg.lastError) s = "error";
      else if (pendingCount() > 0) s = "pending";
      else s = "synced";
    }
    return { state: s, enabled: isEnabled(), classId: cfg.classId, className: cfg.className, anonCode: cfg.anonCode, nickname: cfg.nickname, pending: pendingCount(), syncing: !!cfg.syncing, rev: cfg.rev, lastSyncAt: cfg.lastSyncAt, lastError: cfg.lastError || "" };
  }

  function barHTML() {
    var st = status();
    if (!st.enabled) {
      return '<span class="sc-dot"></span><div class="sc-info"><div class="sc-tx">班级模式 · 未加入</div><div class="sc-sub">个人模式可离线使用；加入班级可与老师班级同步（匿名）</div></div>' +
        '<button type="button" class="sc-btn" data-school-act="open">加入班级</button>';
    }
    var stTxt = st.state === "syncing" ? "同步中…" :
      st.state === "pending" ? ("待传 " + st.pending + " 条（联网自动补传）") :
      st.state === "error" ? ("同步失败：" + esc(st.lastError || "稍后重试")) :
      (st.lastSyncAt ? ("已同步 · " + st.anonCode) : "已加入 · 等待首次同步");
    var quick = st.enabled ? '<button type="button" class="sc-btn" data-school-act="sync">同步</button>' : "";
    return '<span class="sc-dot on' + (st.state === "error" ? " err" : "") + '"></span>' +
      '<div class="sc-info"><div class="sc-tx">班级：' + esc(st.className || "已加入") + '</div><div class="sc-sub">' + stTxt + '</div></div>' +
      quick + '<button type="button" class="sc-btn" data-school-act="open">管理</button>';
  }
  function renderBar() {
    var el = (G.document && G.document.getElementById) ? G.document.getElementById("schoolBar") : null;
    if (!el) return;
    el.className = "school-bar" + (isEnabled() ? " on" : "");
    el.innerHTML = barHTML();
    try { el.setAttribute("aria-live", "polite"); } catch (e) {}
  }

  function modalHTML() {
    var st = status();
    if (!st.enabled) {
      return '<div class="sm-head"><b id="smTitle">加入老师班级</b><button type="button" class="sm-x" data-school-act="close" aria-label="关闭">×</button></div>' +
        '<div class="sm-body">' +
          '<div class="sm-note">加入班级后：用昵称/匿名编号（不收集学号、手机号）；你的作答以匿名形式同步，用于<b>班级聚合学情</b>（老师默认只看全班统计、不看你的个人明细）。个人模式仍可离线使用。</div>' +
          '<label class="sm-row"><span>班级码</span><input id="schoolCode" name="schoolCode" class="sm-input" maxlength="16" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="例如 GS2026" style="text-transform:uppercase"></label>' +
          '<label class="sm-row"><span>昵称</span><input id="schoolNick" name="schoolNick" class="sm-input" maxlength="16" autocomplete="off" placeholder="1–16 个字，可用化名"></label>' +
          '<label class="sm-consent"><input type="checkbox" id="schoolConsent" name="schoolConsent"><span>我已阅读并同意 <a href="privacy.html" target="_blank" rel="noopener">《隐私说明》</a>：自愿加入、匿名同步、可随时退出并删除云端副本。</span></label>' +
          '<div class="sm-err" id="schoolErr" role="alert" aria-live="assertive"></div>' +
          '<div class="sm-acts"><button type="button" class="sc-btn primary" data-school-act="join">加入班级</button>' +
          '<a class="sc-link" href="privacy.html" target="_blank" rel="noopener">查看隐私说明</a></div>' +
        '</div>';
    }
    var last = st.lastSyncAt ? new Date(st.lastSyncAt).toLocaleString() : "尚未同步";
    var err = st.lastError ? '<div class="sm-err">' + esc(st.lastError) + '</div>' : "";
    var tasks = (cfg.assignments && cfg.assignments.length)
      ? cfg.assignments.map(function (a) {
          return '<div>· ' + esc(a.title || "小练") + '<em>' + ((a.atomIds || []).length) + ' 个考点</em></div>';
        }).join("")
      : '<span>老师还没有布置任务</span>';
    var grantHtml;
    if (cfg.grant && cfg.grant.id) {
      var until = cfg.grant.expiresAt ? new Date(cfg.grant.expiresAt).toLocaleString() : "未设置期限";
      grantHtml = '<b>个人报告授权</b><span>已允许本班老师查看你的个人报告（至 ' + esc(until) + '）；可随时撤销，撤销后老师只能看聚合。</span>' +
        '<div class="sm-acts"><button type="button" class="sc-btn" data-school-act="revoke-grant">撤销授权</button></div>';
    } else {
      grantHtml = '<b>个人报告授权</b><span>老师默认只看班级聚合（考点薄弱点等）。如需老师个别辅导，可主动授权查看你的个人报告（默认 7 天，可随时撤销）。</span>' +
        '<div class="sm-acts"><button type="button" class="sc-btn" data-school-act="grant">允许老师查看我的报告（7 天）</button></div>';
    }
    return '<div class="sm-head"><b id="smTitle">班级同步</b><button type="button" class="sm-x" data-school-act="close" aria-label="关闭">×</button></div>' +
      '<div class="sm-body">' +
        '<div class="sm-card"><div><b>' + esc(st.className) + '</b><span>匿名编号：' + esc(st.anonCode || "—") + ' · 昵称：' + esc(st.nickname || "—") + '</span></div>' +
        '<div class="sm-sub">状态：' + esc(st.state === "synced" ? "已同步" : st.state === "syncing" ? "同步中…" : st.state === "pending" ? ("待传 " + st.pending + " 条") : "同步失败") +
        ' · 最近同步：' + esc(last) + '</div></div>' +
        err +
        '<div class="sm-err" id="schoolErr" role="alert" aria-live="assertive"></div>' +
        '<div class="sm-card sm-tasks"><b>本周任务</b>' + tasks + '</div>' +
        '<div class="sm-card sm-grant">' + grantHtml + '</div>' +
        '<div class="sm-note">老师端默认只看<b>班级聚合统计</b>（考点薄弱点/错因分布等），不看你的个人明细；退出不会删除本机学习记录。</div>' +
        '<div class="sm-dark">危险操作</div>' +
        '<div class="sm-acts wrap">' +
          '<button type="button" class="sc-btn primary" data-school-act="sync">立即同步</button>' +
          '<button type="button" class="sc-btn" data-school-act="leave-keep">退出班级（保留本地记录）</button>' +
          '<button type="button" class="sc-btn danger" data-school-act="leave-delete">退出并删除云端副本</button>' +
        '</div>' +
      '</div>';
  }
  var modalReturnFocus = null;
  var lastModalHtml = "";
  function ensureModal() {
    if (!G.document || !G.document.body) return null;
    var m = G.document.getElementById("schoolModal");
    if (!m) {
      m = G.document.createElement("div");
      m.id = "schoolModal";
      m.className = "school-modal";
      m.setAttribute("role", "dialog");
      m.setAttribute("aria-modal", "true");
      m.setAttribute("aria-labelledby", "smTitle");
      m.setAttribute("tabindex", "-1");
      G.document.body.appendChild(m);
    }
    return m;
  }
  function focusables(m) {
    if (!m) return [];
    var all = m.querySelectorAll('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    return Array.prototype.slice.call(all).filter(function (el) { return !el.disabled; });
  }
  function openModal() {
    if (!cfg) load();
    var m = ensureModal();
    if (!m) return;
    if (!m.classList.contains("show")) {
      try { modalReturnFocus = G.document.activeElement; } catch (e) {}
    }
    m.setAttribute("aria-labelledby", "smTitle");
    lastModalHtml = '<div class="sm-card-wrap">' + modalHTML() + '</div>';
    m.innerHTML = lastModalHtml;
    m.classList.add("show");
    try {
      var ni = m.querySelector("#schoolNick");
      if (ni && G.nickname && !ni.value) ni.value = "";
    } catch (e) {}
    setTimeout(function () {
      try {
        var first = m.querySelector("#schoolCode") || m.querySelector("[data-school-act]") || m;
        if (first && first.focus) first.focus();
      } catch (e) {}
    }, 30);

    /* 每次打开「班级同步」都顺手向服务端要一次最新会话：
       老师刚布置的小练、授权状态、班级名不用按 F5 刷新整页，点「管理」就能看到。
       先画出本地缓存（打开不等待网络），拉到新数据后只在内容确实变了才重绘，
       并把焦点留在刚才那个操作按钮上，不打断键盘操作。 */
    if (isEnabled()) {
      refreshSession().then(function (d) {
        if (!d) return;
        var mm = G.document && G.document.getElementById("schoolModal");
        if (!mm || !mm.classList.contains("show")) return;
        var next = '<div class="sm-card-wrap">' + modalHTML() + '</div>';
        if (next === lastModalHtml) return;
        var active = G.document.activeElement;
        var act = active && active.getAttribute ? active.getAttribute("data-school-act") : null;
        var hadFocus = !!(active && mm.contains && mm.contains(active));
        lastModalHtml = next;
        mm.innerHTML = next;
        try {
          var again = act ? mm.querySelector('[data-school-act="' + act + '"]') : null;
          if (again && again.focus) again.focus();
          else if (hadFocus && mm.focus) mm.focus();
        } catch (e) {}
      }).catch(function () {});
    }
  }
  function closeModal() {
    var m = G.document && G.document.getElementById("schoolModal");
    if (m) m.classList.remove("show");
    lastModalHtml = "";
    try { if (modalReturnFocus && modalReturnFocus.focus) modalReturnFocus.focus(); } catch (e) {}
    modalReturnFocus = null;
  }
  function setModalErr(msg) {
    var el = G.document && G.document.getElementById("schoolErr");
    if (el) el.textContent = msg || "";
  }
  function setModalBusy(btn, busy, label) {
    if (!btn) return;
    if (busy) {
      if (btn.getAttribute("data-idle-text") == null) btn.setAttribute("data-idle-text", btn.textContent);
      btn.disabled = true; btn.setAttribute("aria-busy", "true");
      if (label) btn.textContent = label;
    } else {
      var t = btn.getAttribute("data-idle-text");
      if (t != null) { btn.textContent = t; btn.removeAttribute("data-idle-text"); }
      btn.disabled = false; btn.removeAttribute("aria-busy");
    }
  }
  function onDocClick(ev) {
    var t = ev && ev.target;
    if (!t || !t.closest) return;
    var btn = t.closest("[data-school-act]");
    if (!btn) return;
    var act = btn.getAttribute("data-school-act");
    if (act === "open") { ev.preventDefault(); openModal(); return; }
    if (act === "close") { ev.preventDefault(); closeModal(); return; }
    if (act === "sync") {
      ev.preventDefault();
      if (btn.disabled) return;
      setModalBusy(btn, true, "同步中…");
      syncNow({ noRetry: false }).then(function () {
        setModalBusy(btn, false);
        if (isEnabled()) openModal(); else renderBar();
      }, function () { setModalBusy(btn, false); });
      return;
    }
    if (act === "join") {
      ev.preventDefault();
      if (btn.disabled) return;
      var doc = G.document;
      var codeEl = doc.getElementById("schoolCode");
      var nickEl = doc.getElementById("schoolNick");
      var consentEl = doc.getElementById("schoolConsent");
      setModalErr("");
      setModalBusy(btn, true, "正在加入…");
      join(codeEl ? codeEl.value : "", nickEl ? nickEl.value : "", !!(consentEl && consentEl.checked)).then(function () {
        setModalBusy(btn, false);
      }, function (e) {
        setModalBusy(btn, false);
        setModalErr((e && e.message) || "加入失败");
      });
      return;
    }
    if (act === "leave-keep" || act === "leave-delete") {
      ev.preventDefault();
      leave({ deleteCloud: act === "leave-delete" }).then(function () { closeModal(); renderBar(); });
      return;
    }
    if (act === "grant") {
      ev.preventDefault();
      setModalErr("");
      api("POST", "/api/school/grant", { scope: "report" }).then(function (d) {
        cfg.grant = { id: d.grantId, scope: d.scope || "report", expiresAt: Number(d.expiresAt) || 0 };
        persist();
        openModal();
      }).catch(function (e) { setModalErr((e && e.message) || "授权失败"); });
      return;
    }
    if (act === "revoke-grant") {
      ev.preventDefault();
      setModalErr("");
      if (!cfg.grant || !cfg.grant.id) { openModal(); return; }
      api("DELETE", "/api/school/grant/" + encodeURIComponent(cfg.grant.id)).then(function () {
        cfg.grant = null;
        persist();
        openModal();
      }).catch(function (e) { setModalErr((e && e.message) || "撤销失败"); });
      return;
    }
  }

  function boot() {
    if (booted) return;
    booted = true;
    load();
    renderBar();
    if (G.document && G.document.addEventListener) {
      G.document.addEventListener("click", onDocClick);
      var modal = G.document.getElementById("schoolModal");
      if (modal) modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
      /* 键盘：Escape 关闭，Tab 在弹窗内循环 */
      G.document.addEventListener("keydown", function (e) {
        var m = G.document.getElementById("schoolModal");
        if (!m || !m.classList.contains("show")) return;
        if (e.key === "Escape") { e.preventDefault(); closeModal(); return; }
        if (e.key === "Tab") {
          var list = focusables(m);
          if (!list.length) return;
          var first = list[0], last = list[list.length - 1];
          if (e.shiftKey && G.document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && G.document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      });
    }
    if (G.addEventListener) {
      G.addEventListener("online", function () { if (isEnabled()) syncNow({ noRetry: false }).catch(function () {}); });
    }
    if (isEnabled()) {
      setTimeout(function () {
        if (!isEnabled()) return;
        refreshSession().catch(function () {});
        syncNow({ noRetry: false }).catch(function () {});
      }, 1200);
    }
  }

  var apiObj = {
    boot: boot, join: join, leave: leave, syncNow: syncNow, refreshSession: refreshSession, openModal: openModal, closeModal: closeModal,
    onAnswerLogged: onAnswerLogged, onStateSaved: onStateSaved, collectStateDoc: collectStateDoc,
    status: status, refreshBar: renderBar, isEnabled: isEnabled,
    _test: {
      load: load, persist: persist, cfg: function () { return cfg; }, sigOf: sigOf, eidOf: eidOf, fnv1a: fnv1a,
      buildEnvelope: buildEnvelope, backfillExisting: backfillExisting,
      clearTimers: function () {
        if (timers.sync) clearTimeout(timers.sync); if (timers.retry) clearTimeout(timers.retry);
        timers.sync = null; timers.retry = null; inflight = null; booted = false;
      },
      reset: function () { cfg = null; seenSet = null; booted = false; }
    }
  };
  G.School = apiObj;
  if (typeof module !== "undefined" && module.exports) module.exports = apiObj;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
