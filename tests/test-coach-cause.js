/* 教练层错因映射回归（大纲 ④）。
 * 用 jsdom 加载真实 index.html（内联题库），在页面上下文里调用真实函数：
 *   COACH_CAUSES 定义 / correctiveRuleText 文案 / setCoachCause 写入取消 /
 *   coachCorrected 写作答日志 / coachCause 进快照持久化 / 与 wrongReasons 隔离。
 * 跑法：node tests/test-coach-cause.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.resolve(__dirname, "..");
let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
["papers_core.js", "papers_extra.js", "knowledge.js", "practice.js",
 "solutions.js", "solution_traps.js"].forEach(f => {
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
    w.scrollTo = () => {};
    w.requestAnimationFrame = cb => { cb(0); return 0; };
    if (!w.matchMedia) w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  }
});
const w = dom.window;

setTimeout(() => {
  try {
    console.log("\n=== 1. 五类错因定义 ===");
    {
      const causes = w.eval("COACH_CAUSES.map(function(c){return c.id})");
      ok(causes.length === 5, "五类齐全", causes);
      ok(causes.join(",") === "knowledge,concept,method,execution,reading",
         "id 与大纲一致", causes);
      const mapped = w.eval("COACH_CAUSES.filter(function(c){return c.map}).map(function(c){return c.id+'='+c.map}).join(',')");
      ok(mapped === "concept=concept,execution=calc,reading=read",
         "与四值域映射正确（knowledge/method 为新增）", mapped);
      const gaps = w.eval("JSON.stringify(CAUSE_GAP)");
      ok(JSON.parse(gaps).method === 1, "方法错误隔天复查（gap=1）", gaps);
    }

    console.log("\n=== 2. 纠正规则文案（五类各不相同、都不空、不给答案） ===");
    {
      const texts = w.eval(`(function(){
        return COACH_CAUSES.map(function(c){ return correctiveRuleText(c.id, "int_indef"); });
      })()`);
      ok(texts.every(t => typeof t === "string" && t.length > 10), "五类都有实质文案", texts.map(t => (t || "").length));
      const uniq = new Set(texts);
      ok(uniq.size === 5, "五类文案互不相同", texts);
      ok(texts.every(t => !/=/.test(t) && !/答案/.test(t)), "文案不含等号/答案字样（不泄露解法）");
      /* knowledge 类应点名前置考点，而不是空话 */
      const kn = texts[0];
      ok(/先会|先回去/.test(kn), "知识缺失类给出回看动作", kn.slice(0, 40));
    }

    console.log("\n=== 3. setCoachCause 写入与取消 ===");
    {
      const code = w.eval("currentPaper");
      const num = w.eval("(PAPERS[currentPaper] && PAPERS[currentPaper].questions[0] && PAPERS[currentPaper].questions[0].num) || 1");
      w.eval(`setCoachCause(${JSON.stringify(code)}, ${num}, "execution")`);
      ok(w.eval(`coachCause[qKey(${JSON.stringify(code)},${num})]`) === "execution", "写入生效");
      /* 再点同一个 = 取消 */
      w.eval(`setCoachCause(${JSON.stringify(code)}, ${num}, "execution")`);
      ok(!w.eval(`coachCause[qKey(${JSON.stringify(code)},${num})]`), "再点同一类 → 取消");
      /* 换类别 → 覆盖 */
      w.eval(`setCoachCause(${JSON.stringify(code)}, ${num}, "concept")`);
      w.eval(`setCoachCause(${JSON.stringify(code)}, ${num}, "reading")`);
      ok(w.eval(`coachCause[qKey(${JSON.stringify(code)},${num})]`) === "reading", "换类覆盖");
    }

    console.log("\n=== 4. 与 wrongReasons 隔离（四值域不被污染） ===");
    {
      const code = w.eval("currentPaper");
      const num = w.eval("(PAPERS[currentPaper] && PAPERS[currentPaper].questions[0] && PAPERS[currentPaper].questions[0].num) || 1");
      w.eval(`setWrongReason(${JSON.stringify(code)}, ${num}, "calc")`);
      const wr = w.eval(`wrongReasons[qKey(${JSON.stringify(code)},${num})]`);
      const cc = w.eval(`coachCause[qKey(${JSON.stringify(code)},${num})]`);
      ok(wr === "calc", "四值域仍是 calc", wr);
      ok(cc === "reading", "五类仍是 reading", cc);
      ok(wr !== cc, "两套值域互不覆盖");
      /* wrongReasons 里不应出现五类专有 id */
      const bad = w.eval(`Object.keys(wrongReasons).filter(function(k){ var v=wrongReasons[k]; return v==="knowledge"||v==="method"||v==="execution"||v==="reading"; }).length`);
      ok(bad === 0, "wrongReasons 里没有五类专有 id（导出格式不受影响）", bad);
    }

    console.log("\n=== 5. coachCorrected 写真实作答事件（带 corrected） ===");
    {
      const code = w.eval("currentPaper");
      const num = w.eval("(PAPERS[currentPaper] && PAPERS[currentPaper].questions[0] && PAPERS[currentPaper].questions[0].num) || 1");
      const before = w.eval("answerLog.length");
      w.eval(`coachCorrected(${num})`);
      const after = w.eval("answerLog.length");
      ok(after === before + 1, "确实追加了一条作答日志", { before, after });
      const last = JSON.parse(w.eval("JSON.stringify(answerLog[answerLog.length-1])"));
      ok(last.ok === true, "记为做对");
      ok(last.coach && last.coach.x === true, "带 corrected 标记", last.coach);
      ok(last.coach && last.coach.c === "reading", "带上了错因 id", last.coach);
      /* 三态判定应是 independent（无提示、未看答案） */
      const mode = w.eval(`deriveMode(answerLog[answerLog.length-1])`);
      ok(mode === "independent", "纠正重做算独立完成（不是 hinted）", mode);
    }

    console.log("\n=== 6. 持久化：coachCause 进快照、能恢复、脏值被过滤 ===");
    {
      const snap = JSON.parse(w.eval("JSON.stringify(snapshot())"));
      ok(snap.coachCause && typeof snap.coachCause === "object", "snapshot 含 coachCause");
      const keys = Object.keys(snap.coachCause);
      ok(keys.length > 0, "快照里确有记录", keys.length);

      /* 恢复：合法值保留、非法值丢弃 */
      const d = JSON.parse(w.eval("JSON.stringify(snapshot())"));
      d.coachCause = { "B_x-1": "method", "B_x-2": "乱写的原因", "B_x-3": "reading" };
      const r = w.eval(`(function(){
        var d = ${JSON.stringify(d)};
        applyState(d);
        return JSON.stringify(coachCause);
      })()`);
      const got = JSON.parse(r);
      ok(got["B_x-1"] === "method" && got["B_x-3"] === "reading", "合法错因被恢复", got);
      ok(!got["B_x-2"], "非法错因被丢弃（防脏存档）", got["B_x-2"]);
    }

    console.log("\n=== 7. 界面完整交互：入口→展开→选类→出纠正规则 ===");
    {
      const code = w.eval("currentPaper");
      const num = w.eval("(PAPERS[currentPaper] && PAPERS[currentPaper].questions[0] && PAPERS[currentPaper].questions[0].num) || 1");
      const k = JSON.stringify(code) + "," + num;

      /* 收起态：只有入口，没有五类 chips */
      w.eval(`delete coachCause[qKey(${k})]; coachCauseOpen[${num}]=false;`);
      const closed = w.eval(`renderReasonRow(${k})`);
      ok(/data-cause-open/.test(closed), "错因行里有「更细一点」入口");
      ok(!/data-cause=/.test(closed), "收起时五类不占位（不臃肿）");
      ok(/为什么错/.test(closed), "原有四值域仍然在（未被替换）");

      /* 展开态：出现五类 chips */
      w.eval(`coachCauseOpen[${num}]=true;`);
      const opened = w.eval(`renderReasonRow(${k})`);
      ok(/data-cause=/.test(opened), "展开后出现五类选项");
      ok((opened.match(/data-cause="/g) || []).length >= 5, "五类都在", (opened.match(/data-cause="/g) || []).length);
      ok(/没学过|混了|哪个方法|算错|看漏/.test(opened), "标签是可读的中文，不是 id");

      /* 选了之后：出现纠正规则 + 重做按钮 */
      w.eval(`setCoachCause(${JSON.stringify(code)}, ${num}, "method")`);
      const picked = w.eval(`renderReasonRow(${k})`);
      ok(/cause-fix/.test(picked), "选完出现纠正规则区");
      ok(/判据/.test(picked), "方法错误给的是「判据」类文案", picked.match(/cause-fix">([^<]{0,40})/));
      ok(/data-cause-done/.test(picked), "有「重做对了」按钮");
      ok(/归因：/.test(picked), "入口上显示已选归因");
    }

  } catch (e) {
    fail++;
    console.log("  ✗ 运行异常: " + e.message);
    console.log(e.stack.split("\n").slice(0, 4).join("\n"));
  }

  console.log("\n" + (fail === 0 ? "✓ 全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败"));
  process.exit(fail === 0 ? 0 : 1);
}, 2000);
