/* 先修图回归：结构合法 + 回溯行为克制。
 *
 * 两组断言，防的是两件不同的事：
 *   结构组 —— 图本身不能坏。有环 = 回溯死循环，跨学科 = 练物理被推去补高数，
 *             reason 空白 = 以后没人敢改这张表。
 *   行为组 —— 提示不能烦人。错一次就弹是骚扰；一路推到定义域是灾难；
 *             前置早就掌握了还往回推等于没判断。
 */
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const { validate, loadAtoms, FALLBACK_IDS } = require("../scripts/validate-prereq.js");

const DIR = path.resolve(__dirname, "..");
let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); }
}
const wait = ms => new Promise(r => setTimeout(r, ms));

const GRAPH = JSON.parse(fs.readFileSync(path.join(DIR, "prereq.json"), "utf8"));
const ATOMS = loadAtoms();
const EDGES = GRAPH.edges || [];

/* ---------------- 1. 结构 ---------------- */
console.log("\n=== 图结构 ===");
{
  const r = validate();
  ok(r.problems.filter(p => p.rule !== "graph.isolated").length === 0,
     "无结构性错误（端点/自环/重复/跨学科/reason）",
     r.problems.filter(p => p.rule !== "graph.isolated").slice(0, 3));
  ok(!r.problems.some(p => p.rule === "graph.cycle"), "没有环");
  ok(r.stats.isolated === 0, "201 个考点全部接入图（无孤岛）", r.stats.isolatedIds);

  ok(EDGES.length >= 200, "边数 " + EDGES.length + " 条（目标 200+）");
  const hard = EDGES.filter(e => e.type === "hard").length;
  ok(hard > EDGES.length * 0.6, "hard 边占多数（" + hard + "/" + EDGES.length +
     "），说明大多数依赖是真的「不会就别做」");

  /* 兜底考点不该出现在图里 —— 它只是「没命中具体考点」的垃圾桶 */
  const fb = EDGES.filter(e => FALLBACK_IDS.has(e.source) || FALLBACK_IDS.has(e.target));
  ok(fb.length === 0, "兜底考点 general 不参与先修图", fb.length);

  /* 每条边的 reason 必须能被人读懂，不接受「相关」这种废话 */
  const weak = EDGES.filter(e => String(e.reason || "").trim().length < 12);
  ok(weak.length === 0, "每条边都有说得清的 reason（最短 " +
     Math.min(...EDGES.map(e => String(e.reason || "").trim().length)) + " 字）", weak.slice(0, 3));

  /* 同一学科内不能出现 A→B 与 B→A 同时存在（成环的二人版） */
  const pair = new Set();
  let back = 0;
  EDGES.forEach(e => {
    if (pair.has(e.target + ">" + e.source)) back++;
    pair.add(e.source + ">" + e.target);
  });
  ok(back === 0, "没有双向边", back);
}

/* ---------------- 2. 页面级：回溯行为 ---------------- */
(async function () {
  console.log("\n=== 答错回溯行为 ===");

  let html = fs.readFileSync(path.join(DIR, "index.html"), "utf8");
  ["papers_core.js", "papers_extra.js", "knowledge.js", "prereq.js", "diagnostic.js",
   "practice.js", "bank.js", "bank_extra.js"].forEach(f => {
    const p = path.join(DIR, f);
    if (!fs.existsSync(p)) return;
    const tag = '<script src="' + f + '"></script>';
    if (html.indexOf(tag) < 0) return;
    html = html.replace(tag, "<script>" + fs.readFileSync(p, "utf8").replace(/<\/script/gi, "<\\/script") + "</script>");
  });

  const BANK = JSON.parse(fs.readFileSync(path.join(DIR, "bank.json"), "utf8"));
  const dom = new JSDOM(html, {
    runScripts: "dangerously", url: "http://localhost:8080/", pretendToBeVisual: true,
    beforeParse(w) {
      w.scrollTo = () => {};
      w.requestAnimationFrame = cb => { cb(0); return 0; };
      if (!w.matchMedia) w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
      w.indexedDB = { open: () => ({}) };
      w.BANK = BANK;   /* 等价于「bank.json 已加载完成」，否则 atomIndex 是空的 */
    }
  });
  await wait(2800);
  const w = dom.window;
  w.eval("buildBankPapers()");

  ok(typeof w.eval("typeof preOf") === "string" && w.eval("typeof preOf") === "function",
     "页面里能拿到 preOf()");
  ok(w.eval("typeof PREREQ") === "object" && w.eval("PREREQ.edges.length") === EDGES.length,
     "页面加载到完整先修图（" + EDGES.length + " 条边）");

  /* preOf 排序：hard 在前 */
  {
    const types = w.eval('preOf("def_nl").map(function(e){return e.type})');
    const firstSoft = types.indexOf("soft");
    const lastHard = types.lastIndexOf("hard");
    ok(Array.isArray(types) && types.length > 0, "def_nl 有前置（" + types.length + " 个）");
    ok(firstSoft < 0 || lastHard < firstSoft, "hard 边排在 soft 前面", types);
    /* 不递归：preOf 返回的每个点都必须存在「它 → atom」的直接边，
       否则就是把祖先也混进来了（最长链 9 层，混进来就会一路推到底） */
    const pres = w.eval('preOf("def_nl").map(function(e){return e.source})');
    const direct = EDGES.filter(e => e.target === "def_nl").map(e => e.source);
    ok(pres.every(p => direct.indexOf(p) >= 0),
       "preOf 只返回直接上游，不含间接祖先", { got: pres, direct: direct });
    ok(pres.length === direct.length, "前置数量与图中的直接入边一致（" +
       pres.length + " vs " + direct.length + "）");
  }

  /* 挑一道「有前置」的题来测。B_gs_limit 的第 1 题落在根考点 domain 上，
     根本无路可退，用它测「连错两次」永远是 null——那是测试选错了样本。 */
  const probe = JSON.parse(w.eval('JSON.stringify(atomIndex()["def_nl"][0])'));
  ok(!!probe && !!probe.code, "找到一个属于 def_nl 的题目样本（" +
     (probe ? probe.code + "#" + probe.num : "无") + "）");

  /* 无历史记录时不提示 */
  {
    w.eval("answerLog.length = 0");
    ok(w.eval(`suggestPrereq("${probe.code}", ${probe.num})`) === null, "没有判分记录 → 不提示");
  }

  /* 错一次：不提示（可能是手滑） */
  {
    w.eval(`
      answerLog.length = 0;
      answerLog.push({ at: 1, code: "${probe.code}", num: ${probe.num}, ok: false, qid: "" });
    `);
    const s = w.eval(`JSON.stringify(suggestPrereq("${probe.code}", ${probe.num}))`);
    ok(s === "null", "同一考点只错 1 次 → 不提示（避免手滑就弹窗）", s);
  }

  /* 错两次：提示，且指向直接前置 */
  {
    w.eval(`
      answerLog.length = 0;
      for (var i = 0; i < 2; i++) answerLog.push({ at: 1 + i, code: "${probe.code}", num: ${probe.num}, ok: false, qid: "" });
    `);
    const s = JSON.parse(w.eval(`JSON.stringify(suggestPrereq("${probe.code}", ${probe.num}))`) || "null");
    ok(!!s, "同一考点连错 2 次 → 提示", s);
    if (s) {
      ok(s.streak === 2, "streak 记为 2", s.streak);
      ok(!!s.prereq && !!ATOMS[s.prereq], "给出的前置是真实考点：" + s.prereqName, s.prereq);
      ok(String(s.reason || "").length >= 12, "提示里带上 why 的 reason");
      const direct = EDGES.filter(e => e.target === s.atom).map(e => e.source);
      ok(direct.indexOf(s.prereq) >= 0, "推荐的前置确实是该考点的直接上游（只退一步）",
         { picked: s.prereq, direct: direct });
    }
  }

  /* 中间答对一次就断掉连错 */
  {
    w.eval(`
      answerLog.length = 0;
      answerLog.push({ at: 1, code: "${probe.code}", num: ${probe.num}, ok: false, qid: "" });
      answerLog.push({ at: 2, code: "${probe.code}", num: ${probe.num}, ok: true,  qid: "" });
      answerLog.push({ at: 3, code: "${probe.code}", num: ${probe.num}, ok: false, qid: "" });
    `);
    const streak = w.eval(`atomStreak(atomOf("${probe.code}", ${probe.num}))`);
    ok(streak === 1, "答对一次会把连错清零重算（当前 streak=" + streak + "）");
    ok(w.eval(`JSON.stringify(suggestPrereq("${probe.code}", ${probe.num}))`) === "null", "因此不提示");
  }

  /* 根考点没有可退的，不该提示 */
  {
    const roots = EDGES.filter(e => !EDGES.some(x => x.target === e.source)).map(e => e.source);
    const rootAtom = roots.filter(r => r !== "general")[0];
    ok(!!rootAtom, "图里存在根考点：" + rootAtom);
    w.eval(`
      answerLog.length = 0;
      var _c = atomIndex()["${rootAtom}"][0];
      window.__rc = _c;
      for (var i = 0; i < 3; i++) answerLog.push({ at: i, code: _c.code, num: _c.num, ok: false, qid: "" });
    `);
    const rc = w.eval("JSON.stringify(window.__rc)");
    const c = JSON.parse(rc);
    const s = w.eval(`JSON.stringify(suggestPrereq("${c.code}", ${c.num}))`);
    ok(s === "null", "根考点（" + rootAtom + "）没有前置 → 不提示", s);
  }

  /* preHintHTML：只在该提示时产出 HTML，且按钮带 data-pre-go */
  {
    w.eval(`
      answerLog.length = 0;
      for (var i = 0; i < 2; i++) answerLog.push({ at: 1 + i, code: "${probe.code}", num: ${probe.num}, ok: false, qid: "" });
    `);
    const h = w.eval(`preHintHTML("${probe.code}", ${probe.num}, false)`);
    ok(typeof h === "string" && h.indexOf("pre-hint") >= 0, "答错两次 → 产出提示块");
    ok(h.indexOf("data-pre-go=") > 0, "提示块里的按钮带 data-pre-go（可跳转）");
    ok(w.eval(`preHintHTML("${probe.code}", ${probe.num}, true)`) === "", "答对 → 不产出提示");
  }

  /* ---------------- 确认题：先确认，再回溯 ---------------- */
  console.log("\n=== 确认题机制（参考项目的核心诊断流程） ===");
  {
    /* 错一次：给确认题，但**不**提前置——不能因为一道题就断言整块不会 */
    w.eval(`
      answerLog.length = 0;
      answerLog.push({ at: 1, code: "${probe.code}", num: ${probe.num}, ok: false, qid: "" });
    `);
    const h1 = w.eval(`preHintHTML("${probe.code}", ${probe.num}, false)`);
    ok(h1.indexOf("data-confirm-go=") > 0, "答错 1 次 → 给同考点确认题", h1.slice(0, 80));
    ok(h1.indexOf("data-pre-go=") < 0, "答错 1 次 → 不提「你前置没学好」（越级判断）");

    /* 错两次：确认题 + 前置提示同时给，用户自己选 */
    w.eval(`
      answerLog.length = 0;
      for (var i = 0; i < 2; i++) answerLog.push({ at: 1 + i, code: "${probe.code}", num: ${probe.num}, ok: false, qid: "" });
    `);
    const h2 = w.eval(`preHintHTML("${probe.code}", ${probe.num}, false)`);
    ok(h2.indexOf("data-confirm-go=") > 0 && h2.indexOf("data-pre-go=") > 0,
       "答错 2 次 → 确认题与前置提示都在（不替用户做决定）");

    /* 确认题不能是刚做错的那道 —— 否则等于让用户重看同一题 */
    const cf = JSON.parse(w.eval(`JSON.stringify(confirmPick("${probe.code}", ${probe.num}))`));
    ok(!!cf, "能拿到确认题", cf);
    ok(cf && !(cf.code === probe.code && cf.num === probe.num),
       "确认题不是刚做错的那一道", { picked: cf, wrong: probe });

    /* 确认题必须属于同一考点 */
    const cfAtom = w.eval(`atomOf("${cf.code}", ${cf.num})`);
    const wrongAtom = w.eval(`atomOf("${probe.code}", ${probe.num})`);
    ok(cfAtom === wrongAtom, "确认题属于同一考点（" + cfAtom + "）", { got: cfAtom, want: wrongAtom });

    /* 优先挑没做过的 */
    const rank = w.eval(`(function(){
      var ans = allAnswers["${cf.code}"] || {};
      return ans[${cf.num}] ? "已作答" : "未作答";
    })()`);
    ok(rank === "未作答", "确认题优先选没做过的（当前：" + rank + "）");
  }

  /* ---------------- 诊断题 ---------------- */
  console.log("\n=== 每个考点的诊断题 ===");
  {
    const DIAG_PATH = path.join(DIR, "diagnostic.json");
    ok(fs.existsSync(DIAG_PATH), "diagnostic.json 存在");
    const diag = JSON.parse(fs.readFileSync(DIAG_PATH, "utf8"));
    const picks = diag.picks || {};
    const usable = Object.keys(ATOMS).filter(k => !FALLBACK_IDS.has(k));
    ok(Object.keys(picks).length === usable.length,
       "覆盖率 " + Object.keys(picks).length + " / " + usable.length + "（参考项目是 3421/3421）",
       usable.filter(k => !picks[k]));

    /* 指向的题必须真实存在，且考点对得上 */
    let bad = 0;
    Object.keys(picks).forEach(atom => {
      const p = picks[atom];
      const it = JSON.parse(w.eval(`JSON.stringify((atomIndex()["${atom}"]||[]).filter(function(x){return x.code==="${p.code}"&&x.num===${p.num}})[0]||null)`));
      if (!it) bad++;
    });
    ok(bad === 0, "每条诊断题都指向真实存在的题", bad);

    /* 页面里能取到，且取到的属于该考点 */
    const got = JSON.parse(w.eval(`JSON.stringify(diagnosticFor("int_part"))`));
    ok(!!got && got.code && got.num, "页面能拿到 int_part 的诊断题", got);
    if (got) {
      const a = w.eval(`atomOf("${got.code}", ${got.num})`);
      ok(a === "int_part", "诊断题确实属于该考点（" + a + "）");
    }
    ok(w.eval(`JSON.stringify(diagnosticFor("not_a_real_atom"))`) === "null",
       "不存在的考点返回 null，不炸");

    /* 诊断题优先给没做过的考点用：做过之后就不该再插队 */
    ok(w.eval(`atomAcc("int_part") < 0`) === true, "int_part 尚未作答（诊断题会插队）");
  }

  /* ---------------- 考点 ID 跳转表 ---------------- */
  console.log("\n=== 考点 ID 跳转表（旧 ID 不该变成「不存在」） ===");
  {
    const os = require("os");
    const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "zp-alias-"));

    /* 每个用例一个临时根：只要 knowledge.js + prereq.json + id-aliases.json */
    function fixture(aliases) {
      const root = fs.mkdtempSync(path.join(TMP, "case-"));
      fs.copyFileSync(path.join(DIR, "knowledge.js"), path.join(root, "knowledge.js"));
      fs.copyFileSync(path.join(DIR, "prereq.json"), path.join(root, "prereq.json"));
      if (aliases !== undefined) {
        fs.writeFileSync(path.join(root, "id-aliases.json"),
          JSON.stringify({ version: 1, aliases: aliases }, null, 2));
      }
      return root;
    }
    const aliasIssues = r => r.problems.filter(p => p.rule.startsWith("alias."));
    const A = (root) => require("../scripts/validate-prereq.js").validate(root);

    /* 真实仓库：表是空的，但不该报错 */
    {
      const r = A(fixture({}));
      ok(aliasIssues(r).length === 0, "空表 → 不报错（机制就位，当前无迁移）");
      ok(r.stats.alias && r.stats.alias.count === 0, "统计里如实记 0 条");
    }

    /* 合法：旧 id → 现存考点 */
    {
      const r = A(fixture({ old_domain: { name: "函数定义域（旧）", targets: ["domain"] } }));
      ok(aliasIssues(r).length === 0, "合法别名（→ 现存考点）通过", aliasIssues(r).slice(0, 3));
      ok(r.stats.alias.count === 1, "统计到 1 条别名");
    }

    /* 冲突：旧 id 还是现存考点 —— 两套身份并存，页面不知道认哪个 */
    {
      const r = A(fixture({ domain: { name: "重复", targets: ["deriv_def"] } }));
      ok(aliasIssues(r).some(p => p.rule === "alias.conflict"),
         "旧 id 仍是现存考点 → 报 conflict", aliasIssues(r).map(p => p.rule));
    }

    /* 落点不存在 */
    {
      const r = A(fixture({ gone: { name: "没了", targets: ["no_such_atom"] } }));
      ok(aliasIssues(r).some(p => p.rule === "alias.target"),
         "targets 指向不存在的考点 → 报 target");
    }

    /* 空 targets */
    {
      const r = A(fixture({ gone: { name: "没了", targets: [] } }));
      ok(aliasIssues(r).some(p => p.rule === "alias.empty"),
         "targets 为空 → 报 empty（跳过去也没有落点）");
    }

    /* 指向自己 */
    {
      const r = A(fixture({ gone: { name: "没了", targets: ["gone"] } }));
      ok(aliasIssues(r).some(p => p.rule === "alias.selfLoop"), "targets 含自己 → 报 selfLoop");
    }

    /* 链式跳转：A→B，B 也是别名 —— 解析时要连跳，容易成环 */
    {
      const r = A(fixture({
        old_a: { name: "A", targets: ["old_b"] },
        old_b: { name: "B", targets: ["domain"] }
      }));
      ok(aliasIssues(r).some(p => p.rule === "alias.chain"),
         "targets 指向另一个别名 → 报 chain（要求直接指最终考点）",
         aliasIssues(r).map(p => p.rule));
    }

    /* 非法 JSON */
    {
      const root = fixture({});
      fs.writeFileSync(path.join(root, "id-aliases.json"), "{ not json", "utf8");
      const r = A(root);
      ok(r.problems.some(p => p.rule === "alias.json"), "坏 JSON → 报错而不是崩掉");
    }

    /* 页面侧：旧 ID 要能解析到现存考点 */
    {
      w.eval(`
        PREREQ.aliases = { legacy_domain: { name: "函数定义域（旧名）", targets: ["domain"] } };
      `);
      ok(w.eval(`resolveAtomId("legacy_domain")`) === "domain",
         "resolveAtomId：旧 ID → 现存考点");
      ok(w.eval(`resolveAtomId("domain")`) === "domain", "现存 ID 原样返回");
      ok(w.eval(`resolveAtomId("no_such")`) === null, "完全不存在 → null");
      ok(/函数定义域/.test(w.eval(`atomLabel("legacy_domain")`)) &&
         /已迁移/.test(w.eval(`atomLabel("legacy_domain")`)),
         "旧 ID 的显示名带「已迁移」标注", w.eval(`atomLabel("legacy_domain")`));
      w.eval(`PREREQ.aliases = {}`);   /* 还原，别污染后面的断言 */
    }

    fs.rmSync(TMP, { recursive: true, force: true });
  }

  /* ---------------- 知识关系图 ---------------- */
  console.log("\n=== 知识关系图：默认简洁 + 以选中点为中心 ===");
  {
    const subs = ["高等数学", "线性代数", "大学物理", "大学化学"];

    /* 1. 默认（local 且无中心）必须是空的 —— 不糊一张大图 */
    subs.forEach(sub => {
      const g = JSON.parse(w.eval('JSON.stringify(graphLayout("' + sub + '"))'));
      ok(g.empty === true && g.nodes.length === 0, sub + " 默认无中心 → 不画任何节点");
    });

    /* 2. 全图模式：节点数与考点数一致、边两端都在学科内、坐标有效 */
    subs.forEach(sub => {
      const g = JSON.parse(w.eval('JSON.stringify(graphLayout("' + sub + '", {mode:"full"}))'));
      const atomCount = Object.keys(ATOMS).filter(k => !FALLBACK_IDS.has(k) && ATOMS[k].subject === sub).length;
      ok(g.nodes.length === atomCount, sub + " 全图节点数 " + g.nodes.length + " 与考点数一致");
      const idset = {};
      g.nodes.forEach(n => { idset[n.id] = 1; });
      ok(g.edges.every(e => idset[e.source] && idset[e.target]), sub + " 全图：边两端都在本学科内");
      ok(g.nodes.every(n => Number.isFinite(n.x) && Number.isFinite(n.y)), sub + " 全图：坐标有效");
    });

    /* 3. 局部图：只含中心 + 前置 + 后续，规模要小 */
    const c = "chain_rule";
    const l1 = JSON.parse(w.eval('JSON.stringify(graphLayout("高等数学", {mode:"local", center:"' + c + '", depth:1}))'));
    ok(l1.nodes.some(n => n.id === c && n.isCenter), "局部图里有中心节点且被标记");
    ok(l1.nodes.length >= 3 && l1.nodes.length <= 15,
       "向上 1 层的局部图 " + l1.nodes.length + " 个节点（控制在可读规模）", l1.nodes.length);
    const directPre = JSON.parse(w.eval('JSON.stringify(preOf("' + c + '").map(function(e){return e.source}))'));
    const directNext = JSON.parse(w.eval('JSON.stringify(nextOf("' + c + '").map(function(e){return e.target}))'));
    ok(directPre.every(id => l1.nodes.some(n => n.id === id)), "局部图包含全部直接前置");
    ok(directNext.every(id => l1.nodes.some(n => n.id === id)), "局部图包含全部直接后续");

    /* 4. 深度越大节点越多，但不能爆炸 */
    const l2 = JSON.parse(w.eval('JSON.stringify(graphLayout("高等数学", {mode:"local", center:"' + c + '", depth:2}))'));
    ok(l2.nodes.length >= l1.nodes.length,
       "向上 2 层节点数 " + l2.nodes.length + " ≥ 1 层的 " + l1.nodes.length);
    ok(l2.nodes.length <= 30, "2 层仍控制在 30 个以内（" + l2.nodes.length + "）");

    /* 5. 默认进入是空态，不是全图 */
    w.eval('grState.selected = null; grState.mode = "local"; showView("graph")');
    const svg0 = w.document.getElementById("grSvg");
    const empty0 = w.document.getElementById("grEmpty");
    ok(svg0.querySelectorAll("[data-grnode]").length === 0, "默认进入：SVG 里没有节点（空态）");
    ok(empty0 && !empty0.hidden, "默认进入：显示空态引导");
    ok(empty0.querySelectorAll("[data-grpick]").length >= 2,
       "空态给了 " + empty0.querySelectorAll("[data-grpick]").length + " 个具体入口");
    ok(!!empty0.querySelector("[data-grfull]"), "空态有「看全图」入口");

    /* 5b. 空态里点「看全图」必须真画出东西 —— 这条路径曾经断过：
       全图模式下 selected 本来就是 null，被「没选中就进空态」的逻辑拦住，
       按钮点了等于没点。 */
    {
      const fb = w.document.querySelector("[data-grfull]");
      fb.dispatchEvent(new w.Event("click", { bubbles: true }));
      const svgF = w.document.getElementById("grSvg");
      const nF = svgF.querySelectorAll("[data-grnode]").length;
      ok(w.eval("grState.mode") === "full", "点「看全图」→ mode 切到 full");
      ok(nF > 10, "点「看全图」→ 真画出 " + nF + " 个节点（不是空态）");
      /* 回到空态继续后面的用例 */
      w.eval('grState.mode = "local"; grState.selected = null; renderGraphView();');
      ok(w.document.getElementById("grSvg").querySelectorAll("[data-grnode]").length === 0,
         "切回局部模式且未选中 → 回到空态");
    }

    /* 6. 点空态里的入口 → 画局部图 */
    const pick = empty0.querySelector("[data-grpick]");
    pick.dispatchEvent(new w.Event("click", { bubbles: true }));
    ok(!!w.eval("grState.selected"), "点入口后选中了 " + w.eval("grState.selected"));
    const svg1 = w.document.getElementById("grSvg");
    ok(svg1.querySelectorAll("[data-grnode]").length > 0, "点入口后画出节点");
    ok(svg1.querySelectorAll(".gr-node.is-center").length === 1, "有且只有一个中心节点");

    /* 7. 点图里另一个节点 → 换选中；data-grnode 不再和卡片冲突 */
    const cur = w.eval("grState.selected");
    const others = [...svg1.querySelectorAll("[data-grnode]")]
      .map(e => e.getAttribute("data-grnode")).filter(x => x !== cur);
    ok(others.length > 0, "图里有可点的其他节点");
    if (others.length) {
      svg1.querySelector('[data-grnode="' + others[0] + '"]')
        .dispatchEvent(new w.Event("click", { bubbles: true }));
      ok(w.eval("grState.selected") === others[0], "点其他节点 → 换选中");
      const docCount = w.document.querySelectorAll("[data-grnode]").length;
      const svgCount = w.document.getElementById("grSvg").querySelectorAll("[data-grnode]").length;
      ok(docCount === svgCount,
         "data-grnode 只出现在 SVG 里（卡片改用 data-grjump，不再冲突）");
    }

    /* 8. 详情卡 */
    const panel = w.document.getElementById("grPanel");
    ok(!!panel.querySelector("[data-grgo]"), "详情卡有「开练这个考点」");
    ok(panel.innerHTML.indexOf("gr-card-meta") > 0, "详情卡有学科/章节信息（结构化，不是一句话）");

    /* 9. 切到全图 */
    const fullBtn = w.document.querySelector('#grDepth [data-grdepth="full"]');
    ok(!!fullBtn, "深度栏有「全图」按钮");
    if (fullBtn) {
      fullBtn.dispatchEvent(new w.Event("click", { bubbles: true }));
      const svg2 = w.document.getElementById("grSvg");
      const fullCount = svg2.querySelectorAll("[data-grnode]").length;
      ok(fullCount > l1.nodes.length,
         "切全图后节点数从 " + l1.nodes.length + " 增到 " + fullCount);
    }
    w.eval('grState.selected = null; grState.mode = "local"; grState.depth = 1;');
  }

  /* ---------------- 知识域（按模块看掌握度） ---------------- */
  console.log("\n=== 知识域在页面里的应用 ===");
  {
    ok(w.eval('domainOf("domain")') === "calc-limit", "domain 属于「极限与连续」");
    ok(w.eval('domainOf("int_part")') === "calc-int", "int_part 属于「一元函数积分学」");
    ok(w.eval('domainOf("not_exist")') === null, "不存在的考点 → null，不炸");

    /* 每个考点都能归到域 */
    const allAtoms = Object.keys(ATOMS).filter(k => !FALLBACK_IDS.has(k));
    const noDomain = allAtoms.filter(id => !w.eval(`domainOf("${id}")`));
    ok(noDomain.length === 0, "201 个考点全部有知识域归属", noDomain.slice(0, 5));

    /* 切到按知识域模式，应该出现域卡片 */
    w.eval('masteryMode = "domain"; masteryOpenDomain = null; showView("mastery");');
    const doms = w.document.querySelectorAll(".mst-dom").length;
    ok(doms > 0, "「按知识域」模式下渲染出 " + doms + " 个域卡片（高等数学）");
    ok(doms === 9, "高等数学有 9 个知识域（A(1) 4 + A(2) 5）", doms);

    /* 展开一个域，组内考点要列出来 */
    w.eval('masteryOpenDomain = "calc-int"; renderMasteryView();');
    const rows = w.document.querySelectorAll(".mst-row--sub").length;
    ok(rows > 0, "展开「一元函数积分学」后列出 " + rows + " 个考点");
    w.eval('masteryMode = "atom"; masteryOpenDomain = null;');
  }

  dom.window.close();
  console.log("\n" + (fail ? "✗ 有 " + fail + " 项失败" : "✓ 全部通过（通过 " + pass + " 项）") + "\n");
  process.exitCode = fail ? 1 : 0;
})();
