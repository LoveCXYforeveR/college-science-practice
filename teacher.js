/* 校级演示版 · 教师端（S2）：登录 / 班级 / 聚合看板 / 布置任务 / 导出 / 学生匿名列表
 * 纯原生 JS，无依赖；所有请求走 /api/school/teacher/*；不展示个人明细（无授权接口调用）。
 */
(function (G) {
  "use strict";
  var STORE_KEY = "sd_teacher";
  var CAUSE_LABEL = { knowledge: "知识缺失", concept: "概念混淆", method: "方法错误", execution: "执行失误", reading: "审题问题" };
  var state = { token: "", teacher: null, classes: [], currentClassId: "", resumeClassId: "", dashboard: null, atoms: [], students: [], packs: [], lastExport: null };

  function $(id) { return G.document ? G.document.getElementById(id) : null; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function pct(x) { return (x == null || !isFinite(x)) ? "样本不足" : Math.round(Number(x) * 100) + "%"; }
  function show(el, on) { if (el) el.hidden = !on; }
  function setMsg(id, text, isErr) {
    var el = $(id);
    if (!el) return;
    el.textContent = text || "";
    el.className = (id === "loginErr" || id === "classErr") ? "t-err" : "t-msg" + (isErr ? " err" : "");
    /* 读屏播报：错误用 alert，进度/成功用 status（HTML 里也写了对应属性，这里兜底） */
    try {
      el.setAttribute("aria-live", isErr ? "assertive" : "polite");
      el.setAttribute("role", isErr ? "alert" : "status");
    } catch (e) {}
  }
  /* 按钮忙碌态：防连点 + 给出「处理中…」反馈 */
  function setBusy(btn, busy, busyText) {
    if (!btn) return;
    if (busy) {
      if (btn.getAttribute("data-idle-text") == null) btn.setAttribute("data-idle-text", btn.textContent);
      btn.disabled = true;
      btn.setAttribute("aria-busy", "true");
      if (busyText) btn.textContent = busyText;
    } else {
      var t = btn.getAttribute("data-idle-text");
      if (t != null) { btn.textContent = t; btn.removeAttribute("data-idle-text"); }
      btn.disabled = false;
      btn.removeAttribute("aria-busy");
    }
  }
  function busyRun(btn, fn, busyText) {
    if (btn && btn.disabled) return Promise.resolve(null);
    setBusy(btn, true, busyText || "处理中…");
    var done = function () { setBusy(btn, false); };
    return Promise.resolve().then(fn).then(function (r) { done(); return r; }, function (e) { done(); throw e; });
  }
  function apiBase() { return (G.TEACHER_API_BASE ? String(G.TEACHER_API_BASE) : "").replace(/\/+$/, ""); }
  function isAuthErr(e) { return !!(e && (e.status === 401 || e.status === 403)); }
  /* 会话过期（401/403）统一收口：清掉失效 token、回到登录页并记住刚才的班级；
     重新登录后自动回到该班级并刷新看板，不再让用户停在“请求失败 401”的报错里。 */
  function authExpired() {
    if (!state.token) return;
    var resume = state.currentClassId || "";
    state.token = ""; state.teacher = null; state.classes = []; state.currentClassId = "";
    state.dashboard = null; state.students = []; state.packs = [];
    state.resumeClassId = resume;
    clearSaved();
    showLogin(resume ? "登录已过期，请重新输入邀请码；登录后会自动回到刚才的班级并刷新看板" : "登录已过期，请重新输入邀请码");
    setMsg("classErr", ""); setMsg("assignMsg", ""); setMsg("exportMsg", "");
    var ic = $("inviteCode");
    if (ic) { try { ic.focus(); } catch (e) {} }
  }
  var sessionNoteTimer = 0;
  function showSessionNote(text) {
    var el = $("sessionNote");
    if (!el) return;
    el.textContent = text || "";
    el.hidden = !text;
    if (sessionNoteTimer) { try { G.clearTimeout(sessionNoteTimer); } catch (e) {} sessionNoteTimer = 0; }
    if (text) sessionNoteTimer = G.setTimeout(function () { var n = $("sessionNote"); if (n) n.hidden = true; }, 6000);
  }
  function api(method, path, body) {
    var f = G.fetch || (typeof fetch === "function" ? fetch : null);
    if (!f) return Promise.reject(new Error("当前环境不支持联网"));
    var headers = { "Accept": "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (state.token) headers["Authorization"] = "Bearer " + state.token;
    var opts = { method: method, headers: headers };
    if (body !== undefined) opts.body = JSON.stringify(body);
    return f(apiBase() + path, opts).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (j) {
        if (!res.ok || !j || j.ok === false) {
          var err = new Error((j && j.error) || ("请求失败 " + res.status));
          err.status = res.status; err.code = j && j.code;
          if ((res.status === 401 || res.status === 403) && !/\/teacher\/login$/.test(String(path))) authExpired();
          throw err;
        }
        return j.data;
      });
    }, function (e) { throw new Error((e && e.message) || "网络错误"); });
  }
  function save() {
    try {
      if (G.sessionStorage) G.sessionStorage.setItem(STORE_KEY, JSON.stringify({ token: state.token, teacher: state.teacher }));
      else if (G.localStorage) G.localStorage.setItem(STORE_KEY, JSON.stringify({ token: state.token, teacher: state.teacher }));
    } catch (e) {}
  }
  function loadSaved() {
    try {
      var raw = (G.sessionStorage && G.sessionStorage.getItem(STORE_KEY)) || (G.localStorage && G.localStorage.getItem(STORE_KEY));
      if (raw) { var d = JSON.parse(raw); if (d && d.token) { state.token = d.token; state.teacher = d.teacher || null; return true; } }
    } catch (e) {}
    return false;
  }
  function clearSaved() {
    try { if (G.sessionStorage) G.sessionStorage.removeItem(STORE_KEY); if (G.localStorage) G.localStorage.removeItem(STORE_KEY); } catch (e) {}
  }

  function showLogin(msg) {
    state.token = ""; state.teacher = null; state.classes = []; state.currentClassId = ""; state.dashboard = null;
    show($("loginView"), true); show($("appView"), false);
    var who = $("teacherWho"); if (who) who.textContent = "";
    var lo = $("logoutBtn"); if (lo) lo.hidden = true;
    showSessionNote("");
    setMsg("loginErr", msg || "");
  }
  function showApp() {
    show($("loginView"), false); show($("appView"), true);
    var who = $("teacherWho");
    if (who) who.textContent = state.teacher ? (state.teacher.name + "（" + state.teacher.role + "）") : "教师";
    var lo = $("logoutBtn"); if (lo) lo.hidden = false;
  }

  function renderClasses() {
    var box = $("classList");
    if (!box) return;
    if (!state.classes.length) { box.innerHTML = '<div class="t-muted">还没有班级，先在下方新建一个。</div>'; return; }
    box.innerHTML = state.classes.map(function (c) {
      var on = c.id === state.currentClassId ? " on" : "";
      return '<button type="button" class="t-class-item' + on + '" data-class-id="' + esc(c.id) + '">' +
        '<b>' + esc(c.name) + '</b><span>' + esc(c.courseName) + ' · ' + (c.studentCount || 0) + ' 人 · 码 ' + esc(c.joinCode) + '</span></button>';
    }).join("");
  }
  function showPanel(id) {
    state.currentClassId = id || "";
    var cur = state.classes.filter(function (c) { return c.id === state.currentClassId; })[0] || null;
    renderClasses();
    show($("emptyClass"), !cur);
    show($("classPanel"), !!cur);
    if (!cur) return Promise.resolve();
    var cn = $("className"), meta = $("classMeta"), jc = $("joinCode");
    if (cn) cn.textContent = cur.name;
    if (meta) meta.textContent = cur.courseName + (cur.term ? (" · " + cur.term) : "") + " · 班级码 " + cur.joinCode;
    if (jc) jc.textContent = cur.joinCode;
    return Promise.all([loadDashboard(), loadStudents(), loadAtoms(), loadPacks()]);
  }

  function loadPacks() {
    return api("GET", "/api/school/teacher/course-packs").then(function (d) {
      state.packs = d.packs || [];
      renderPacks();
    }).catch(function () {});
  }
  function renderPacks() {
    var box = $("coursePacks");
    if (!box) return;
    if (!state.packs.length) { box.innerHTML = '<div class="t-muted">暂无已审核课程包（管理员创建并审核后出现在这里）。</div>'; return; }
    box.innerHTML = state.packs.map(function (p) {
      return '<div class="t-pack"><b>' + esc(p.name) + '</b><span>v' + esc(p.version) + ' · ' + (p.atomsCount || 0) + ' 考点 · ' + esc(p.subject || "") + '</span>' +
        '<small>' + esc(p.source || "") + (p.scopeNote ? ' · ' + esc(p.scopeNote) : '') + '</small></div>';
    }).join("");
  }

  function loadClasses(selectId) {
    return api("GET", "/api/school/teacher/classes").then(function (d) {
      state.classes = d.classes || [];
      if (selectId && state.classes.some(function (c) { return c.id === selectId; })) state.currentClassId = selectId;
      if (!state.classes.some(function (c) { return c.id === state.currentClassId; })) state.currentClassId = state.classes.length ? state.classes[0].id : "";
      renderClasses();
      if (state.currentClassId) return showPanel(state.currentClassId);
      show($("emptyClass"), true); show($("classPanel"), false);
    });
  }
  function loadDashboard() {
    if (!state.currentClassId) return Promise.resolve();
    return api("GET", "/api/school/teacher/classes/" + encodeURIComponent(state.currentClassId) + "/dashboard").then(function (dash) {
      state.dashboard = dash;
      renderDashboard(dash);
    }).catch(function (e) { if (!isAuthErr(e)) setMsg("exportMsg", "看板加载失败：" + e.message, true); });
  }
  function loadStudents() {
    if (!state.currentClassId) return Promise.resolve();
    return api("GET", "/api/school/teacher/classes/" + encodeURIComponent(state.currentClassId) + "/students").then(function (d) {
      state.students = d.students || [];
      renderStudents();
    }).catch(function () {});
  }
  function loadAtoms() {
    if (state.atoms.length) { renderAtomChecks(); return Promise.resolve(); }
    return api("GET", "/api/school/teacher/course-atoms").then(function (d) {
      state.atoms = d.atoms || [];
      renderAtomChecks();
    }).catch(function () {});
  }

  function renderDashboard(dash) {
    if (!dash) return;
    var rates = dash.rates || {}, checks = dash.checks || {};
    var stats = $("dashStats");
    if (stats) {
      var cards = [
        ["在册学生", dash.nStudents + " 人", "有作答数据 " + dash.nActive + " 人"],
        ["独立作答率", pct(rates.independentRate), "提示后 " + pct(rates.hintedRate) + " · 看答案 " + pct(rates.revealedRate)],
        ["重复错率", pct(rates.repeatedErrorRate), "错过的题里错 ≥2 次占比"],
        ["检验通过率", pct(checks.passRate), (checks.passed || 0) + " / " + (checks.attempts || 0) + " 次"]
      ];
      stats.innerHTML = cards.map(function (c) {
        return '<div class="t-stat"><span>' + esc(c[0]) + '</span><b>' + esc(c[1]) + '</b><small>' + esc(c[2]) + '</small></div>';
      }).join("");
    }
    var tf = $("topForgot");
    if (tf) {
      if (!dash.topForgot || !dash.topForgot.length) {
        tf.innerHTML = '<div class="t-muted">样本不足（需要 ≥5 名学生在同一考点有作答数据；不展示排名）。</div>';
      } else {
        tf.innerHTML = dash.topForgot.map(function (x, i) {
          return '<div class="t-forgot"><em>' + (i + 1) + '</em><div><b>' + esc(x.name) + '</b>' +
            '<span>能想起 ' + pct(x.avgRecall) + ' · 掌握 ' + pct(x.avgMastery) + ' · ' + x.students + ' 人有数据 · ' + (x.dueCount || 0) + ' 人到复习点</span></div></div>';
        }).join("");
      }
    }
    var sg = $("suggestions");
    if (sg) {
      if (!dash.suggestions || !dash.suggestions.length) {
        sg.innerHTML = '<div class="t-muted">样本不足，暂不生成讲评建议（不编造建议）。</div>';
      } else {
        sg.innerHTML = dash.suggestions.map(function (s, i) {
          return '<div class="t-sug"><b>' + (i + 1) + '. ' + esc(s.name) + '</b><span>' + esc(s.advice) + '</span><small>' + esc(s.basis) + ' · ' + s.students + ' 人有数据</small></div>';
        }).join("");
      }
    }
    var at = $("atomTable");
    if (at) {
      var list = Object.keys(dash.atoms || {}).map(function (k) { return dash.atoms[k]; }).filter(function (x) { return !x.suppressed; });
      list.sort(function (a, b) { return (a.independentRate || 0) - (b.independentRate || 0); });
      var sup = (dash.suppressedAtoms || []).length;
      if (!list.length) {
        at.innerHTML = '<div class="t-muted">暂无满足展示条件的考点' + (sup ? '（已隐藏 ' + sup + ' 个样本不足考点）' : '') + '。</div>';
      } else {
        var rows = list.map(function (a) {
          return '<tr><td>' + esc(a.name) + '</td><td>' + a.students + '</td><td>' + pct(a.independentRate) + '</td><td>' + pct(a.hintedRate) + '</td><td>' +
            pct(a.revealedRate) + '</td><td>' + pct(a.failedRate) + '</td><td>' + pct(a.avgMastery) + '</td><td>' + pct(a.avgRecall) + '</td><td>' +
            (a.dueCount || 0) + '</td><td>' + pct(a.checkPassRate) + '</td><td>' + esc(CAUSE_LABEL[a.topCause] || a.topCause || "—") + '</td></tr>';
        }).join("");
        at.innerHTML = '<div class="t-table-wrap"><table class="t-table"><thead><tr><th>考点</th><th>学生</th><th>独立率</th><th>提示后</th><th>看答案</th><th>答错</th><th>平均掌握</th><th>能想起</th><th>待复习</th><th>检验通过</th><th>主要错因</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
          (sup ? '<div class="t-muted">已隐藏 ' + sup + ' 个样本不足（<5 人）考点，避免暴露个人。</div>' : '');
      }
    }
    var cb = $("causeBars");
    if (cb) {
      var causes = dash.causes || {};
      var max = 1;
      Object.keys(CAUSE_LABEL).forEach(function (k) { if ((causes[k] || 0) > max) max = causes[k]; });
      var total = 0; Object.keys(CAUSE_LABEL).forEach(function (k) { total += causes[k] || 0; });
      if (!total) cb.innerHTML = '<div class="t-muted">还没有错因数据（学生完成检验并答错后出现）。</div>';
      else cb.innerHTML = Object.keys(CAUSE_LABEL).map(function (k) {
        var n = causes[k] || 0;
        return '<div class="t-bar"><span>' + esc(CAUSE_LABEL[k]) + '</span><i><b style="width:' + Math.round(n / max * 100) + '%"></b></i><em>' + n + '</em></div>';
      }).join("");
    }
  }

  function renderStudents() {
    var box = $("studentList");
    if (!box) return;
    if (!state.students.length) { box.innerHTML = '<div class="t-muted">还没有学生加入（把班级码发给学生即可）。</div>'; return; }
    box.innerHTML = state.students.map(function (s) {
      return '<div class="t-stu"><b>' + esc(s.anonCode) + '</b><span>' + esc(s.displayName) + '</span>' +
        (s.authorized ? '<i class="ok">已授权</i><button type="button" class="t-btn ghost" data-report-anon="' + esc(s.anonCode) + '">查看报告</button>' : '<i>仅聚合</i>') + '</div>';
    }).join("");
  }
  var reportReturnFocus = null;
  function closeReport() {
    var m = $("teacherReportModal");
    if (m) m.classList.remove("show");
    try { if (reportReturnFocus && reportReturnFocus.focus) reportReturnFocus.focus(); } catch (e) {}
    reportReturnFocus = null;
  }
  function openReportModal() {
    var m = $("teacherReportModal"), box = $("teacherReportBody");
    if (!m || !box) return;
    m.classList.add("show");
    setTimeout(function () {
      try {
        var c = box.querySelector("[data-report-close]");
        if (c && c.focus) c.focus();
        else if (m.focus) m.focus();
      } catch (e) {}
    }, 20);
  }
  function openStudentReport(anonCode) {
    if (!state.currentClassId || !anonCode) return Promise.resolve(null);
    try { reportReturnFocus = G.document && G.document.activeElement; } catch (e) {}
    return api("GET", "/api/school/teacher/classes/" + encodeURIComponent(state.currentClassId) + "/students/" + encodeURIComponent(anonCode) + "/report").then(function (d) {
      var m = $("teacherReportModal"), box = $("teacherReportBody");
      if (!m || !box) return d;
      var rep = d.report || {}, atoms = rep.atoms || {};
      var list = Object.keys(atoms).map(function (k) { return atoms[k]; }).filter(function (a) { return !a.suppressed; });
      var rows = list.length ? list.map(function (a) {
        return '<tr><td>' + esc(a.name) + '</td><td>' + a.events + '</td><td>' + pct(a.independentRate) + '</td><td>' + pct(a.hintedRate) + '</td><td>' + pct(a.failedRate) + '</td><td>' + pct(a.avgMastery) + '</td><td>' + pct(a.avgRecall) + '</td></tr>';
      }).join("") : '<tr><td colspan="7">样本不足</td></tr>';
      box.innerHTML = '<div class="sm-head"><b id="teacherReportTitle">个人报告 · ' + esc(d.student.anonCode) + '</b><button type="button" class="sm-x" data-report-close="1" aria-label="关闭">×</button></div>' +
        '<div class="sm-body">' +
          '<div class="sm-note">已获得 <b>' + esc(d.student.displayName) + '</b>（匿名 ' + esc(d.student.anonCode) + '）授权；本次查看已写入审计日志。请仅用于教学辅导。</div>' +
          '<div class="sm-sub">事件 ' + (rep.rates && rep.rates.events || 0) + ' 条 · 独立率 ' + pct(rep.rates && rep.rates.independentRate) + ' · 重复错率 ' + pct(rep.rates && rep.rates.repeatedErrorRate) + ' · 检验通过率 ' + pct(rep.checks && rep.checks.passRate) + '</div>' +
          '<div class="t-table-wrap"><table class="t-table"><thead><tr><th>考点</th><th>事件</th><th>独立率</th><th>提示后</th><th>答错</th><th>平均掌握</th><th>能想起</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
          '<div class="sm-acts"><button type="button" class="sc-btn" data-report-close="1">关闭</button></div>' +
        '</div>';
      openReportModal();
      return d;
    }).catch(function (e) {
      var m = $("teacherReportModal"), box = $("teacherReportBody");
      if (m && box) {
        box.innerHTML = '<div class="sm-head"><b id="teacherReportTitle">无法查看</b><button type="button" class="sm-x" data-report-close="1" aria-label="关闭">×</button></div><div class="sm-body"><div class="sm-err" role="alert">' + esc(e.message || "无权限") + '</div></div>';
        openReportModal();
      }
    });
  }
  function renderAtomChecks() {
    var box = $("atomChecks");
    if (!box) return;
    var q = String(($("atomFilter") && $("atomFilter").value) || "").trim().toLowerCase();
    var list = state.atoms.filter(function (a) { return !q || String(a.name).toLowerCase().indexOf(q) >= 0 || String(a.id).toLowerCase().indexOf(q) >= 0; });
    box.innerHTML = list.length ? list.map(function (a) {
      return '<label class="t-atom"><input type="checkbox" value="' + esc(a.id) + '"><span>' + esc(a.name) + '</span></label>';
    }).join("") : '<div class="t-muted">没有匹配的考点</div>';
    updateAtomCount();
  }

  function loginBtn() { var f = $("loginForm"); return f ? f.querySelector('button[type="submit"]') : null; }
  function newClassBtn() { var f = $("newClassForm"); return f ? f.querySelector('button[type="submit"]') : null; }
  function assignBtn() { var f = $("assignForm"); return f ? f.querySelector('button[type="submit"]') : null; }
  function login(inviteCode) {
    setMsg("loginErr", "");
    return busyRun(loginBtn(), function () {
      return api("POST", "/api/school/teacher/login", { inviteCode: String(inviteCode || "").trim() }).then(function (d) {
        state.token = d.token; state.teacher = d.teacher;
        var back = state.resumeClassId || "";
        save(); showApp();
        return loadClasses(back).then(function () {
          if (back) {
            state.resumeClassId = "";
            if (state.currentClassId === back) showSessionNote("已重新登录，已回到上次的班级并刷新看板");
          }
        });
      });
    }, "登录中…").catch(function (e) {
      setMsg("loginErr", e.message || "登录失败", true);
      throw e;
    });
  }
  function createClass(name) {
    setMsg("classErr", "");
    return busyRun(newClassBtn(), function () {
      return api("POST", "/api/school/teacher/classes", { name: String(name || "").trim(), courseId: "gs" }).then(function (d) {
        var id = d.class && d.class.id;
        var nc = $("newClassName"); if (nc) nc.value = "";
        return loadClasses(id).then(function () { if (id) return showPanel(id); });
      });
    }, "创建中…").catch(function (e) { if (!isAuthErr(e)) setMsg("classErr", e.message || "创建失败", true); });
  }
  function rotateCode() {
    if (!state.currentClassId) return Promise.resolve();
    return busyRun($("rotateBtn"), function () {
      return api("POST", "/api/school/teacher/classes/" + encodeURIComponent(state.currentClassId) + "/rotate-code", {}).then(function (d) {
        var cur = state.classes.filter(function (c) { return c.id === state.currentClassId; })[0];
        if (cur) cur.joinCode = d.joinCode;
        var jc = $("joinCode"); if (jc) jc.textContent = d.joinCode;
        renderClasses();
        var meta = $("classMeta"); if (meta && cur) meta.textContent = cur.courseName + (cur.term ? (" · " + cur.term) : "") + " · 班级码 " + d.joinCode;
      });
    }, "轮换中…").catch(function (e) { if (!isAuthErr(e)) setMsg("assignMsg", "轮换失败：" + e.message, true); });
  }
  function selectedAtoms() {
    var box = $("atomChecks");
    return box ? Array.prototype.slice.call(box.querySelectorAll('input[type="checkbox"]:checked')).map(function (x) { return x.value; }) : [];
  }
  function updateAtomCount() {
    var box = $("atomChecks"), lab = $("atomCount");
    if (!box) return;
    var all = Array.prototype.slice.call(box.querySelectorAll('input[type="checkbox"]'));
    var n = selectedAtoms().length;
    if (lab) {
      lab.textContent = "已选 " + n + " / 8";
      lab.className = "t-atoms-count" + (n > 8 ? " over" : "");
      lab.setAttribute("aria-label", "已选 " + n + " 个考点，最多 8 个");
    }
    all.forEach(function (x) { x.disabled = (!x.checked && n >= 8); });
  }
  function assign() {
    if (!state.currentClassId) return Promise.resolve();
    setMsg("assignMsg", "");
    var checked = selectedAtoms();
    var title = String(($("assignTitle") && $("assignTitle").value) || "").trim();
    if (!title) { setMsg("assignMsg", "请填写任务标题", true); return Promise.resolve(); }
    if (!checked.length) { setMsg("assignMsg", "请至少勾选 1 个考点", true); return Promise.resolve(); }
    if (checked.length > 8) { setMsg("assignMsg", "最多勾选 8 个考点（当前 " + checked.length + " 个）", true); return Promise.resolve(); }
    return busyRun(assignBtn(), function () {
      return api("POST", "/api/school/teacher/classes/" + encodeURIComponent(state.currentClassId) + "/assignments", { title: title, atomIds: checked }).then(function (d) {
        var a = d.assignment;
        setMsg("assignMsg", "已发布：「" + a.title + "」（" + a.atomIds.length + " 个考点）。学生打开班级会看到本周任务。");
        var t = $("assignTitle"); if (t) t.value = "";
        var box = $("atomChecks");
        if (box) Array.prototype.slice.call(box.querySelectorAll('input[type="checkbox"]:checked')).forEach(function (x) { x.checked = false; });
        updateAtomCount();
        return loadDashboard();
      });
    }, "发布中…").catch(function (e) { if (!isAuthErr(e)) setMsg("assignMsg", e.message || "发布失败", true); });
  }
  function download(filename, text, mime) {
    try {
      if (G.Blob && G.URL && G.URL.createObjectURL) {
        var blob = new G.Blob([text], { type: mime || "text/plain;charset=utf-8" });
        var url = G.URL.createObjectURL(blob);
        var a = G.document.createElement("a");
        a.href = url; a.download = filename; a.style.display = "none";
        G.document.body.appendChild(a); a.click();
        setTimeout(function () { try { a.remove(); G.URL.revokeObjectURL(url); } catch (e) {} }, 500);
        return true;
      }
    } catch (e) {}
    return false;
  }
  function exportReport(format) {
    if (!state.currentClassId) return Promise.resolve();
    setMsg("exportMsg", "正在生成…");
    var btn = $(format === "csv" ? "exportCsv" : "exportMd");
    return busyRun(btn, function () {
      return api("GET", "/api/school/teacher/classes/" + encodeURIComponent(state.currentClassId) + "/export?format=" + encodeURIComponent(format)).then(function (d) {
        state.lastExport = d;
        var ok = download(d.filename, d.text, d.mime);
        setMsg("exportMsg", "已生成 " + d.filename + "（" + (d.text || "").length + " 字，仅聚合数据）" + (ok ? "" : "；当前环境不支持自动下载，可复制弹窗内容"));
        return d;
      });
    }, "生成中…").catch(function (e) { if (!isAuthErr(e)) setMsg("exportMsg", "导出失败：" + e.message, true); });
  }
  function logout() {
    state.token = ""; state.teacher = null; state.resumeClassId = ""; clearSaved(); showLogin("");
  }

  function bind() {
    var lf = $("loginForm");
    if (lf) lf.addEventListener("submit", function (e) {
      e.preventDefault();
      login(($("inviteCode") && $("inviteCode").value) || "").catch(function () {});
    });
    var lo = $("logoutBtn"); if (lo) lo.addEventListener("click", logout);
    var cl = $("classList");
    if (cl) cl.addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target.closest("[data-class-id]") : null;
      if (t) showPanel(t.getAttribute("data-class-id"));
    });
    var nf = $("newClassForm");
    if (nf) nf.addEventListener("submit", function (e) { e.preventDefault(); createClass(($("newClassName") && $("newClassName").value) || ""); });
    var rb = $("rotateBtn"); if (rb) rb.addEventListener("click", rotateCode);
    var af = $("assignForm");
    if (af) af.addEventListener("submit", function (e) { e.preventDefault(); assign(); });
    var filt = $("atomFilter"); if (filt) filt.addEventListener("input", renderAtomChecks);
    var ac = $("atomChecks");
    if (ac) ac.addEventListener("change", function () {
      updateAtomCount();
      var n = selectedAtoms().length;
      if (n >= 8 && $("atomCount")) setMsg("assignMsg", "已选 8 个考点（达到上限，取消勾选后可改选其他）");
    });
    var rf = $("refreshStudents");
    if (rf) rf.addEventListener("click", function () {
      if (!state.token) return;
      busyRun(rf, function () {
        var keep = state.currentClassId;
        /* 连同班级列表一起刷新：学生退班后「我的班级」里的人数也要跟着变 */
        return loadClasses(keep).catch(function (e) {
          if (!isAuthErr(e)) setMsg("exportMsg", "刷新失败：" + ((e && e.message) || "网络错误"), true);
        });
      }, "刷新中…").catch(function () {});
    });
    if (G.addEventListener) G.addEventListener("focus", function () {
      var av = $("appView");
      if (!state.token || !av || av.hidden) return;
      loadDashboard().catch(function () {}); loadStudents().catch(function () {}); loadPacks().catch(function () {});
    });
    if (G.document && G.document.addEventListener) G.document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { var m = $("teacherReportModal"); if (m && m.classList.contains("show")) closeReport(); }
    });
    var em = $("exportMd"); if (em) em.addEventListener("click", function () { exportReport("md"); });
    var ec = $("exportCsv"); if (ec) ec.addEventListener("click", function () { exportReport("csv"); });
    var sl = $("studentList");
    if (sl) sl.addEventListener("click", function (e) {
      var t = e.target && e.target.closest ? e.target.closest("[data-report-anon]") : null;
      if (t) openStudentReport(t.getAttribute("data-report-anon"));
    });
    var rm = $("teacherReportModal");
    if (rm) rm.addEventListener("click", function (e) {
      if (e.target === rm) closeReport();
      var c = e.target && e.target.closest ? e.target.closest("[data-report-close]") : null;
      if (c) closeReport();
    });
  }

  function boot() {
    bind();
    if (loadSaved()) {
      showApp();
      loadClasses().catch(function (e) {
        if (e && (e.status === 401 || e.status === 403)) {
          if (state.token) { clearSaved(); state.resumeClassId = ""; showLogin("会话已失效，请重新登录"); }
        } else showLogin(e && e.message || "加载失败");
      });
    } else {
      showLogin("");
    }
  }

  var app = {
    boot: boot, login: login, createClass: createClass, assign: assign, exportReport: exportReport,
    openStudentReport: openStudentReport, closeReport: closeReport,
    showPanel: showPanel, renderDashboard: renderDashboard, logout: logout,
    state: state, _test: { api: api, loadSaved: loadSaved, clearSaved: clearSaved }
  };
  G.TeacherApp = app;
  if (typeof module !== "undefined" && module.exports) module.exports = app;
  if (G.document && G.document.readyState === "loading") G.document.addEventListener("DOMContentLoaded", boot);
  else if (G.document) boot();
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
