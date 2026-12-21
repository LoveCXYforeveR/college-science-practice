/* 用户模型 P0 回归（2026-12-16）。
 * jsdom 加载真实 index.html，验证四步：
 *   1. utterance 真相源（只记用户、持久化、脏值过滤）
 *   2. userModelOf 五维（弱项/错因/表达/求助/时段）+ 学科隔离
 *   3. 系统出口：coachHistoryOf 同考点检索（不串台、最多3条）
 *   4. 用户出口：profileSentence 一句话画像 + 样本不足不编造
 * 跑法：node tests/test-user-model.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.resolve(__dirname, "..");
let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
["papers_core.js", "papers_extra.js", "knowledge.js", "prereq.js",
 "practice.js", "solutions.js", "hints_by_atom.js", "c_atoms.js"].forEach(f => {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) return;
  html = html.replace('<script src="' + f + '"></script>', "<script>" + fs.readFileSync(p, "utf8") + "</script>");
});

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); }
}

const dom = new JSDOM(html, {
  runScripts: "dangerously", url: "http://localhost:8080/", pretendToBeVisual: true,
  beforeParse(w) {
    w.scrollTo = () => {}; w.requestAnimationFrame = cb => { cb(0); return 0; };
    if (!w.matchMedia) w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  }
});
const w = dom.window;

setTimeout(() => {
  try {
    console.log("\n=== 1. utterance 真相源 ===");
    {
      w.eval("answerLog=[]; coachCause={}; utterance=[]");
      let r = JSON.parse(w.eval("JSON.stringify(recordUtterance('  两层循环  ', 'C语言', 'loop_boundary', 'code_review'))"));
      ok(r && r.text === "两层循环", "录入时去空白", r && r.text);
      ok(r.subject === "C语言" && r.atom === "loop_boundary" && r.scene === "code_review", "带齐学科/考点/场景");
      ok(!record_ok_empty(), "空文本不入");
      function record_ok_empty(){ return w.eval("recordUtterance('   ', 'C语言', '', 'x')") !== null; }
      ok(w.eval("utterance.length") === 1, "空文本确实没写进去", w.eval("utterance.length"));
      /* AI 的话不应通过 recordUtterance 混进来（scene=assistant 会在恢复时过滤） */
      w.eval("recordUtterance('这是AI的回复', 'C语言', '', 'assistant')");
      ok(w.eval("utterance.length") === 2, "assistant 场景当下能写（恢复时过滤）");
      const snap = JSON.parse(w.eval("JSON.stringify(snapshot())"));
      ok(Array.isArray(snap.utterance) && snap.utterance.length === 2, "进 snapshot");
    }

    console.log("\n=== 2. 恢复时脏值过滤 ===");
    {
      const d = JSON.parse(w.eval("JSON.stringify(snapshot())"));
      d.utterance = [
        { at: 1, subject: "C语言", atom: "a", scene: "code_review", text: "有效" },
        { at: 2, subject: "C语言", atom: "a", scene: "assistant", text: "AI的话" },
        { at: 3, subject: "C语言", atom: "a", scene: "x", text: "   " },
        { at: 0, subject: "C语言", atom: "a", scene: "x", text: "时间戳脏" },
        null
      ];
      w.eval(`applyState(${JSON.stringify(d)})`);
      const u = JSON.parse(w.eval("JSON.stringify(utterance)"));
      ok(u.length === 1 && u[0].text === "有效", "只留下合法用户话语", u);
    }

    console.log("\n=== 3. userModelOf 五维 ===");
    {
      w.eval("answerLog=[]; coachCause={}; utterance=[]");
      /* 高数：limit 5题（4错1对）+ deriv 1题；C语言：2题 */
      for (let i = 1; i <= 5; i++) w.eval(`appendAnswerLog("B_gs_limit", ${i}, ${i === 5}, "", {h:0,r:false})`);
      w.eval('appendAnswerLog("B_gs_deriv", 1, true, "", {h:2,r:false})');
      w.eval('appendAnswerLog("CODE", 1, true, "code_a", {h:0,r:true})');
      w.eval('appendAnswerLog("CODE", 2, true, "code_b", {h:0,r:false})');
      w.eval('coachCause["B_gs_limit-1"]="execution"; coachCause["B_gs_limit-2"]="execution"; coachCause["B_gs_limit-3"]="execution"');
      w.eval('coachCause["CODE-1"]="concept"');
      w.eval('recordUtterance("两层循环，从2开始", "C语言", "loop_boundary", "code_review")');
      w.eval('recordUtterance("两层循环", "C语言", "loop_boundary", "code_review")');
      w.eval('recordUtterance("直接把完整代码给我", "C语言", "loop_boundary", "code_review")');

      const all = JSON.parse(w.eval("JSON.stringify(userModelOf())"));
      const math = JSON.parse(w.eval('JSON.stringify(userModelOf("高等数学"))'));
      const c = JSON.parse(w.eval('JSON.stringify(userModelOf("C语言"))'));

      ok(all.sample.answers === 8, "全局作答数 8", all.sample.answers);
      ok(math.sample.answers === 6 && c.sample.answers === 2, "学科过滤正确", { m: math.sample.answers, c: c.sample.answers });
      ok(math.weakAtoms.length >= 2, "弱项按考点分开（不是全挤 general）", math.weakAtoms.map(x => x.atom));
      ok(math.weakAtoms[0].indepRate != null && math.weakAtoms[0].indepRate < 50, "最弱的排前面", math.weakAtoms[0]);
      ok(math.topCause && math.topCause.id === "execution", "主导错因=执行失误", math.topCause);
      ok(c.topCause && c.topCause.id === "concept", "C语言错因独立统计", c.topCause);
      ok(c.expression.count === 3, "表达维度数到3条", c.expression.count);
      ok(c.expression.repeated.some(x => x.word === "两层循环" && x.count === 2), "重复词被抓出来", c.expression.repeated);
      ok(c.expression.askedDirectly === 1, "直接求答案被记下", c.expression.askedDirectly);
      /* 12-20 补强：中文二元组高频词 + 提问风格主题（不只整句切词） */
      ok(Array.isArray(c.expression.terms) && c.expression.terms.some(x => (x.word === "循环" || x.word === "两层") && x.count >= 2),
         "中文二元组抓出反复出现的词", c.expression.terms);
      ok(Array.isArray(c.expression.themes) && c.expression.themes.some(x => x.id === "direct" && x.count === 1),
         "提问风格主题：直接要答案", c.expression.themes);
      ok(c.expression.avgLen > 0, "话语平均长度被记录", c.expression.avgLen);
      ok(c.helpStyle.revealed === 1, "看答案次数被记下", c.helpStyle.revealed);
      ok(Array.isArray(math.timePattern), "时段维度有输出");
      ok(math.sample.utterances === 0 && c.sample.utterances === 3, "话语也按学科隔离", { m: math.sample.utterances, c: c.sample.utterances });
    }

    console.log("\n=== 4. 系统出口：历史检索 ===");
    {
      const h = JSON.parse(w.eval('JSON.stringify(coachHistoryOf("limit_concept", "execution", "高等数学", 3))'));
      ok(Array.isArray(h) && h.length > 0, "捞到同考点历史", h);
      ok(h.some(x => /这类错/.test(x)), "带出同错因计数", h);
      /* 独立做对的不该被拿来打扰 */
      w.eval("answerLog=[]; coachCause={}; utterance=[]");
      w.eval('appendAnswerLog("B_gs_limit", 1, true, "", {h:0,r:false})');
      const h2 = JSON.parse(w.eval('JSON.stringify(coachHistoryOf("", "", "高等数学", 3))'));
      ok(h2.length === 0, "只有独立做对时不打扰", h2);
      /* 学科隔离：问C语言不该带出高数 */
      w.eval('appendAnswerLog("B_gs_limit", 2, false, "", {h:0,r:false})');
      w.eval('appendAnswerLog("CODE", 1, false, "", {h:0,r:false})');
      const h3 = JSON.parse(w.eval('JSON.stringify(coachHistoryOf("", "", "C语言", 3))'));
      ok(!h3.some(x => /limit/.test(x)), "C语言检索不带高数历史", h3);
      ok(h3.length <= 5, "历史条数受上限约束", h3.length);
      /* C语言此刻有一条 failed 记录（CODE-1），用空考点捞，确保能拼出段 */
      const prompt = w.eval('coachHistoryPrompt("", "", "C语言")');
      ok(/来自真实记录/.test(prompt), "prompt 段标明是真实记录", prompt.slice(0, 40));
      ok(!/总共/.test(prompt) || /真实记录/.test(prompt), "历史段不会伪装成模型自己的知识");
    }

    console.log("\n=== 5. 用户出口：一句话画像 ===");
    {
      w.eval("answerLog=[]; coachCause={}; utterance=[]");
      const empty = w.eval("profileSentence()");
      ok(empty === null, "数据不足返回 null（不编造）", empty);
      let card = w.eval("profileCardHTML()");
      ok(/样本不足/.test(card), "卡片明说样本不足", card.slice(0, 60));
      ok(!/你的问题/.test(card), "样本不足时不下判断");

      /* 造够 6 条：5 错 1 对，集中在 limit，错因 execution */
      for (let i = 1; i <= 5; i++) w.eval(`appendAnswerLog("B_gs_limit", ${i}, false, "", {h:0,r:false})`);
      w.eval('appendAnswerLog("B_gs_limit", 6, true, "", {h:0,r:false})');
      for (let i = 1; i <= 4; i++) w.eval(`coachCause["B_gs_limit-${i}"]="execution"`);
      const s = w.eval("profileSentence()");
      ok(typeof s === "string" && s.length > 20, "有数据后生成一句话", s);
      ok(/思路对，算错了/.test(s), "点出主导错因", s);
      ok(/下一步/.test(s), "给出下一步", s);
      ok(/不在「懂不懂」/.test(s), "是判断而不是甩指标", s);

      w.eval('recordUtterance("直接给完整代码", "高等数学", "", "code_review")');
      w.eval('recordUtterance("把答案给我", "高等数学", "", "code_review")');
      const s2 = w.eval("profileSentence()");
      ok(/直接要答案/.test(s2), "反复求答案被写进画像", s2);
      ok(s2 !== s, "加了提问风格后画像句不是同一模板原样输出", { s, s2 });

      /* 全稳画像：没有弱项/错因/坏习惯时，不硬套「你的问题不在懂不懂…」 */
      w.eval("answerLog=[]; coachCause={}; utterance=[]; wrongReasons={};");
      for (let i = 1; i <= 6; i++) w.eval(`appendAnswerLog("B_gs_limit", ${i}, true, "", {h:0,r:false})`);
      const sGood = w.eval("profileSentence()");
      ok(typeof sGood === "string" && /目前看挺稳/.test(sGood) && !/你的问题不在/.test(sGood), "全独立做对 → 正向画像（不硬套问题句式）", sGood);
    }

    console.log("\n=== 6. 回放兼容：用户模型不破坏旧逻辑 ===");
    {
      const st = JSON.parse(w.eval("JSON.stringify(replayAnswerLog(answerLog, {}))"));
      ok(st && st.reviewSchedule && st.coachByQid, "回放仍产出原有派生表", Object.keys(st));
      ok(w.eval("typeof userModelOf === 'function'") && w.eval("typeof replayAnswerLog === 'function'"), "新旧函数共存");
    }

  } catch (e) {
    fail++;
    console.log("  ✗ 运行异常: " + e.message);
    console.log(e.stack.split("\n").slice(0, 4).join("\n"));
  }

  console.log("\n" + (fail === 0 ? "✓ 全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败"));
  process.exit(fail === 0 ? 0 : 1);
}, 2200);
