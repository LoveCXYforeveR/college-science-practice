/* Agent 决策轨迹（A1–A4，2026-12-21）回归。
 * 加载真实 index.html，mock aiPost，验证：
 *   1. coachTrace 数据模型：start / step / find / latestBy / latestForQuestion / 上限 200
 *   2. traceHTML：可展开卡片、转义 HTML、空步骤不渲染
 *   3. 埋点：提示（先问卡点 → 定级给提示）、检验（请求出题 → 生成 → 落库）、
 *            补讲（定位错题 → 错因推断 → 生成补讲 → 检索依据）、纠偏、判分（读提示进度 → 判分 → 记三态 → 排复习）
 *   4. 界面：检验区带轨迹卡；错题卡 / 画像入口引用最近轨迹
 *   5. 降级：AI 失败 / 网络失败也留轨迹（写「降级 / 失败」步骤）
 *   6. 持久化：snapshot 含 coachTrace；applyState 恢复并过滤脏数据
 *   7. 证据落盘：evidenceClean 白名单；snapshot/applyState 保留解答题与追问的依据
 * 跑法：node tests/test-coach-trace.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.resolve(__dirname, "..");
let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
[
  "papers_core.js", "papers_extra.js", "knowledge.js", "prereq.js", "teach_refs.js",
  "retrieval.js", "kt_model.js", "practice.js", "hints_by_atom.js", "c_atoms.js",
  "lessons_by_atom.js", "vendor/katex.min.js", "viz.js", "solutions.js"
].forEach(f => {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) return;
  const tag = '<script src="' + f + '"></script>';
  const code = "<script>" + fs.readFileSync(p, "utf8") + "</script>";
  html = html.replace(tag, function () { return code; });
});
/* bank.js 在运行时懒加载；测试里追加在 </body> 前，boot 后手动 buildBankPapers() */
const _endBody = html.lastIndexOf("</body>");
html = html.slice(0, _endBody) + "<script>" + fs.readFileSync(path.join(ROOT, "bank.js"), "utf8") + "</script>" + html.slice(_endBody);

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); }
}
const wait = ms => new Promise(r => setTimeout(r, ms || 20));

(async function () {
  const dom = new JSDOM(html, {
    runScripts: "dangerously", url: "http://localhost:8080/", pretendToBeVisual: true,
    beforeParse(w) {
      w.scrollTo = function () {};
      w.requestAnimationFrame = cb => { cb(0); return 0; };
      if (!w.matchMedia) w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
      w.indexedDB = { open: () => ({}) };
    }
  });
  await wait(2700);
  const w = dom.window;

  console.log("\n=== 1. 数据模型与查询 ===");
  {
    w.eval("coachTrace = []; _traceSeq = 0;");
    const id = w.eval(`coachTraceStart({kind:"hint", paper:"B", num: 3, subject:"高等数学", atom:"limit_concept", title:"提示决策"})`);
    ok(typeof id === "string" && id.length > 4, "coachTraceStart 返回 id", id);
    ok(w.eval("coachTrace.length") === 1, "push 进 coachTrace");
    const tr = JSON.parse(w.eval("JSON.stringify(coachTrace[0])"));
    ok(tr.id === id && tr.kind === "hint" && tr.paper === "B" && tr.num === 3 && tr.atom === "limit_concept" && tr.title === "提示决策" && tr.at === tr.at, "字段齐全", tr);
    ok(Array.isArray(tr.steps) && tr.steps.length === 0, "steps 初始为空数组");
    w.eval(`traceStep(${JSON.stringify(id)}, "看状态", "已求助 1 次"); traceStep(${JSON.stringify(id)}, "定策略", "先问卡点");`);
    const tr2 = JSON.parse(w.eval("JSON.stringify(traceFind(" + JSON.stringify(id) + "))"));
    ok(tr2.steps.length === 2 && tr2.steps[1].label === "定策略" && /先问卡点/.test(tr2.steps[1].detail), "traceStep 追加步骤");
    ok(w.eval("traceFind('nope')") === null, "查不到返回 null");
    ok(w.eval(`traceLatestBy("paper","B").id`) === id, "traceLatestBy 按字段查最新");
    ok(w.eval(`traceLatestForQuestion("B", 3).id`) === id, "traceLatestForQuestion 按卷-题号查最新");
    const id2 = w.eval(`coachTraceStart({kind:"grade", paper:"B", num: 3})`);
    w.eval(`traceStep(${JSON.stringify(id2)}, "判分", "答对")`);
    ok(w.eval(`traceLatestForQuestion("B", 3).id`) === id2, "同一题多条 → 取最新一条");
    ok(w.eval(`traceLatestForQuestion("B", 4)`) === null, "无记录返回 null");

    /* 步骤过多截断 12；轨迹过多截断 200 */
    for (let i = 0; i < 20; i++) w.eval(`traceStep(${JSON.stringify(id2)}, "步${i}", "细节")`);
    ok(JSON.parse(w.eval("JSON.stringify(traceFind(" + JSON.stringify(id2) + "))")).steps.length === 12, "单条最多 12 步");
    w.eval("for (var i = 0; i < 230; i++) { var tid = coachTraceStart({kind:'test', title:'t' + i}); traceStep(tid, 's', 'd'); }");
    ok(w.eval("coachTrace.length") === 200, "最多保留 200 条", w.eval("coachTrace.length"));
    const lastTr = JSON.parse(w.eval("JSON.stringify(coachTrace[coachTrace.length - 1])"));
    ok(lastTr.title === "t229", "超出时丢最旧的、留最新", lastTr.title);
    ok(w.eval("traceStep('nope','a','b')") === "nope", "未知 id 的 traceStep 不崩");
  }

  console.log("\n=== 2. traceHTML 渲染与转义 ===");
  {
    w.eval(`coachTrace = [];`);
    const id = w.eval(`coachTraceStart({kind:"test", title:"标题<script>alert(1)</script>"})`);
    w.eval(`traceStep(${JSON.stringify(id)}, "步骤<b>一</b>", "内容 <img src=x onerror=1> 含 & 符号")`);
    const h = w.eval(`traceHTML(${JSON.stringify(id)})`);
    ok(/<details class="coach-trace">/.test(h), "可展开 <details> 卡片");
    ok(/教练为什么这样选/.test(h), "标题「教练为什么这样选？」");
    ok(/class="ct-steps"/.test(h) && (h.match(/class="ct-step"/g) || []).length === 1, "渲染 1 个步骤");
    ok(/&lt;script&gt;/.test(h) && h.indexOf("<script>") < 0, "标题里的 script 被转义");
    ok(/&lt;b&gt;/.test(h) && h.indexOf("<img") < 0 && h.indexOf("<b>一") < 0, "步骤里的标签被转义");
    ok(/&amp;/.test(h), "& 被转义");
    const emptyId = w.eval(`coachTraceStart({kind:"test", title:"空"})`);
    ok(w.eval(`traceHTML(${JSON.stringify(emptyId)})`) === "", "无步骤轨迹不渲染");
    ok(w.eval(`traceHTML("nope")`) === "", "未知 id 返回空串");
    ok(w.eval(`traceHTML(null)`) === "", "null 返回空串");
  }

  console.log("\n=== 3. 埋点：知识点检验 → 补讲 → 纠偏 ===");
  {
    w.eval("coachTrace = []; photoBank = []; teachingProgress = {}; checkBusy = {};");
    w.eval(`photoBank.unshift({id:"p1", question:"求 ∫_0^1 x dx", basic:["x^2/2 代入 0 到 1"], detailed:[], kp:"定积分", subject:"高等数学", mastery:"", createdAt:Date.now()})`);
    w.eval('photoCurId="p1"');
    let calls = [], mode = "ok";
    const GOOD = { items: [
      { kind: "concept", q: "定积分一定表示面积吗？", options: { A: "是", B: "不一定" }, answer: "B", why: "可能为负" },
      { kind: "calc", q: "∫_0^1 x dx = ?", options: { A: "1/2", B: "1" }, answer: "A", why: "x^2/2" }
    ] };
    const REMEDY = { cause: "execution", diagnosis: "把系数丢了", lesson: "sin(3x) ~ 3x", variant: { q: "lim sin(2x)/x", options: { A: "1", B: "2" }, answer: "B", why: "=2" } };
    w.aiPost = function (url, body) {
      calls.push({ url: url, body: body });
      if (mode === "reject") return Promise.reject(new Error("网络挂了"));
      if (mode === "fail") return Promise.resolve({ ok: false, error: "模型忙" });
      if (url === "/api/ai/remedy") return Promise.resolve({ ok: true, data: Object.assign({}, REMEDY, { evidence: { atom: "integral_def", items: [{ type: "atom", label: "考点 定积分", text: "定积分是带符号面积" }] } }) });
      return Promise.resolve({ ok: true, data: JSON.parse(JSON.stringify(GOOD)) });
    };

    w.eval('checkReset("photo","p1",{kp:"牛顿–莱布尼茨公式计算定积分",subject:"高等数学",atom:"def_nl",context:"求 ∫_0^1 x dx"})');
    await wait();
    let trCheck = JSON.parse(w.eval('JSON.stringify(traceLatestBy("kind","check"))'));
    ok(trCheck && trCheck.key === "photo:p1" && trCheck.title === "知识点检验", "checkReset 留下 check 轨迹", trCheck && trCheck.kind);
    const labels = trCheck.steps.map(s => s.label);
    ok(labels.indexOf("请求出题") >= 0 && labels.indexOf("生成检验题") >= 0 && labels.indexOf("落库") >= 0, "步骤：请求出题 → 生成检验题 → 落库", labels);
    ok(/2 道/.test(trCheck.steps.filter(s => s.label === "生成检验题")[0].detail), "生成步骤写了题量与类型", trCheck.steps[1].detail);
    ok(labels.indexOf("检索依据") >= 0, "有依据时记「检索依据」步骤", labels);
    ok(w.eval('teachingProgress["photo:p1"].atom') === "def_nl", "teachingProgress 记下 atom（补讲/网课/轨迹复用）");

    const block = w.eval('checkBlockHTML("photo","p1")');
    ok(/<details class="coach-trace">/.test(block), "检验区渲染轨迹卡");
    ok(/教练为什么这样选/.test(block), "检验区可见「教练为什么这样选？」");
    ok(/请求出题/.test(block) && /生成检验题/.test(block), "轨迹卡里能看到出题决策步骤");

    /* 答错 → 自动补讲 */
    w.eval('checkAnswer("photo:p1", 0, "A")');  /* 错 */
    w.eval('checkAnswer("photo:p1", 1, "A")');  /* 对 */
    await wait(40);
    const trRem = JSON.parse(w.eval('JSON.stringify(traceLatestBy("kind","remedy"))'));
    ok(trRem && trRem.key === "photo:p1", "答错补讲留下 remedy 轨迹");
    const rl = trRem.steps.map(s => s.label);
    ok(rl.indexOf("定位错题") >= 0 && rl.indexOf("错因推断") >= 0 && rl.indexOf("生成补讲") >= 0, "步骤：定位错题 → 错因推断 → 生成补讲", rl);
    ok(rl.indexOf("检索依据") >= 0, "补讲带依据时记「检索依据」步骤", rl);
    ok(trRem.steps.filter(s => s.label === "错因推断")[0].detail.indexOf("思路对，算错了") >= 0, "错因推断步骤写出初判类别", trRem.steps[1]);
    const block2 = w.eval('checkBlockHTML("photo","p1")');
    ok(/<details class="coach-trace">/.test(block2) && /答错补讲/.test(block2), "答错后检验区轨迹更新为补讲轨迹");
    ok(/<details class="ev-box">/.test(block2), "答错区域同时渲染 RAG 依据条");

    /* 用户纠偏 */
    w.eval('checkSetCause("photo:p1", "concept")');
    const trCause = JSON.parse(w.eval('JSON.stringify(traceLatestBy("kind","cause"))'));
    ok(trCause && trCause.key === "photo:p1" && trCause.steps.length === 1, "错因纠偏留 cause 轨迹");
    ok(/思路对，算错了/.test(trCause.steps[0].detail) && /两个概念混了/.test(trCause.steps[0].detail), "纠偏步骤记录 AI 原判 → 用户改判", trCause.steps[0].detail);
    ok(/错因纠偏/.test(w.eval('checkBlockHTML("photo","p1")')), "纠偏后检验区轨迹显示纠偏");
  }

  console.log("\n=== 4. 埋点：提示决策 → 判分 ===");
  {
    w.eval("buildBankPapers(); clearSmart(); bankView='quiz'; curQ=0; singleMode=true; currentPaper='B_gs_limit'; loadPaper('B_gs_limit');");
    w.eval("hintProgress = {}; delete teacherSeen;");
    const atomId = w.eval("atomOf('B_gs_limit', 1) || ''");
    ok(!!atomId, "B_gs_limit 第 1 题有 atom（" + atomId + "）");
    w.eval("coachAskHint(1)");
    let trHint = JSON.parse(w.eval('JSON.stringify(traceLatestBy("kind","hint"))'));
    ok(trHint && trHint.paper === "B_gs_limit" && trHint.num === 1, "coachAskHint 留下 hint 轨迹");
    ok(trHint.steps.length === 2 && trHint.steps[0].label === "看状态" && /1 次/.test(trHint.steps[0].detail), "第一击：看状态 → 定策略", trHint.steps);
    ok(/先问卡点/.test(trHint.steps[1].detail), "策略写明「先问卡点，不直接给提示/答案」", trHint.steps[1].detail);
    ok(/<details class="coach-trace">/.test(w.document.getElementById("chb-1").innerHTML), "提示卡里渲染轨迹（第一次）");

    w.eval("hintProgress[1].stuckAt='concept'; coachAskHint(1);");
    trHint = JSON.parse(w.eval('JSON.stringify(traceLatestBy("kind","hint"))'));
    const hl = trHint.steps.map(s => s.label);
    ok(hl.indexOf("看状态") >= 0 && hl.indexOf("定级别") >= 0 && hl.indexOf("取内容") >= 0, "第二击：看状态 → 定级别 → 取内容", hl);
    ok(/第 2 级/.test(trHint.steps.filter(s => s.label === "定级别")[0].detail), "按卡点定到第 2 级", trHint.steps[1].detail);
    ok(hl.indexOf("检索依据") >= 0, "给出提示时记下「检索依据」", hl);
    const chbHtml = w.document.getElementById("chb-1").innerHTML;
    ok(/<details class="coach-trace">/.test(chbHtml) && /定级别/.test(chbHtml), "提示卡里显示本次决策轨迹（第二次）");

    /* 判分（用过提示 → 不算独立） */
    w.eval("selectAnswer(1, 'A')");
    const trG = JSON.parse(w.eval('JSON.stringify(traceLatestBy("kind","grade"))'));
    ok(trG && trG.paper === "B_gs_limit" && trG.num === 1, "revealAnswer 留下 grade 轨迹");
    const gl = trG.steps.map(s => s.label);
    ok(gl.indexOf("读提示进度") >= 0 && gl.indexOf("判分") >= 0 && gl.indexOf("记三态") >= 0 && gl.indexOf("排复习") >= 0, "步骤：读提示进度 → 判分 → 记三态 → 排复习", gl);
    ok(/用过提示：第 2 级/.test(trG.steps[0].detail), "读提示进度：如实记录用过第 2 级提示", trG.steps[0].detail);
    ok(/hinted|revealed/.test(trG.steps[2].detail), "记三态：提示后作答记为 hinted/revealed", trG.steps[2].detail);
    ok(/下次复习|已到期/.test(trG.steps[3].detail), "排复习：写出下次复习间隔", trG.steps[3].detail);

    /* 干净作答（未用提示）→ 记为 independent */
    w.eval("goTo(1); coachAskHint(2); hintProgress[2].stuckAt='concept'; coachAskHint(2);");
    /* 重置提示进度（新一轮独立） */
    w.eval("delete hintProgress[2];");
    const ids = w.eval("JSON.stringify([1,2,3,4].map(function(n){ var q = curQuestionOf(n); return q ? getAnswer('B_gs_limit', q) : ''; }))");
    const correct2 = JSON.parse(ids)[1] || "A";
    w.eval("selectAnswer(2, " + JSON.stringify(correct2) + ")");
    const trG2 = JSON.parse(w.eval('JSON.stringify(traceLatestBy("kind","grade"))'));
    ok(trG2.num === 2 && /未用提示 → 本次算独立作答/.test(trG2.steps[0].detail), "未用提示 → 读提示进度写「未用提示 → 独立」", trG2.steps[0].detail);
    ok(/independent/.test(trG2.steps[2].detail), "记三态：independent", trG2.steps[2].detail);

    /* paintOnly 不记轨迹 */
    const before = w.eval("coachTrace.length");
    w.eval("revealAnswer(2, 'A', curQuestionOf(2), false, true)");
    ok(w.eval("coachTrace.length") === before, "paintOnly 重绘不产生新轨迹");
  }

  console.log("\n=== 5. 降级轨迹：AI 失败 / 网络失败 ===");
  {
    w.eval(`photoBank.unshift({id:"p9", question:"q9", basic:["b"], detailed:[], kp:"定积分", subject:"高等数学", mastery:"", createdAt:Date.now()}); photoCurId="p9";`);
    w.aiPost = function (url) {
      if (url === "/api/ai/check") return Promise.resolve({ ok: false, error: "模型忙" });
      return Promise.resolve({ ok: false, error: "模型忙" });
    };
    /* 用无题库兜底的 kp，走 error 分支 */
    w.eval('checkReset("photo","p9",{kp:"不存在的知识点xyz",subject:"高等数学",context:"q9"})');
    await wait();
    const trE = JSON.parse(w.eval('JSON.stringify(traceLatestBy("key","photo:p9"))'));
    ok(trE && trE.kind === "check", "失败也留轨迹");
    const el = trE.steps.map(s => s.label);
    ok(el.indexOf("降级") >= 0 && el.indexOf("落库") >= 0, "AI 返回失败 → 记「降级」+「落库」", el);
    ok(/AI 出题失败/.test(trE.steps.filter(s => s.label === "降级")[0].detail), "降级原因写明", trE.steps[1].detail);

    w.aiPost = function () { return Promise.reject(new Error("网络挂了")); };
    w.eval(`photoBank.unshift({id:"p10", question:"q10", basic:[], detailed:[], kp:"不存在的知识点xyz", subject:"高等数学", mastery:"", createdAt:Date.now()});`);
    w.eval('checkReset("photo","p10",{kp:"不存在的知识点xyz",subject:"高等数学",context:"q10"})');
    await wait();
    const trN = JSON.parse(w.eval('JSON.stringify(traceLatestBy("key","photo:p10"))'));
    ok(trN && trN.steps.some(s => s.label === "失败" && /网络失败/.test(s.detail)), "网络失败 → 记「失败」步骤", trN && trN.steps);
    ok(w.eval('traceHTML(' + JSON.stringify(trN.id) + ')').indexOf("网络失败") >= 0, "失败轨迹可渲染");
  }

  console.log("\n=== 6. 界面入口（错题卡 / 画像 / 报告页） ===");
  {
    const src = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
    ok(/traceLatestForQuestion\(item\.paper, item\.q\.num\)/.test(src), "错题卡挂最近一条该题轨迹");
    const iErr = src.indexOf("traceLatestForQuestion(item.paper, item.q.num)");
    ok(src.slice(iErr - 300, iErr + 300).indexOf("ec-toggle") >= 0, "错题卡轨迹在条目折叠区内");
    ok(/if \(typeof coachTrace !== "undefined" && coachTrace\.length\) \{\s*h \+= traceHTML\(coachTrace\[coachTrace\.length - 1\]\)/.test(src), "画像总览卡挂最近一次轨迹");
    const iAsk = src.indexOf("var coachAskHint");
    const hintBlock = src.slice(src.indexOf("function coachAskHint(num)"), src.indexOf("function deriveCoachMastery"));
    ok((hintBlock.match(/traceHTML\(trId\)/g) || []).length >= 4, "提示卡各分支都追加轨迹（ask/fallback/reveal/example/hint）", (hintBlock.match(/traceHTML\(trId\)/g) || []).length);
    ok(/教练为什么这样选/.test(src) && /coach-trace/.test(fs.readFileSync(path.join(ROOT, "app.css"), "utf8")), "轨迹卡片样式已定义（app.css）");
    ok(/\.ev-box/.test(fs.readFileSync(path.join(ROOT, "app.css"), "utf8")), "证据条样式已定义（app.css）");
  }

  console.log("\n=== 7. 持久化与证据落盘 ===");
  {
    w.eval(`coachTrace = [];
      var tA = coachTraceStart({kind:"grade", paper:"A", num: 5, title:"判分与掌握度", atom:"limit_concept"});
      traceStep(tA, "判分", "答对");
      solutionBank = [{id:"sol_x", question:"q", stem:"求极限", parts:[{ask:"a",answer:"b",steps:[{t:"",b:"步骤"}]}], subject:"高等数学", mastery:null,
        evidence: { atom:"limit_concept", subject:"高等数学", items:[{type:"atom",label:"考点 极限",text:"极限定义",ref:"atom:limit_concept"},{type:"course",label:"网课",text:"第1讲"}], text:"[考点 极限] 极限定义" } }];
    `);
    const snap = JSON.parse(w.eval("JSON.stringify(snapshot())"));
    ok(Array.isArray(snap.coachTrace) && snap.coachTrace.length >= 1, "snapshot 含 coachTrace");
    const lastT = snap.coachTrace[snap.coachTrace.length - 1];
    ok(lastT.kind === "grade" && lastT.steps.length === 1 && lastT.steps[0].label === "判分", "轨迹随快照落盘", lastT);
    const sb = snap.solutionBank.filter(x => x.id === "sol_x")[0];
    ok(sb && sb.evidence && sb.evidence.items.length === 2 && sb.evidence.atom === "limit_concept", "解答题依据随快照落盘", sb && sb.evidence);

    /* 脏数据：applyState 过滤 */
    const dirty = JSON.parse(JSON.stringify(snap));
    dirty.coachTrace.push(null, "坏条目", { id: "x1", title: "无步骤", steps: [] }, { id: "x2", title: "步骤脏", steps: [{ label: "ok", detail: "d" }, null, { label: "", detail: "" }] });
    dirty.coachTrace[0].steps = dirty.coachTrace[0].steps.concat(new Array(30).fill({ label: "多", detail: "余" }));
    w.eval("coachTrace = []");
    w.applyState(dirty);
    const restored = JSON.parse(w.eval("JSON.stringify(coachTrace)"));
    ok(restored.length === 2, "applyState 过滤空对象/无步骤轨迹", restored.length);
    ok(restored[0].id === lastT.id && restored[0].steps.length === 12, "恢复轨迹且单条最多 12 步", restored[0] && restored[0].steps.length);
    ok(restored[1].id === "x2" && restored[1].steps.length === 1, "过滤脏步骤", restored[1] && restored[1].steps);
    ok(w.eval("typeof coachTrace[0].id") === "string", "id 为字符串");

    /* evidenceClean */
    const ec = JSON.parse(w.eval(`JSON.stringify([
      evidenceClean(null),
      evidenceClean({ items: [] }),
      evidenceClean({ atom: "a", items: [{ type: "atom", label: "L", text: "T", ref: "r", extra: "不该留" }, { type: "x", label: "", text: "缺label" }, null] }),
      evidenceClean({ items: [{ type: "hint", label: "长".repeat(80), text: "字".repeat(600) }] })
    ])`));
    ok(ec[0] === null && ec[1] === null, "空证据 → null");
    ok(ec[2] && ec[2].items.length === 1 && ec[2].items[0].label === "L" && ec[2].items[0].ref === "r" && ec[2].items[0].extra === undefined, "白名单字段保留、多余字段丢弃");
    ok(ec[3].items[0].label.length === 40 && ec[3].items[0].text.length === 260, "超长 label/text 截断");

    /* 反序列化后的解答题依据恢复 */
    const dirty2 = JSON.parse(JSON.stringify(snap));
    dirty2.solutionBank[0].evidence = { atom: "a", items: [{ type: "atom", label: "L", text: "T" }, { type: "", label: "", text: "" }], text: "x" };
    w.applyState(dirty2);
    const sb2 = JSON.parse(w.eval("JSON.stringify(solutionBank.filter(function(x){return x.id==='sol_x';})[0].evidence)"));
    ok(sb2 && sb2.items.length === 1, "applyState 恢复依据并过滤脏项", sb2);
  }

  dom.window.close();
  console.log("\n" + (fail === 0 ? "✓ 决策轨迹回归全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败（通过 " + pass + "）"));
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });

