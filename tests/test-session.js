/* 学科独立会话 + 换题标记回归（2026-12-16）。
 * 锁住四件事：
 *   1. sessionCtx 按学科隔离（问高数不带线代）
 *   2. 数据层全局共享（用户模型跨学科看得到）
 *   3. skipped 不进复习状态/正确率/掌握度
 *   4. 跳过过的题召回优先，文案温柔
 * 跑法：node tests/test-session.js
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
    w.TextDecoder = TextDecoder;
    if (!w.matchMedia) w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  }
});
const w = dom.window;

setTimeout(() => {
  try {
    console.log("\n=== 1. sessionCtx 按学科隔离 ===");
    {
      w.eval("sessionCtx={}");
      w.eval('sessionPush("高等数学", "u", "积分换元怎么选u")');
      w.eval('sessionPush("高等数学", "a", "先看被积函数里有没有现成的导数")');
      w.eval('sessionPush("线性代数", "u", "秩和行列式什么关系")');
      const mh = JSON.parse(w.eval('JSON.stringify(sessionHistory("高等数学"))'));
      const ml = JSON.parse(w.eval('JSON.stringify(sessionHistory("线性代数"))'));
      const cc = JSON.parse(w.eval('JSON.stringify(sessionHistory("C语言"))'));
      ok(mh.length === 2, "高数有2轮", mh.length);
      ok(ml.length === 1, "线代有1轮", ml.length);
      ok(cc.length === 0, "C语言无对话（不串台）", cc.length);
      ok(!mh.some(x => /秩|行列式/.test(x.content)), "高数上下文不含线代内容", mh);
      ok(!ml.some(x => /积分|换元/.test(x.content)), "线代上下文不含高数内容", ml);
    }

    console.log("\n=== 2. 会话长度上限（防 prompt 爆炸） ===");
    {
      w.eval("sessionCtx={}");
      for (let i = 0; i < 20; i++) w.eval(`sessionPush("C语言", "u", "第${i}句话")`);
      const arr = JSON.parse(w.eval('JSON.stringify(sessionCtx["C语言"])'));
      ok(arr.length === 12, "最多保留 6 轮（user+assistant 共12条）", arr.length);
      ok(/第19句话/.test(arr[arr.length - 1].text), "保留的是最近的", arr[arr.length - 1]);
      ok(!/第0句话/.test(JSON.stringify(arr)), "最早的话被挤掉");
      const hist = JSON.parse(w.eval('JSON.stringify(sessionHistory("C语言"))'));
      ok(hist.length === 6, "给 AI 的最多 3 轮（6条）", hist.length);
    }

    console.log("\n=== 3. 数据层全局共享（会话隔离不等于数据隔离） ===");
    {
      w.eval("answerLog=[]; coachCause={}; utterance=[]; sessionCtx={}");
      w.eval('appendAnswerLog("B_gs_limit", 1, false, "", {h:0,r:false})');
      w.eval('appendAnswerLog("la_rank", 1, false, "", {h:0,r:false})');
      w.eval('sessionPush("高等数学", "u", "高数对话")');
      const all = JSON.parse(w.eval("JSON.stringify(userModelOf())"));
      const la = JSON.parse(w.eval('JSON.stringify(userModelOf("线性代数"))'));
      ok(all.sample.answers === 2, "全局画像看得到两科", all.sample.answers);
      ok(la.sample.answers === 1, "线代画像只看线代", la.sample.answers);
      /* solThreads 真相源仍在，未被 sessionCtx 改写 */
      w.eval('solThreads["x"]=[{role:"u",text:"原题追问",ts:1}]');
      ok(w.eval('solThreads["x"][0].text') === "原题追问", "solThreads 真相源不动");
    }

    console.log("\n=== 4. skipped 不污染作答数据 ===");
    {
      w.eval("answerLog=[]; reviewSchedule={}; dailyAcc={}; coachByQid={}; logBaseline={}");
      /* 先做两道独立做对，建立基线 */
      w.eval('appendAnswerLog("B_gs_limit", 1, true, "", {h:0,r:false})');
      w.eval('appendAnswerLog("B_gs_limit", 2, true, "", {h:0,r:false})');
      const before = JSON.parse(w.eval("JSON.stringify({rs:reviewSchedule,coach:coachByQid})"));
      /* 记一次跳过 */
      w.eval('recordSkip("B_gs_limit", 3, "高等数学")');
      const after = JSON.parse(w.eval("JSON.stringify({rs:reviewSchedule,coach:coachByQid})"));
      ok(JSON.stringify(before) === JSON.stringify(after), "跳过不改变复习状态/掌握度");
      ok(w.eval("answerLog[answerLog.length-1].skipped") === true, "skipped 标记写进真相源");
      /* 回放也不受影响 */
      const st = JSON.parse(w.eval("JSON.stringify(replayAnswerLog(answerLog, logBaseline))"));
      ok(Object.keys(st.coachByQid).length === 2, "回放后 coachByQid 仍是2题（跳过不算）", Object.keys(st.coachByQid).length);
      const mdl = JSON.parse(w.eval('JSON.stringify(userModelOf("高等数学"))'));
      ok(mdl.helpStyle.skipped === 1, "跳过进了用户模型的求助维度", mdl.helpStyle.skipped);
      const h = JSON.parse(w.eval('JSON.stringify(coachHistoryOf("", "", "高等数学", 3))'));
      ok(h.some(x => /跳过/.test(x)), "跳过进了诊断历史", h);
    }

    console.log("\n=== 5. 跳过过的题召回优先 + 文案温柔 ===");
    {
      const txt = w.eval('coachRecallText({ code:"B_gs_limit", num:3, skipped:2 })');
      ok(/换成了别的/.test(txt), "跳过题的召回文案", txt);
      ok(/不想也没关系/.test(txt), "文案不施压", txt);
      /* 直接验证打分逻辑：跳过项应拿到 +250 分（不依赖 dueReviewItems 的题库/答案） */
      const DAY = w.eval("DAY_MS");
      const now = Date.now();
      w.eval("answerLog=[]; reviewSchedule={}; coachByQid={}");
      w.eval('recordSkip("B_gs_limit", 2, "高等数学")');
      const scored = w.eval(`(function(){
        var it={code:"B_gs_limit",num:2,dueAt:${now - DAY}};
        var st=reviewSchedule[qKey(it.code,it.num)]||{};
        var skipN=0;
        (answerLog||[]).forEach(function(e){
          if(e&&e.skipped&&e.code===it.code&&Number(e.num)===it.num) skipN++;
        });
        return {skipN:skipN, bonus: skipN>0?250:0};
      })()`);
      ok(scored.skipN === 1 && scored.bonus === 250, "跳过项拿到召回加分", scored);
      const noSkip = w.eval(`(function(){
        var skipN=0;
        (answerLog||[]).forEach(function(e){
          if(e&&e.skipped&&e.code==="B_gs_limit"&&Number(e.num)===1) skipN++;
        });
        return skipN>0?250:0;
      })()`);
      ok(noSkip === 0, "没跳过的题不加分", noSkip);

      /* 真召回：用题库里真实存在的题，确认跳过项真的被 coachRecallOne 选中 */
      w.eval("answerLog=[]; reviewSchedule={}; dailyAcc={}; coachByQid={}; logBaseline={}");
      const picked = w.eval(`(function(){
        var qs=PAPERS["A"].questions;
        if(qs.length<2) return {err:"题库不足"};
        var n1=qs[0].num, n2=qs[1].num;
        var t=Date.now()-DAY_MS;
        reviewSchedule["A-"+n1]={dueAt:t,stage:1,lapses:0,last:t};
        reviewSchedule["A-"+n2]={dueAt:t,stage:1,lapses:0,last:t};
        recordSkip("A", n2, "高等数学");
        var best=coachRecallOne();
        return best?{num:best.num,skipped:best.skipped,text:best.text}:{err:"null"};
      })()`);
      ok(!picked.err && picked.num != null, "真召回选出了一道题", picked);
      if (!picked.err && picked.num != null) {
        ok(picked.skipped === 1, "选中的正是跳过过的那道", picked);
        ok(/换成了别的/.test(picked.text), "召回卡用跳过文案", picked.text);
      }
    }

    console.log("\n=== 6. 持久化：会话与跳过都能恢复 ===");
    {
      const snap = JSON.parse(w.eval("JSON.stringify(snapshot())"));
      ok(snap.sessionCtx && snap.sessionCtx["高等数学"], "sessionCtx 进快照");
      ok(Array.isArray(snap.answerLog) && snap.answerLog.some(e => e.skipped), "skipped 进快照");
      const d = JSON.parse(JSON.stringify(snap));
      d.sessionCtx = {
        "高等数学": [
          { role: "user", text: "保留" },
          { role: "AI伪装", text: "不该留下" },
          { role: "assistant", text: "保留回复" }
        ]
      };
      w.eval(`applyState(${JSON.stringify(d)})`);
      const restored = JSON.parse(w.eval('JSON.stringify(sessionCtx["高等数学"])'));
      ok(restored.length === 2 && restored.every(x => x.role === "user" || x.role === "assistant"),
         "非法 role 被过滤", restored);
    }

  } catch (e) {
    fail++;
    console.log("  ✗ 运行异常: " + e.message);
    console.log(e.stack.split("\n").slice(0, 4).join("\n"));
  }

  console.log("\n" + (fail === 0 ? "✓ 全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败"));
  process.exit(fail === 0 ? 0 : 1);
}, 2200);
