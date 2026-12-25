/* P1-2 / P1-3 回归：
 *   P1-2 AI 讲解存疑与校验（confidence 约束 + 解析白名单 + 低置信提示 + 拍照题干就地改 + 持久化）
 *   P1-3 跨题洞察句（同一错因跨考点 / 多个弱项 / 反复跳过；进画像卡）
 * 跑法：node tests/test-polish.js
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
  "lessons_by_atom.js", "vendor/katex.min.js", "viz.js"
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
    console.log("\n=== 1. 置信度约束：prompt 与解析（P1-2） ===");
    {
      const ps = w.eval("AI_P_SOLVE"), pl = w.eval("AI_P_SOLUTION");
      ok(/"confidence":"high"/.test(ps), "AI_P_SOLVE 格式含 confidence");
      ok(/confidence：high 很确定/.test(ps), "AI_P_SOLVE 要求行含置信度说明");
      ok(/"confidence":"high"/.test(pl), "AI_P_SOLUTION 格式含 confidence");
      ok(/confidence：high 很确定/.test(pl), "AI_P_SOLUTION 要求行含置信度说明");
      const pyPath = path.join(ROOT, "..", "_desktop", "app.py");
      if (fs.existsSync(pyPath)) {
        const py = fs.readFileSync(pyPath, "utf8");
        ok(/confidence/.test(py) && /def _conf/.test(py), "后端 app.py 也加了 confidence（_conf + prompt）");
      } else {
        console.log("  - 跳过后端 app.py 检查：当前检出不含 ../_desktop（CI 只拉取作品目录）");
      }

      /* 解析：solve 分支白名单 */
      w.aiDirectRequest = function () {
        return Promise.resolve({ question: "识别出的题", basic: ["a"], detailed: ["b"], kp: "定积分", subject: "高等数学", confidence: "low" });
      };
      const r = await w.aiDirect("solve", { image: "data:image/png;base64,AAAA" });
      ok(r.confidence === "low", "solve 分支保留 low", r.confidence);
      w.aiDirectRequest = function () {
        return Promise.resolve({ question: "q", basic: ["a"], detailed: ["b"], kp: "k", subject: "高等数学", confidence: "瞎写" });
      };
      const r2 = await w.aiDirect("solve", { image: "data:image/png;base64,AAAA" });
      ok(r2.confidence === "medium", "非法 confidence 回落 medium", r2.confidence);
      w.aiDirectRequest = function () {
        return Promise.resolve({ stem: "解答题题干", parts: [{ ask: "求值", answer: "1", steps: [{ t: "步", b: "做" }] }], traps: [], kp: "定积分", subject: "高等数学", diff: 3, confidence: "low" });
      };
      const r3 = await w.aiDirect("solution", { topic: "定积分", subject: "高等数学" });
      ok(r3.confidence === "low", "solution 分支保留 low", r3.confidence);
    }

    console.log("\n=== 2. 拍照：低置信提示 + 题干就地改（P1-2） ===");
    {
      w.eval('photoBank=[]; photoEditId="";');
      w.eval('photoBank.unshift({id:"ph1", question:"原识别题干：求 x^2 的导数", basic:["第一步"], detailed:[], kp:"导数", subject:"高等数学", createdAt:Date.now(), confidence:"low", mastery:"", detailOpen:false, similar:null});');
      w.eval('photoCurId="ph1"; renderPhotoView();');
      const res = w.document.getElementById("phResult");
      ok(/ph-doubt/.test(res.innerHTML), "低置信显示「把握不大」提示");
      ok(/识别错了？点这里改/.test(res.innerHTML), "有「识别错了？点这里改」按钮");
      /* 编辑 */
      res.querySelector("[data-ph-edit]").click();
      const ta = w.document.getElementById("phEditArea");
      ok(!!ta, "点「点这里改」出现编辑框");
      ok(ta.value.indexOf("原识别题干") >= 0, "编辑框预填当前题干", ta && ta.value.slice(0, 20));
      ta.value = "修正后的题干：求 x^3 的导数";
      w.document.querySelector("[data-ph-edit-save]").click();
      ok(w.eval('photoBank.filter(function(x){return x.id==="ph1"})[0].question') === "修正后的题干：求 x^3 的导数",
        "保存后题干更新", w.eval('photoCur().question'));
      ok(!w.document.getElementById("phEditArea"), "保存后编辑框收起");
      ok(w.document.getElementById("phResult").innerHTML.indexOf("修正后的题干") >= 0, "界面显示新题干");
      /* 取消不保存 */
      w.document.querySelector("#phResult [data-ph-edit]").click();
      w.document.getElementById("phEditArea").value = "不应保存";
      w.document.querySelector("[data-ph-edit-cancel]").click();
      ok(w.eval('photoCur().question').indexOf("修正后的题干") === 0, "取消不改进度题");
      ok(!w.document.getElementById("phEditArea"), "取消后编辑框收起");
      /* 高置信不显示存疑 */
      w.eval('photoBank.unshift({id:"ph2", question:"q2", basic:[], detailed:[], kp:"k", subject:"高等数学", createdAt:Date.now(), confidence:"high", mastery:"", detailOpen:false, similar:null}); photoCurId="ph2"; renderPhotoView();');
      ok(!w.document.querySelector("#phResult .ph-doubt"), "confidence=high 不显示存疑提示");
    }

    console.log("\n=== 3. 解答题：低置信提示（P1-2） ===");
    {
      w.eval('solutionBank.unshift({id:"sl_low", question:"q", stem:"解答题题干", parts:[{ask:"求值",answer:"1",steps:[{t:"步",b:"做"}]}], traps:[], subject:"高等数学", atom:"定积分", mastery:null, confidence:"low"}); solOpen["sl_low"]=true; renderSolutionView();');
      const card = w.document.querySelector('.sol-card[data-id="sl_low"]');
      ok(card && !!card.querySelector(".scc-doubt"), "低置信解答题显示存疑提示");
      w.eval('solutionBank.unshift({id:"sl_ok", question:"q", stem:"解答题题干2", parts:[{ask:"求值",answer:"1",steps:[{t:"步",b:"做"}]}], traps:[], subject:"高等数学", atom:"定积分", mastery:null, confidence:"high"}); solOpen["sl_ok"]=true; renderSolutionView();');
      const card2 = w.document.querySelector('.sol-card[data-id="sl_ok"]');
      ok(card2 && !card2.querySelector(".scc-doubt"), "高置信不显示存疑");
    }

    console.log("\n=== 4. 跨题洞察句（P1-3） ===");
    {
      w.eval('coachCause={}; teachingProgress={}; answerLog=[]; utterance=[];');
      w.eval('coachCause["B_gs_limit-1"]="execution"; coachCause["B_gs_deriv-1"]="execution";');
      const ins1 = w.insightSentence("高等数学");
      ok(!!ins1 && /同一个坑/.test(ins1), "同一错因跨 ≥2 个考点 → 「同一个坑」", ins1);
      ok(/思路对，算错了/.test(ins1), "句子里带错因标签", ins1);
      ok(/积分|导数|极限|域|函数/.test(ins1), "句子里点名考点", ins1);

      /* 不同错因不硬凑：每个只在一个考点 → 不应说同一个坑 */
      w.eval('coachCause={}; coachCause["B_gs_limit-1"]="execution"; coachCause["B_gs_deriv-1"]="concept";');
      const insNo = w.insightSentence("高等数学");
      ok(!insNo || !/同一个坑/.test(insNo), "错因不集中不硬说「同一个坑」", insNo);

      /* 弱项分支：两个考点独立率 <60 */
      w.eval('coachCause={}; answerLog=[];');
      w.eval('appendAnswerLog("B_gs_limit",1,false,"",{h:0,r:false}); appendAnswerLog("B_gs_deriv",1,false,"",{h:0,r:false});');
      const ins2 = w.insightSentence("高等数学");
      ok(!!ins2 && /同类题连着栽/.test(ins2), "两个弱项 → 「同类题连着栽」", ins2);

      /* 跳过分支 */
      w.eval('coachCause={}; answerLog=[]; recordSkip("B_gs_limit",2,"高等数学"); recordSkip("B_gs_limit",2,"高等数学");');
      const ins3 = w.insightSentence("高等数学");
      ok(!!ins3 && /跳过/.test(ins3), "反复跳过 → 指出跳过的地方", ins3);

      /* 空数据不编 */
      w.eval('coachCause={}; answerLog=[]; teachingProgress={}; utterance=[];');
      ok(w.insightSentence("高等数学") === null, "没数据返回 null（不编）");

      /* 画像卡：数据够时出现洞察句 */
      w.eval('coachCause={}; answerLog=[]; teachingProgress={};');
      for (let i = 1; i <= 3; i++) {
        w.eval('appendAnswerLog("B_gs_limit",' + i + ',false,"",{h:0,r:false})');
        w.eval('appendAnswerLog("B_gs_deriv",' + i + ',false,"",{h:0,r:false})');
      }
      w.eval('coachCause["B_gs_limit-1"]="execution"; coachCause["B_gs_deriv-1"]="execution";');
      const cardHtml = w.profileCardHTML();
      ok(/pm-portrait/.test(cardHtml), "画像卡渲染");
      ok(/pm-insight/.test(cardHtml), "画像卡内出现洞察句区");
      ok(/同一个坑/.test(cardHtml), "洞察句内容进了画像卡");
    }

    console.log("\n=== 4b. 画像简化：一屏三块（画像/六维/总览）+ 其余明细折叠 ===");
    {
      const src = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
      const a = src.indexOf("function renderProfileView"), b = src.indexOf("function roundRect", a);
      const fn = src.slice(a, b);
      ok(/<details class="wk-more"/.test(fn), "画像 HTML 有「更多数据」折叠区");
      const iR = fn.indexOf("学习画像"), iO = fn.indexOf("<b>总览</b>"), iM = fn.indexOf('<details class="wk-more"');
      ok(iR >= 0 && iO > iR && iM > iO, "顺序：学习画像 → 总览 → 折叠（一屏三块：画像 / 六维 / 总览）");
      ["各科进度", "题型掌握", "错因分布", "最该补的考点", "近 14 天节奏"].forEach(function(k){
        const re = new RegExp("more \\+= '<div class=\"wk-card\"><div class=\"wk-head\"><b>" + k + "</b>");
        ok(re.test(fn), "「" + k + "」累加进 more（折叠区）");
      });
      ok(/<details class="wk-more">[\s\S]*\+ more \+[\s\S]*<\/details>/.test(fn), "折叠区输出时把 more 拼进 details");
      const css = fs.readFileSync(path.join(ROOT, "app.css"), "utf8");
      ok(/\.wk-more\[open\]/.test(css) && /\.wk-more>summary\{/.test(css), "折叠样式（含展开箭头）在 app.css");
    }

    console.log("\n=== 5. 持久化：confidence（P1-2） ===");
    {
      const snap = JSON.parse(w.eval("JSON.stringify(snapshot())"));
      const ph = (snap.photoBank || []).filter(x => x.id === "ph1")[0];
      ok(ph && ph.confidence === "low", "snapshot 保存 photoBank.confidence", ph && ph.confidence);
      const sl = (snap.solutionBank || []).filter(x => x.id === "sl_low")[0];
      ok(sl && sl.confidence === "low", "snapshot 保存 solutionBank.confidence", sl && sl.confidence);
      w.applyState(snap);
      const ph2 = w.eval('photoBank.filter(function(x){return x.id==="ph1"})[0].confidence');
      ok(ph2 === "low", "applyState 恢复 photoBank.confidence", ph2);
      const sl2 = w.eval('solutionBank.filter(function(x){return x.id==="sl_low"})[0].confidence');
      ok(sl2 === "low", "applyState 恢复 solutionBank.confidence", sl2);
    }

    console.log("\n" + (fail === 0 ? "✓ 全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败（通过 " + pass + "）"));
    process.exit(fail === 0 ? 0 : 1);
  } catch (e) {
    console.log("异常: " + e.message + "\n" + (e.stack || "").split("\n").slice(0, 5).join("\n"));
    process.exit(1);
  }
}, 2200);
