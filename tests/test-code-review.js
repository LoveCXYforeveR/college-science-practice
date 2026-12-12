/* C 语言代码点评回归（最小验证：循环与边界）。
 * jsdom 加载真实 index.html，mock 掉 aiPost，验证：
 *   prompt 硬约束、三层输入校验、结果渲染（含行号/反问/low 置信）、
 *   缓存命中不重复请求、不污染 answerLog 与复习表。
 * 跑法：node tests/test-code-review.js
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

setTimeout(async () => {
  try {
    console.log("\n=== 1. Prompt 硬约束（防止模型变成代写机） ===");
    {
      const p = w.eval("AI_P_CODE");
      ok(/绝不替他写代码|不要替你写/.test(p), "明确禁止代写");
      ok(/严禁输出完整函数|严禁输出完整/.test(p), "禁止输出完整代码");
      ok(/最早出错的一处/.test(p), "只找最早一处（不列一堆）");
      ok(/必须是「一个问题」|反问/.test(p), "要求用提问代替给答案");
      ok(/confidence/.test(p) && /low/.test(p), "允许承认不确定（防硬编）");
      ok(/"understood"/.test(p) && /逐字抄/.test(p), "强制复述理解 + 逐字抄原文");
      ok(/boundary/.test(p) && /logic/.test(p), "错因分类已定义");
      ok(/只输出 JSON/.test(p), "强制 JSON 输出");
    }

    console.log("\n=== 2. 18 个考点：完整性、唯一性、讲解质量 ===");
    {
      const a = JSON.parse(w.eval("JSON.stringify(CODE_ATOMS)"));
      ok(Array.isArray(a) && a.length === 18, "18 个考点", a.length);
      const ids = a.map(x => x.id);
      ok(new Set(ids).size === ids.length, "id 不重复");
      const bad = a.filter(x => !x.id || !x.name || !x.lesson || !x.task);
      ok(bad.length === 0, "每个考点字段齐全", bad.map(x => x.id));
      const shortLesson = a.filter(x => x.lesson.length < 80);
      ok(shortLesson.length === 0, "讲解都够长（>=80 字）", shortLesson.map(x => x.id));
      const noTraps = a.filter(x => !Array.isArray(x.traps) || x.traps.length < 2);
      ok(noTraps.length === 0, "每个考点至少 2 条常见错误", noTraps.map(x => x.id));

      w.eval('showView("code")');
      const el = w.document.getElementById("codeView");
      ok(el && el.classList.contains("active"), "code 视图被激活");
      ok(w.eval("currentView") === "code", "currentView = code");
      ok(w.document.getElementById("codeAtoms").querySelectorAll(".ca-chip").length === 18,
         "18 个考点选项都渲染出来了");
      const taskTxt = w.document.getElementById("codeTask").textContent;
      ok(/循环嵌套与边界/.test(taskTxt), "默认考点渲染正确", taskTxt.slice(0, 24));
      const lessonTxt = w.document.getElementById("codeLesson").textContent;
      ok(lessonTxt.length > 80, "讲解内容已渲染", lessonTxt.length);
      ok(/常见错误/.test(lessonTxt), "常见错误区块在");
      /* 关键：默认必须收起——讲解里常直接写了正确做法（如"用 fgets"），
         先摆出来会让后面的反问变成"你刚说了啊" */
      ok(w.document.getElementById("codeLesson").hidden === true, "讲解默认收起（不剧透）");
      const tg = w.document.getElementById("codeLessonToggle");
      ok(tg && /看讲解/.test(tg.textContent), "有「看讲解」入口", tg && tg.textContent);
      tg.click();
      ok(w.document.getElementById("codeLesson").hidden === false, "点一下能展开");
      ok(/收起讲解/.test(tg.textContent), "展开后按钮文案变「收起讲解」", tg.textContent);
      tg.click();
      ok(w.document.getElementById("codeLesson").hidden === true, "再点一下收回");
    }

    console.log("\n=== 3. 切换考点：讲解/题目跟着换，输入被清空 ===");
    {
      w.document.getElementById("codeIdea").value = "这是上一个考点的思路";
      w.document.getElementById("codeSrc").value = "// 旧代码";
      w.eval('switchCodeAtom("pointer_basic")');
      const after = {
        id: w.eval("codeAtomId"),
        idea: w.document.getElementById("codeIdea").value,
        src: w.document.getElementById("codeSrc").value,
        task: w.document.getElementById("codeTask").textContent,
        lesson: w.document.getElementById("codeLesson").textContent,
        onChip: w.document.querySelector(".ca-chip.on").textContent
      };
      ok(after.id === "pointer_basic", "当前考点已切换", after.id);
      ok(after.idea === "" && after.src === "", "输入被清空（防张冠李戴）", { idea: after.idea, src: after.src });
      ok(/指针与地址/.test(after.task), "题目跟着换", after.task.slice(0, 20));
      ok(/& 取地址|野指针/.test(after.lesson), "讲解跟着换", after.lesson.slice(0, 30));
      ok(/指针与地址/.test(after.onChip), "选中的 chip 高亮正确", after.onChip);
      /* 切回去 */
      w.eval('switchCodeAtom("loop_boundary")');
      ok(w.eval("codeAtomId") === "loop_boundary", "能切回原考点");
    }

    console.log("\n=== 3. 空输入不发请求 ===");
    {
      let called = 0;
      w.eval("window.__postCount = 0");
      w.aiPost = function(){ w.__postCount++; return Promise.resolve({ ok: true, data: {} }); };
      w.aiAvailable = function(){ return true; };
      w.askConfirm = function(){ return true; };
      w.toast = function(){};
      w.document.getElementById("codeIdea").value = "";
      w.document.getElementById("codeSrc").value = "";
      w.eval("coachCodeReview(false)");
      ok(w.__postCount === 0, "思路和代码都空 → 不发请求", w.__postCount);
      ok(w.eval("codeBusy") === false, "也不会卡在加载态");
    }

    console.log("\n=== 4. 只填思路也能点评（最低门槛） ===");
    {
      w.document.getElementById("codeIdea").value = "两层循环，外层从2到n";
      w.document.getElementById("codeSrc").value = "";
      w.__lastBody = null;
      w.aiPost = function(url, body){
        w.__lastBody = body; w.__postUrl = url;
        return Promise.resolve({ ok: true, data: {
          understood: "读入 n，输出 n 以内素数",
          issue: { line: 0, code: "", kind: "logic", what: "内层还没想清楚怎么判整除",
                   why: "只说了外层循环", ask: "内层循环要从几开始、到几结束？" },
          next: "先把内层写出来", confidence: "medium" } });
      };
      w.eval("coachCodeReview(false)");
      await new Promise(r => setTimeout(r, 60));
      ok(w.__postUrl === "/api/ai/code-review", "调到正确端点", w.__postUrl);
      ok(w.__lastBody && w.__lastBody.idea.indexOf("两层循环") >= 0, "思路被带上");
      ok(w.__lastBody && !w.__lastBody.code, "没代码时不传 code");
      const box = w.document.getElementById("codeResult").textContent;
      ok(/读入 n，输出 n 以内素数/.test(box), "复述理解渲染出来了");
      ok(/内层循环要从几开始/.test(box), "反问渲染出来了");
      ok(w.eval("codeBusy") === false, "加载态已复位");
    }

    console.log("\n=== 5. 结果渲染：行号、低置信提示、无行号 ===");
    {
      w.eval(`codeLast = { understood:"读入n输出素数", issue:{ line:8, code:"for(i=2;i<n;i++)", kind:"boundary",
        what:"循环上界写成 i<n", why:"n 本身是素数时进不到循环", ask:"n=7 时你的循环会让 7 进来吗？" },
        next:"只改这一处", confidence:"high" }; renderCodeResult();`);
      const t = w.document.getElementById("codeResult").textContent;
      ok(/第 8 行/.test(t), "显示行号");
      ok(/for\(i=2;i<n;i\+\+\)/.test(t), "显示原始代码行");
      ok(/n=7 时/.test(t), "反问问句在");
      ok(!/它自己也不太确定/.test(t), "high 置信不显示不确定提示");

      w.eval(`codeLast = { understood:"x", issue:{ line:0, code:"", kind:"", what:"我没看出明显错误", why:"可能用例有问题", ask:"" }, next:"", confidence:"low" }; renderCodeResult();`);
      const t2 = w.document.getElementById("codeResult").textContent;
      ok(/它自己也不太确定/.test(t2), "low 置信显示「不太确定」提示");
      ok(!/第 0 行/.test(t2), "line=0 不显示行号（不假装有）");
    }

    console.log("\n=== 6. 缓存：同一份代码不重复花钱 ===");
    {
      w.eval("codeCache = {}; codeReviewed = {}; codeLast = null");
      w.document.getElementById("codeIdea").value = "同一段思路";
      w.document.getElementById("codeSrc").value = "int main(){}";
      let n = 0;
      w.aiPost = function(){
        n++;
        return Promise.resolve({ ok: true, data: {
          understood: "缓存测试", issue: { line: 1, code: "int main(){}", kind: "syntax",
          what: "w", why: "y", ask: "a" }, next: "", confidence: "high" } });
      };
      w.eval("coachCodeReview(false)");
      await new Promise(r => setTimeout(r, 50));
      w.eval("coachCodeReview(false)");
      await new Promise(r => setTimeout(r, 50));
      ok(n === 1, "同样的输入只请求一次", n);
      ok(w.eval("codeReviewed[codeAtomId]") === 1, "借外力次数只记一次");
    }

    console.log("\n=== 7. 不污染既有数据 ===");
    {
      const before = w.eval("answerLog.length");
      const rsBefore = w.eval("Object.keys(reviewSchedule).length");
      w.document.getElementById("codeIdea").value = "污染测试";
      w.document.getElementById("codeSrc").value = "x";
      w.aiPost = function(){ return Promise.resolve({ ok: true, data: {
        understood: "t", issue: { line: 0, code: "", kind: "", what: "w", why: "y", ask: "a" }, next: "", confidence: "high" } }); };
      w.eval("coachCodeReview(false)");
      await new Promise(r => setTimeout(r, 50));
      ok(w.eval("answerLog.length") === before, "没有往 answerLog 写记录", { before, after: w.eval("answerLog.length") });
      ok(w.eval("Object.keys(reviewSchedule).length") === rsBefore, "没有污染复习表（不留 CODE-1 脏记录）");
    }

    console.log("\n=== 8. 失败降级 ===");
    {
      w.eval("codeCache = {}");
      w.document.getElementById("codeIdea").value = "失败测试";
      w.document.getElementById("codeSrc").value = "";
      w.aiPost = function(){ return Promise.resolve({ ok: false, error: "API Key 无效或已过期，请重新填写" }); };
      w.eval("coachCodeReview(false)");
      await new Promise(r => setTimeout(r, 50));
      const t = w.document.getElementById("codeResult").textContent;
      ok(/Key 无效/.test(t), "后端错误原样展示给用户", t.slice(0, 40));
      ok(w.eval("codeBusy") === false, "失败后不卡在加载态");

      w.aiPost = function(){ return Promise.reject(new Error("网络断了")); };
      w.eval("codeLast=null; coachCodeReview(false)");
      await new Promise(r => setTimeout(r, 50));
      ok(/网络错误/.test(w.document.getElementById("codeResult").textContent), "网络异常有提示");
    }

  } catch (e) {
    fail++;
    console.log("  ✗ 运行异常: " + e.message);
    console.log(e.stack.split("\n").slice(0, 4).join("\n"));
  }

  console.log("\n" + (fail === 0 ? "✓ 全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败"));
  process.exit(fail === 0 ? 0 : 1);
}, 2000);
