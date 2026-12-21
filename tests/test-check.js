/* 知识点检验机制回归（用户长期记忆 2026-12-18「知识点检验规则」）。
 * 加载真实 index.html，mock aiPost，验证：
 *   1. AI_P_CHECK 约束（概念判断 + 计算/初值应用各 1 道、最多 2 道、公式规范）
 *   2. checkNormalizeItems 字段清洗（answer 必须在选项里、选项不足丢弃、非法 kind 降级、最多 2 道）
 *   3. checkReset：出题请求带 kp/subject/context；成功后 items 落进 teachingProgress 并可渲染
 *   4. checkAnswer：答对/答错判分；每题只判一次；全对 → passed → 标记掌握；
 *      答错 → failed 且不标掌握；重测作废旧作答并累加 tries
 *   5. 入口拦截：拍照「我掌握了」未通过检验不标 known；解答题「完全掌握」未通过检验不写 solMastery
 *   6. 错误/网络失败 → status=error + 重试按钮；空/未知 key 不崩
 *   7. 持久化：snapshot 含 teachingProgress；applyState 恢复且过滤脏数据
 * 跑法：node tests/test-check.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.resolve(__dirname, "..");
let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
[
  "papers_core.js", "papers_extra.js", "knowledge.js", "prereq.js",
  "practice.js", "solutions.js", "hints_by_atom.js", "c_atoms.js",
  "vendor/katex.min.js", "viz.js"
].forEach(f => {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) return;
  const tag = '<script src="' + f + '"></script>';
  const code = "<script>" + fs.readFileSync(p, "utf8") + "</script>";
  html = html.replace(tag, function () { return code; });
});

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); }
}
const tick = (ms) => new Promise(r => setTimeout(r, ms || 15));

const dom = new JSDOM(html, {
  runScripts: "dangerously", url: "http://localhost:8080/", pretendToBeVisual: true,
  beforeParse(w) {
    w.scrollTo = () => {};
    w.requestAnimationFrame = cb => { cb(0); return 0; };
    if (!w.matchMedia) w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  }
});
const w = dom.window;

setTimeout(async () => {
  try {
    /* mock aiPost：记录请求，按模式返回 */
    let calls = [], mode = "ok", customData = null;
    const GOOD = {
      items: [
        { kind: "concept", q: "定积分一定表示面积吗？", options: { A: "是", B: "不一定，可能为负" }, answer: "B", why: "被积函数为负时积分为负" },
        { kind: "calc", q: "∫_0^1 x dx = ?", options: { A: "1/2", B: "1", C: "2" }, answer: "A", why: "x 的原函数是 x^2/2" }
      ]
    };
    const REMEDY = {
      cause: "execution",
      diagnosis: "你选了 A：把极限直接算成 1，漏了系数。",
      lesson: "等价无穷小替换后要保留系数：sin(3x) 换成 3x，不是 x。",
      variant: {
        q: "求 lim_{x→0} sin(2x)/x 的值",
        options: { A: "1", B: "2", C: "0", D: "不存在" },
        answer: "B", why: "sin(2x)~2x，原式 = 2。"
      }
    };
    w.aiPost = function (url, body) {
      calls.push({ url: url, body: body });
      if (mode === "reject") return Promise.reject(new Error("网络挂了"));
      if (mode === "fail") return Promise.resolve({ ok: false, error: "模型忙" });
      if (url === "/api/ai/remedy") return Promise.resolve({ ok: true, data: JSON.parse(JSON.stringify(REMEDY)) });
      return Promise.resolve({ ok: true, data: mode === "custom" ? customData : JSON.parse(JSON.stringify(GOOD)) });
    };

    console.log("\n=== 1. AI_P_CHECK 与公式规范 ===");
    {
      const p = w.eval("AI_P_CHECK");
      ok(/kind=concept/.test(p) && /kind=calc/.test(p), "要求概念判断 + 计算/初值应用");
      ok(/一共 2 道/.test(p), "限定 2 道");
      ok(/不能照抄刚讲的原题/.test(p), "禁止照抄原题");
      ok(/answer 只能是 options 里的键/.test(p), "答案必须对应选项");
      ok(p.indexOf("\\frac{分子}{分母}") >= 0, "检验题也遵守公式规范");
      ok(p.indexOf("反斜杠必须双写") >= 0, "含 JSON 双反斜杠约束");
    }

    console.log("\n=== 2. checkNormalizeItems 字段清洗 ===");
    {
      const r = w.eval(`JSON.stringify(checkNormalizeItems(${JSON.stringify({
        items: [
          { kind: "concept", q: "好题1", options: { A: "对", B: "错" }, answer: "a", why: "w" },
          { kind: "乱写", q: "好题2", options: { A: "1", B: "2" }, answer: "B", why: "w" },
          { kind: "calc", q: "第三道", options: { A: "x", B: "y" }, answer: "A", why: "" }
        ]
      })}))`);
      const items = JSON.parse(r);
      ok(items.length === 2, "最多保留 2 道", items.length);
      ok(items[0].answer === "A", "answer 转大写", items[0].answer);
      ok(items[0].kind === "concept", "第一道保留 concept");
      ok(items[1].kind === "calc", "非法 kind 按顺序降级成 calc", items[1].kind);
      const r2 = JSON.parse(w.eval(`JSON.stringify(checkNormalizeItems(${JSON.stringify({
        items: [
          { kind: "concept", q: "答不在选项", options: { A: "对", B: "错" }, answer: "C", why: "" },
          { kind: "concept", q: "只有一个选项", options: { A: "唯一" }, answer: "A", why: "" },
          { kind: "calc", q: "好题", options: { A: "1", B: "2" }, answer: "B", why: "w" }
        ]
      })}))`));
      ok(r2.length === 1 && r2[0].q === "好题", "answer 不在选项 / 选项不足的题会被丢掉", r2.map(x => x.q));
      ok(JSON.parse(w.eval("JSON.stringify(checkNormalizeItems(null))")).length === 0, "null 返回空数组不崩");
    }

    console.log("\n=== 3. checkReset：出题请求与落库 ===");
    {
      w.eval('photoBank=[]; teachingProgress={}; checkBusy={};');
      w.eval(`photoBank.unshift({id:"p1", question:"求 ∫_0^1 x dx", basic:["x^2/2 代入 0 到 1"], detailed:[], kp:"定积分", subject:"高等数学", mastery:"", createdAt:Date.now()})`);
      w.eval('photoCurId="p1"');
      calls = []; mode = "ok";
      w.eval('checkReset("photo","p1",{kp:"定积分",subject:"高等数学",context:"求 ∫_0^1 x dx"})');
      ok(w.eval('!!checkBusy["photo:p1"]'), "出题中 busy 标记为真");
      ok(calls.length === 1 && calls[0].url === "/api/ai/check", "调的是 /api/ai/check", calls.map(c => c.url));
      ok(calls[0].body.kp === "定积分" && calls[0].body.subject === "高等数学" && /∫_0\^1/.test(calls[0].body.context),
        "请求带上 kp / subject / context", calls[0].body);
      await tick();
      ok(!w.eval('!!checkBusy["photo:p1"]'), "完成后 busy 清除");
      const t = JSON.parse(w.eval('JSON.stringify(teachingProgress["photo:p1"])'));
      ok(t && t.items.length === 2, "两道题落进 teachingProgress", t && t.items.length);
      ok(t && t.items[0].kind === "concept" && t.items[1].kind === "calc", "类型是概念判断 + 计算应用");
      ok(t && t.status === "testing", "初始状态 testing");
      ok(t && t.items[0].userAnswer === "" && t.items[0].correct === null, "初始未作答");
      const block = w.eval('checkBlockHTML("photo","p1")');
      ok(/概念判断/.test(block) && /计算应用/.test(block), "渲染出两类标签");
      ok(/data-chk-pick="photo:p1"/.test(block), "选项按钮带 data-chk-pick");
      ok(/data-chk-idx="0"/.test(block) && /data-chk-idx="1"/.test(block), "两个题的 idx 都在");
    }

    console.log("\n=== 4. checkAnswer：判分 → 掌握 ===");
    {
      const key = "photo:p1";
      w.eval(`checkAnswer("${key}", 0, "B")`);       /* 第 1 题答对 */
      let t = JSON.parse(w.eval(`JSON.stringify(teachingProgress["${key}"])`));
      ok(t.items[0].correct === true && t.items[0].userAnswer === "B", "答对记录 correct=true");
      ok(t.status === "testing", "只答一题时还没通过");
      ok(w.eval('photoBank[0].mastery') !== "known", "未全部答完不标掌握");
      /* 重复点同一题：不允许改答案 */
      w.eval(`checkAnswer("${key}", 0, "A")`);
      t = JSON.parse(w.eval(`JSON.stringify(teachingProgress["${key}"])`));
      ok(t.items[0].userAnswer === "B", "每题只判一次（重复点击无效）", t.items[0].userAnswer);
      /* 第 2 题答对 → 全对 → passed + 标掌握 */
      w.eval(`checkAnswer("${key}", 1, "A")`);
      t = JSON.parse(w.eval(`JSON.stringify(teachingProgress["${key}"])`));
      ok(t.status === "passed", "两题全对 → status=passed", t.status);
      ok(w.eval(`checkPassed("${key}")`) === true, "checkPassed 为真");
      ok(w.eval('photoBank[0].mastery') === "known", "通过检验后自动标记 photo mastery=known");
      const block = w.eval('checkBlockHTML("photo","p1")');
      ok(/检验通过/.test(block), "界面显示通过");
      ok(/data-chk-pick[^>]*disabled/.test(block) || !/data-chk-pick/.test(block), "通过后选项不可再点");
    }

    console.log("\n=== 5. 答错 → 定位 + 短补讲 + 变式再测（P0-1 / P0-3） ===");
    {
      w.eval(`photoBank.unshift({id:"p2", question:"q2", basic:["b"], detailed:[], kp:"定积分", subject:"高等数学", mastery:"", createdAt:Date.now()})`);
      w.eval('photoCurId="p2"');
      mode = "ok"; calls = [];
      w.eval('checkReset("photo","p2",{kp:"定积分",subject:"高等数学",context:"q2"})');
      await tick();
      const key = "photo:p2";
      w.eval(`checkAnswer("${key}", 0, "A")`);   /* 错：正确是 B */
      w.eval(`checkAnswer("${key}", 1, "A")`);   /* 对 */
      await tick();                              /* 等自动补讲回来 */
      let t = JSON.parse(w.eval(`JSON.stringify(teachingProgress["${key}"])`));
      ok(t.status === "failed", "有错 → status=failed", t.status);
      ok(t.items[0].correct === false && t.items[1].correct === true, "逐题对错记录正确");
      ok(t.remedy && t.remedy.diagnosis && t.remedy.lesson, "答错后自动出「错在哪 + 短补讲」", t.remedy && t.remedy.diagnosis);
      ok(t.remedy.variant && t.remedy.variant.answer === "B", "同考点变式题已生成");
      ok(t.cause === "execution", "P0-3 错因自动推断写入 t.cause", t.cause);
      ok(calls.some(c => c.url === "/api/ai/remedy"), "调了 /api/ai/remedy");
      const block = w.eval('checkBlockHTML("photo", "p2")');
      ok(/错在哪/.test(block) && /补一句/.test(block) && /变式再测/.test(block), "界面显示 错在哪 + 补讲 + 变式");
      ok(/data-chk-vpick="photo:p2"/.test(block), "变式选项可点");
      /* P0-3 纠偏：模型推断的错因可一键改，改完留来源标记（AI vs 用户），供之后算误判率 */
      ok(/data-chk-cause="photo:p2"/.test(block) && (block.match(/chk-cause-opt/g) || []).length >= 5, "错因区给五类纠偏按钮", (block.match(/chk-cause-opt/g) || []).length);
      w.eval('checkSetCause("photo:p2", "concept")');
      let tc = JSON.parse(w.eval('JSON.stringify(teachingProgress["photo:p2"])'));
      ok(tc.cause === "concept" && tc.causeSrc === "user" && tc.remedy.cause === "concept", "用户纠偏写回 cause / causeSrc=user / remedy.cause", { cause: tc.cause, src: tc.causeSrc });
      const bC = w.eval('checkBlockHTML("photo", "p2")');
      ok(/（你改的）/.test(bC), "界面标明「（你改的）」");
      w.eval('checkSetCause("photo:p2", "execution")');   /* 恢复，后续用例仍按 execution 断言 */
      tc = JSON.parse(w.eval('JSON.stringify(teachingProgress["photo:p2"])'));
      ok(tc.cause === "execution" && tc.causeSrc === "user", "可改回原类；causeSrc 仍记 user");
      /* 变式答错 → 不算通过，给「再换一道」 */
      w.eval(`checkVariant("${key}", "A")`);
      t = JSON.parse(w.eval(`JSON.stringify(teachingProgress["${key}"])`));
      ok(t.status === "failed" && t.remedy.variant.correct === false, "变式答错不算通过");
      const b2 = w.eval('checkBlockHTML("photo", "p2")');
      ok(/再换一道/.test(b2) && /data-chk-vretry="photo:p2"/.test(b2), "变式答错给「再换一道」");
      ok(w.eval('photoBank[0].mastery') !== "known", "变式未对不标掌握");
      /* 再换一道：重新生成补讲/变式，旧作答重置 */
      const before = calls.length;
      w.eval(`checkRemedy("${key}")`);
      await tick();
      ok(calls.length === before + 1 && calls[calls.length - 1].url === "/api/ai/remedy", "再换一道重新调 remedy");
      t = JSON.parse(w.eval(`JSON.stringify(teachingProgress["${key}"])`));
      ok(t.remedy.variant.userAnswer === "" && t.remedy.variant.correct === null, "新变式重置作答");
      /* 变式答对 → passed + 标掌握 */
      w.eval(`checkVariant("${key}", "B")`);
      t = JSON.parse(w.eval(`JSON.stringify(teachingProgress["${key}"])`));
      ok(t.status === "passed", "变式答对 → passed", t.status);
      ok(w.eval(`checkPassed("${key}")`) === true, "checkPassed 为真");
      ok(w.eval('photoBank[0].mastery') === "known", "补讲闭环通过后标掌握");
      /* 重测整组仍能用 */
      w.eval(`checkStartByKey("photo:p2")`);
      await tick();
      const t2 = JSON.parse(w.eval(`JSON.stringify(teachingProgress["${key}"])`));
      ok(t2.tries === 2 && t2.items.every(x => x.userAnswer === ""), "重测整组：tries 累加、作答清空");
    }

    console.log("\n=== 5b. 自检（why 空 / 照抄原题 / 选项重复）与题库兜底（P0-2） ===");
    {
      const ctx = "题目：求 lim(x→0) sin3x/sin5x";
      const got = w.eval(`JSON.stringify(checkNormalizeItems(${JSON.stringify({
        items: [
          { kind: "concept", q: "无解析题", options: { A: "对", B: "错" }, answer: "A", why: "" },
          { kind: "calc", q: "求 lim(x→0) sin3x/sin5x", options: { A: "3/5", B: "5/3" }, answer: "A", why: "等价替换" },
          { kind: "calc", q: "求 lim(x→0) sin2x/sin7x", options: { A: "2/7", B: "2/7" }, answer: "B", why: "x 约掉" },
          { kind: "calc", q: "好题", options: { A: "1", B: "2" }, answer: "B", why: "因为" }
        ]
      })}, ${JSON.stringify(ctx)}))`);
      const items = JSON.parse(got);
      ok(items.length === 1 && items[0].q === "好题", "自检丢弃无解析 / 照抄原题 / 选项重复不足的题", items.map(x => x.q));
      /* 模型返回 0 题 → 题库同考点兜底 */
      mode = "custom"; customData = { items: [] };
      w.eval('delete teachingProgress["photo:p5"]');
      w.eval('checkReset("photo","p5",{kp:"等价无穷小替换",subject:"高等数学",atom:"equiv_inf",context:"求 lim(x→0) sin3x/sin5x"})');
      await tick();
      let t5 = JSON.parse(w.eval('JSON.stringify(teachingProgress["photo:p5"])'));
      ok(t5 && t5.items.length >= 1, "模型给 0 题 → 题库兜底补上", t5 && t5.items.length);
      ok(t5 && t5.items[0].from === "bank", "兜底题标记 from=bank");
      ok(t5 && t5.items[0].options && t5.items[0].answer && t5.items[0].why, "兜底题可判分（选项/答案/解析齐）");
      ok(t5 && t5.status === "testing", "兜底后可直接作答");
      /* 模型网络失败 + atom 有效 → 也走兜底 */
      mode = "reject";
      w.eval('delete teachingProgress["photo:p6"]');
      w.eval('checkReset("photo","p6",{kp:"等价无穷小替换",subject:"高等数学",atom:"equiv_inf",context:"求 lim(x→0) sin3x/sin5x"})');
      await tick();
      const t6 = JSON.parse(w.eval('JSON.stringify(teachingProgress["photo:p6"])'));
      ok(t6 && t6.items.length >= 1 && t6.status === "testing", "网络失败也走题库兜底", t6 && t6.status);
      mode = "ok";
    }

    console.log("\n=== 5c. 错因自动推断计入用户模型（P0-3） ===");
    {
      w.eval('coachCause = {}; answerLog = [];');
      const m = JSON.parse(w.eval('JSON.stringify(userModelOf("高等数学"))'));
      const c = m.causes.filter(x => x.id === "execution")[0];
      ok(c && c.count >= 1, "teachingProgress 的自动错因计入 cause 分布", c);
      ok(m.topCause && m.topCause.id === "execution", "topCause 自动指向 execution", m.topCause);
    }

    console.log("\n=== 6. 入口拦截：拍照「我掌握了」 ===");
    {
      w.eval(`photoBank.unshift({id:"p3", question:"q3", basic:["b"], detailed:[], kp:"定积分", subject:"高等数学", mastery:"", createdAt:Date.now()})`);
      w.eval('photoCurId="p3"');
      mode = "ok"; calls = [];
      w.eval('photoMastered()');
      ok(w.eval('photoBank[0].mastery') !== "known", "未通过检验点「我掌握了」不会标 known");
      ok(calls.length === 1 && calls[0].url === "/api/ai/check", "点「我掌握了」触发检验题生成");
      await tick();
      const key = "photo:p3";
      ok(JSON.parse(w.eval(`JSON.stringify(teachingProgress["${key}"])`)).items.length === 2, "题已生成");
      w.eval(`checkAnswer("${key}", 0, "B")`);
      w.eval(`checkAnswer("${key}", 1, "A")`);
      ok(w.eval('photoBank[0].mastery') === "known", "通过后标 known（无需再点）");
      /* 通过后再点「我掌握了」直接通过，不再调 API */
      calls = [];
      w.eval('photoMastered()');
      ok(calls.length === 0 && w.eval('photoBank[0].mastery') === "known", "已通过的再点不重复出题");
    }

    console.log("\n=== 7. 入口拦截：解答题「完全掌握」 ===");
    {
      const sid = "sol_t1";
      w.eval(`solutionBank.unshift({id:"${sid}", question:"求 ∫_0^1 x dx", stem:"求 ∫_0^1 x dx", parts:[{ask:"求值",answer:"1/2",steps:[{t:"",b:"x^2/2 代入"}]}], subject:"高等数学", atom:"定积分", mastery:null})`);
      w.eval(`delete solMastery["${sid}"]; delete teachingProgress["sol:${sid}"];`);
      const li = w.document.getElementById("solList");
      ok(!!li, "#solList 存在");
      li.innerHTML = '<div class="sol-card" data-id="' + sid + '"><button type="button" data-sol="rate" data-rate="known">完全掌握</button></div>';
      mode = "ok"; calls = [];
      li.querySelector("button").click();
      ok(w.eval(`solMastery["${sid}"] || ""`) !== "known", "未通过检验点「完全掌握」不写 solMastery");
      ok(calls.length === 1 && calls[0].url === "/api/ai/check", "拦截时触发出题");
      ok(calls[0].body.kp === "定积分", "出题带上了该题的考点", calls[0].body.kp);
      await tick();
      const key = "sol:" + sid;
      ok(JSON.parse(w.eval(`JSON.stringify(teachingProgress["${key}"])`)).items.length === 2, "解答题检验题已生成");
      w.eval(`checkAnswer("${key}", 0, "B")`);
      w.eval(`checkAnswer("${key}", 1, "A")`);
      ok(w.eval(`solMastery["${sid}"]`) === "known", "通过后 solMastery 写入 known");
      /* 通过后再点「完全掌握」不再拦截 */
      calls = [];
      li.innerHTML = '<div class="sol-card" data-id="' + sid + '"><button type="button" data-sol="rate" data-rate="known">完全掌握</button></div>';
      li.querySelector("button").click();
      ok(calls.length === 0, "通过后再点不重复出题");
    }

    console.log("\n=== 8. 错误 / 网络失败降级 ===");
    {
      w.eval(`photoBank.unshift({id:"p4", question:"q4", basic:[], detailed:[], kp:"极限", subject:"高等数学", mastery:"", createdAt:Date.now()})`);
      w.eval('photoCurId="p4"');
      mode = "fail"; calls = [];
      w.eval('checkReset("photo","p4",{kp:"极限",subject:"高等数学",context:"q4"})');
      await tick();
      let t = JSON.parse(w.eval('JSON.stringify(teachingProgress["photo:p4"])'));
      ok(t.status === "error", "模型报错 → status=error", t.status);
      ok(/模型忙/.test(t.error || ""), "错误信息保留", t.error);
      ok(/data-chk-start="photo:p4"/.test(w.eval('checkBlockHTML("photo","p4")')), "错误时显示重试按钮");
      mode = "reject"; calls = [];
      w.eval('checkReset("photo","p4",{kp:"极限",subject:"高等数学",context:"q4"})');
      await tick();
      t = JSON.parse(w.eval('JSON.stringify(teachingProgress["photo:p4"])'));
      ok(t.status === "error" && /网络挂了/.test(t.error || ""), "网络失败也落到 error 且不抛崩", t.error);
      ok(w.eval('!!checkBusy["photo:p4"]') === false, "失败后 busy 清除");
      mode = "ok";
    }

    console.log("\n=== 9. 空 / 未知 key 不崩 ===");
    {
      let threw = false;
      try {
        w.eval('checkAnswer("photo:nope", 0, "A")');
        w.eval('checkStartByKey("sol:nope")');
        const b = w.eval('checkBlockHTML("photo","nope")');
        if (!/开始检验/.test(b)) threw = true;
      } catch (e) { threw = true; console.log("    异常:", e.message); }
      ok(!threw, "未知 key 调答案/开始/渲染都不抛错");
      ok(/开始检验/.test(w.eval('checkBlockHTML("photo","nope")')), "无记录时渲染「开始检验」入口");
    }

    console.log("\n=== 10. 持久化：snapshot / applyState + 脏数据过滤 ===");
    {
      const snap = w.eval("JSON.stringify(snapshot())");
      ok(/"teachingProgress"/.test(snap), "snapshot 含 teachingProgress");
      const parsed = JSON.parse(snap);
      ok(parsed.teachingProgress && parsed.teachingProgress["photo:p1"], "已通过记录在快照里");
      /* 注入脏数据后 applyState：应被过滤 */
      parsed.teachingProgress["photo:bad"] = {
        at: 1, subject: "x", kp: "y", source: "photo", id: "bad", status: "passed", tries: 1,
        items: [{ kind: "concept", q: "答案不在选项", options: { A: "1", B: "2" }, answer: "Z", why: "" }]
      };
      parsed.teachingProgress["sol:evil"] = { status: "passed", items: "not-array" };
      parsed.teachingProgress["badkey"] = { status: "passed", items: [] };
      w.applyState(parsed);
      const tp = JSON.parse(w.eval("JSON.stringify(teachingProgress)"));
      ok(!tp["photo:bad"], "answer 不在选项的脏记录被丢弃");
      ok(!tp["sol:evil"], "items 非数组的脏记录被丢弃");
      ok(!tp["badkey"], "非法 key 被丢弃");
      ok(tp["photo:p1"].status === "passed" && tp["photo:p1"].items.length === 2, "合法记录完整恢复");
      ok(tp["photo:p1"].items[0].userAnswer === "B" && tp["photo:p1"].items[0].correct === true, "作答与判分恢复");
      ok(tp["sol:sol_t1"] && tp["sol:sol_t1"].status === "passed", "解答题记录也恢复");
      ok(tp["photo:p2"] && tp["photo:p2"].cause === "execution", "自动错因持久化");
      parsed.teachingProgress["photo:p1"].cause = "concept";
      parsed.teachingProgress["photo:p1"].remedy = {
        at: 1, cause: "concept", diagnosis: "错在哪", lesson: "补一句",
        variant: { q: "变式题", options: { A: "1", B: "2" }, answer: "B", why: "因为",
                   userAnswer: "B", correct: true, at: 2 }
      };
      w.applyState(parsed);
      const tp2 = JSON.parse(w.eval("JSON.stringify(teachingProgress)"));
      ok(tp2["photo:p1"] && tp2["photo:p1"].cause === "concept", "补讲里的错因随记录持久化");
      ok(tp2["photo:p1"] && tp2["photo:p1"].remedy && tp2["photo:p1"].remedy.variant &&
         tp2["photo:p1"].remedy.variant.answer === "B" && tp2["photo:p1"].remedy.variant.userAnswer === "B",
         "补讲与变式（含作答）持久化恢复");
    }

    console.log("\n" + (fail === 0 ? "✓ 全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败（通过 " + pass + "）"));
    process.exit(fail === 0 ? 0 : 1);
  } catch (e) {
    console.log("异常: " + e.message + "\n" + (e.stack || "").split("\n").slice(0, 5).join("\n"));
    process.exit(1);
  }
}, 2200);
