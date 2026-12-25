/* 陪伴壳回归（大纲 ⑥）。
 * jsdom 加载真实 index.html，验证：
 *   教练问候（按时间段 + 上次停在哪）、报告三指标真实计算与渲染、
 *   首屏按钮数不增、语气合规（无审判词）。
 * 跑法：node tests/test-coach-shell.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.resolve(__dirname, "..");
let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
["papers_core.js", "papers_extra.js", "knowledge.js", "practice.js", "solutions.js"]
  .forEach(f => {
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
    console.log("\n=== 1. 教练问候：时间段 + 上次停在哪 ===");
    {
      /* 空日志：只有问候，不说"上次" */
      w.eval("answerLog=[]");
      const g0 = JSON.parse(w.eval("JSON.stringify(coachGreeting())"));
      ok(/夜深了|早上好|下午好|晚上好/.test(g0.hello), "按时间段给问候", g0.hello);
      ok(g0.where === "", "没做过题时不说「上次」");
      ok(!/你好/.test(g0.hello), "不是干巴巴的「你好」");

      /* 有日志：能说出上次停在哪个考点 */
      const code = w.eval("currentPaper");
      const num = w.eval("(PAPERS[currentPaper]&&PAPERS[currentPaper].questions[0]||{}).num||1");
      w.eval(`appendAnswerLog(${JSON.stringify(code)}, ${num}, true, (PAPERS[${JSON.stringify(code)}].questions.filter(function(x){return x.num===${num}})[0]||{}).id||"", {h:0,r:false})`);
      const g1 = JSON.parse(w.eval("JSON.stringify(coachGreeting())"));
      ok(g1.code === code && g1.num === num, "定位到最后一道作答", { code: g1.code, num: g1.num });
      ok(g1.where.length > 0, "说出了考点名（不是 general）", g1.where);

      /* 首页真的渲染这句问候 */
      w.eval("applyProfile()");
      w.eval("renderHome()");
      const hello = w.document.getElementById("homeHello").textContent;
      const sub = w.document.getElementById("homeSub").textContent;
      ok(/夜深了|早上好|下午好|晚上好/.test(hello), "首页问候已渲染", hello);
      ok(/上次在「.+」停下了/.test(sub), "副标题带「上次你在这里停下了」", sub);
      ok(/\d+\s*道题/.test(sub), "副标题仍然保留题数（数字口径铁律）", sub);
    }

    console.log("\n=== 2. 报告三指标：真实计算 ===");
    {
      const s = JSON.parse(w.eval("JSON.stringify(coachReportStats())"));
      ok(typeof s.indepRate === "number", "独立率算出来了", s.indepRate);
      ok(s.indepRate >= 0 && s.indepRate <= 100, "独立率在 0-100");
      ok(s.repeatRate === null || (s.repeatRate >= 0 && s.repeatRate <= 100), "重复错率合法（无错题时为 null）", s.repeatRate);
      ok("keepRate" in s, "保持率字段存在");

      /* 构造一个已知场景验证口径：2 独立 + 1 提示后 + 1 看答案 = 独立率 50% */
      w.eval("answerLog=[]");
      w.eval('appendAnswerLog("B_x",1,true,"t1",{h:0,r:false})');
      w.eval('appendAnswerLog("B_x",2,true,"t2",{h:0,r:false})');
      w.eval('appendAnswerLog("B_x",3,true,"t3",{h:2,r:false})');
      w.eval('appendAnswerLog("B_x",4,true,"t4",{h:0,r:true})');
      const s2 = JSON.parse(w.eval("JSON.stringify(coachReportStats())"));
      ok(s2.indepRate === 50, "2独立/4次 → 独立率 50%", s2.indepRate);
      ok(s2.judged === 4, "判定数 = 4");

      /* 重复错率：同一题错两次 */
      w.eval("answerLog=[]");
      w.eval('appendAnswerLog("B_x",1,false,"d1",{h:0,r:false})');
      w.eval('appendAnswerLog("B_x",1,false,"d1",{h:0,r:false})');
      w.eval('appendAnswerLog("B_x",2,false,"d2",{h:0,r:false})');
      const s3 = JSON.parse(w.eval("JSON.stringify(coachReportStats())"));
      ok(s3.repeatRate === 50, "2 道错题里 1 道错两次 → 重复错率 50%", s3.repeatRate);
    }

    console.log("\n=== 3. 首页统计卡真的换成三指标 ===");
    {
      w.eval("answerLog=[]");
      w.eval('appendAnswerLog("B_x",1,true,"t1",{h:0,r:false})');
      /* renderHome 是真正写 hsDone/hsAcc 的那个函数 */
      w.eval("renderHome()");
      const labels = Array.from(w.document.querySelectorAll(".home-stats .hs-label")).map(x => x.textContent);
      ok(labels.indexOf("独立率") >= 0, "有「独立率」", labels);
      ok(labels.indexOf("保持率") >= 0, "有「保持率」", labels);
      ok(labels.indexOf("重复错率") >= 0, "有「重复错率」", labels);
      ok(labels.indexOf("正确率") < 0, "不再只显示「正确率」", labels);
      ok(labels.indexOf("已做题") >= 0, "保留了「已做题」（进度感）", labels);

      /* 关键：数值真的写进 DOM，不是只有标签 */
      w.eval("answerLog=[]");
      w.eval('appendAnswerLog("B_x",1,true,"t1",{h:0,r:false})');
      w.eval('appendAnswerLog("B_x",2,true,"t2",{h:0,r:false})');
      w.eval('appendAnswerLog("B_x",3,true,"t3",{h:2,r:false})');
      w.eval('appendAnswerLog("B_x",4,true,"t4",{h:0,r:true})');
      w.eval("renderHome()");
      const doneTxt = w.document.getElementById("hsDone").textContent;
      const accTxt = w.document.getElementById("hsAcc").textContent;
      const pendTxt = w.document.getElementById("hsPending").textContent;
      ok(doneTxt === "50%", "独立率数值真的写进 DOM（2/4=50%）", doneTxt);
      ok(/^(—|\d+%)$/.test(accTxt), "保持率是百分比或占位符", accTxt);
      ok(/^(—|\d+%)$/.test(pendTxt), "重复错率是百分比或占位符", pendTxt);
      /* 「已做题」统计的是真实提交（allAnswers），不是日志条数——口径要分开 */
      ok(/^\d+$/.test(w.document.getElementById("hsPapers").textContent),
         "已做题是数字", w.document.getElementById("hsPapers").textContent);
      ok(w.document.getElementById("hsPapers").textContent === "0",
         "只写日志、没提交答案时「已做题」不虚增（日志≠提交）",
         w.document.getElementById("hsPapers").textContent);
    }

    console.log("\n=== 4. 首屏按钮数不增（大纲 3.4） ===");
    {
      const btns = w.document.querySelectorAll(".home-wrap button").length;
      ok(btns <= 40, "首页按钮总数在合理范围，未大量新增", btns);
      const ids = ["reviewStrip", "homeSmart", "homePractice", "homeWrong", "homeUpload", "homePhoto"];
      const missing = ids.filter(id => !w.document.getElementById(id));
      ok(missing.length === 0, "原有主入口全在（没被替换掉）", missing);
    }

    console.log("\n=== 5. 语气合规：无审判词 ===");
    {
      const src = w.eval("document.getElementById('homeHello').textContent + ' ' + document.getElementById('homeSub').textContent");
      ok(!/你错了|还没掌握|该复习了/.test(src), "首页文案无审判词", src);
      /* 问候语随本地小时变化：0–5 点是「夜深了」，其余是「早上好 / 下午好 / 晚上好」。
         CI 在 UTC 跑，可能正好落在深夜时段，这里要把四种问候都算通过。 */
      ok(/停下了|接着看看|好|夜深了/.test(src), "是陪伴式措辞（四种时段问候都算通过）", src);
    }

    console.log("\n=== 6. 实时增量 == 启动重放（防分叉） ===");
    {
      w.eval("answerLog=[]; coachByQid={}; _coachEventsCache=null");
      const cases = [
        ['"A"', '1', 'true', '{h:0,r:false}'],
        ['"A"', '2', 'true', '{h:2,r:false}'],
        ['"A"', '3', 'true', '{h:0,r:true}'],
        ['"A"', '1', 'false', '{h:0,r:false}'],
        ['"B"', '1', 'true', '{}']
      ];
      cases.forEach(c => w.eval("appendAnswerLog(" + c[0] + "," + c[1] + "," + c[2] + ',"",' + c[3] + ")"));
      const live = w.eval("JSON.stringify(coachByQid)");
      const replayed = w.eval("JSON.stringify(replayAnswerLog(answerLog, {}).coachByQid)");
      ok(live === replayed, "增量更新与全量重放逐字段一致", { live: live.slice(0, 80), replayed: replayed.slice(0, 80) });
      ok(w.eval("Object.keys(coachByQid).length") > 0, "刚做完题派生视图立刻有数据（不用等重启）");
    }

    console.log("\n=== 7. 空数据不崩 ===");
    {
      w.eval("answerLog=[]");
      const s = JSON.parse(w.eval("JSON.stringify(coachReportStats())"));
      ok(s.indepRate === null, "无日志 → 独立率 null（显示 —，不显示 0%）", s.indepRate);
      const g = JSON.parse(w.eval("JSON.stringify(coachGreeting())"));
      ok(typeof g.hello === "string" && g.hello.length > 0, "无日志问候仍然正常");
    }

  } catch (e) {
    fail++;
    console.log("  ✗ 运行异常: " + e.message);
    console.log(e.stack.split("\n").slice(0, 4).join("\n"));
  }

  console.log("\n" + (fail === 0 ? "✓ 全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败"));
  process.exit(fail === 0 ? 0 : 1);
}, 2000);
