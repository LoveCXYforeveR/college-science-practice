/* 说话方式三档回归（每学科独立）。
 * 验证：三档定义、按学科取值、非法值拒绝、prompt 文案差异与底线、
 *       学科之间互不影响、持久化与脏值过滤、设置面板渲染与点击。
 * 跑法：node tests/test-tone.js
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
    console.log("\n=== 1. 三档定义 ===");
    {
      const t = JSON.parse(w.eval("JSON.stringify(TONES)"));
      ok(t.length === 3, "正好三档", t.length);
      ok(t.map(x => x.id).join(",") === "plain,guided,direct", "id 顺序正确", t.map(x => x.id));
      ok(t.every(x => x.label && x.desc), "每档都有名字和说明");
    }

    console.log("\n=== 2. 按学科取值：默认 guided，互不影响 ===");
    {
      w.eval("toneBySubject = {}");
      ok(w.eval('toneOf("高等数学")') === "guided", "没设过 → 默认 guided");
      ok(w.eval('toneOf("随便一个学科")') === "guided", "未知学科也回落 guided");
      w.eval('setTone("C语言", "direct")');
      ok(w.eval('toneOf("C语言")') === "direct", "C 语言设成 direct");
      ok(w.eval('toneOf("高等数学")') === "guided", "改 C 语言不影响高数（学科独立）");
      w.eval('setTone("高等数学", "plain")');
      ok(w.eval('toneOf("高等数学")') === "plain", "高数设成 plain");
      ok(w.eval('toneOf("C语言")') === "direct", "两科各自保持");
    }

    console.log("\n=== 3. 非法值不被接受 ===");
    {
      w.eval('setTone("线性代数", "温柔一点")');
      ok(w.eval('toneOf("线性代数")') === "guided", "乱写的档位被拒，仍是默认", w.eval('toneOf("线性代数")'));
      w.eval('setTone("", "plain")');
      ok(Object.keys(JSON.parse(w.eval("JSON.stringify(toneBySubject)"))).indexOf("") < 0,
         "空学科名不写入");
    }

    console.log("\n=== 4. prompt 文案：三档真的不一样，且有底线 ===");
    {
      w.eval("toneBySubject = {}");
      w.eval('setTone("高等数学", "plain")');
      const plain = w.eval('tonePrompt("高等数学")');
      w.eval('setTone("高等数学", "direct")');
      const direct = w.eval('tonePrompt("高等数学")');
      w.eval('setTone("高等数学", "guided")');
      const guided = w.eval('tonePrompt("高等数学")');

      ok(plain !== guided && guided !== direct && plain !== direct, "三档文案互不相同");
      /* 教训：写成「请保守一点」模型不响应，必须下发可检查的硬约束 */
      ok(/禁止出现|硬约束/.test(plain), "plain 用禁令式表达", plain.slice(0, 30));
      ok(/你可能/.test(plain) && /建议/.test(plain), "plain 明确列出禁用词", plain.slice(0, 50));
      ok(/next\s*返回空字符串/.test(plain), "plain 要求 next 留空（不给建议）");
      ok(/可能的原因|建议/.test(guided), "guided 含原因与建议", guided.slice(0, 30));
      ok(/不许人身攻击|不许评价他的品行/.test(direct), "direct 有底线", direct.slice(0, 40));
      ok(/第几次在同一个地方出错/.test(direct), "direct 要求点名重复次数（基于历史）");
      ok(/不许编/.test(direct), "direct 禁止编造没给过的历史");
    }

    console.log("\n=== 5. 持久化：进快照、能恢复、脏值被过滤 ===");
    {
      w.eval("toneBySubject = {}");
      w.eval('setTone("C语言", "direct")');
      const snap = JSON.parse(w.eval("JSON.stringify(snapshot())"));
      ok(snap.toneBySubject && snap.toneBySubject["C语言"] === "direct", "snapshot 里存了学科语气");

      const d = JSON.parse(w.eval("JSON.stringify(snapshot())"));
      d.toneBySubject = { "高等数学": "plain", "线性代数": "暴躁", "C语言": "direct" };
      const restored = JSON.parse(w.eval(`(function(){
        applyState(${JSON.stringify(d)});
        return JSON.stringify(toneBySubject);
      })()`));
      ok(restored["高等数学"] === "plain" && restored["C语言"] === "direct", "合法值恢复成功", restored);
      ok(!restored["线性代数"], "非法档位被丢弃（防脏存档）", restored["线性代数"]);
    }

    console.log("\n=== 6. 设置面板：按学科一行、三选一、当前高亮 ===");
    {
      w.eval("toneBySubject = {}");
      w.eval('setTone("C语言", "direct")');
      w.eval("renderToneSettings()");
      const box = w.document.getElementById("pmToneList");
      const rows = box.querySelectorAll(".tn-row");
      ok(rows.length >= 2, "至少列出多学科", rows.length);
      const allOpts = box.querySelectorAll(".tn-opt");
      ok(allOpts.length === rows.length * 3, "每行三个选项", { opts: allOpts.length, rows: rows.length });
      /* C 语言那行应该高亮 direct */
      let cRow = null;
      Array.from(rows).forEach(r => {
        if (/C语言/.test(r.querySelector(".tn-sub").textContent)) cRow = r;
      });
      ok(!!cRow, "有 C 语言这一行");
      if (cRow) {
        const on = cRow.querySelector(".tn-opt.on");
        ok(on && on.textContent === "直说", "C 语言高亮「直说」", on && on.textContent);
        ok(/直接指出模式和问题/.test(cRow.querySelector(".tn-desc").textContent), "该行显示对应说明");
      }
      /* 点另一个选项 */
      if (cRow) {
        const plainBtn = Array.from(cRow.querySelectorAll(".tn-opt")).find(b => b.textContent === "只报事实");
        plainBtn.click();
        ok(w.eval('toneOf("C语言")') === "plain", "点击后立即生效", w.eval('toneOf("C语言")'));
        const on2 = w.document.querySelector('#pmToneList .tn-opt.on[data-tsub="C语言"]');
        ok(on2 && on2.textContent === "只报事实", "高亮跟着切", on2 && on2.textContent);
      }
    }

    console.log("\n=== 7. 语气真的进了代码点评请求 ===");
    {
      w.eval("toneBySubject = {}");
      w.eval('setTone("C语言", "direct")');
      w.aiAvailable = () => true;
      w.askConfirm = () => true;
      w.toast = () => {};
      let body = null;
      w.aiPost = (url, b) => { body = b; return Promise.resolve({ ok: true, data: {
        understood: "x", issue: { line: 0, code: "", kind: "", what: "w", why: "y", ask: "a" },
        next: "", confidence: "high" } }); };
      w.eval('showView("code")');
      w.document.getElementById("codeIdea").value = "测试语气";
      w.document.getElementById("codeSrc").value = "";
      w.eval("coachCodeReview(false)");
      await new Promise(r => setTimeout(r, 60));
      ok(body && body.tone === "direct", "请求体带上当前学科语气", body && body.tone);
      ok(body && body.subject === "C语言", "带上学科名", body && body.subject);
    }

  } catch (e) {
    fail++;
    console.log("  ✗ 运行异常: " + e.message);
    console.log(e.stack.split("\n").slice(0, 4).join("\n"));
  }

  console.log("\n" + (fail === 0 ? "✓ 全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败"));
  process.exit(fail === 0 ? 0 : 1);
}, 2200);
