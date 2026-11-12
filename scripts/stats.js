/* 统计数字的唯一来源。
 *
 * 参考项目的教训：README / CHANGELOG / 报告里手写的统计表一定会漂移
 * （它写着 1644 个知识点，实测 3421；pwa.md 说题库 3.7MB，实测 7.3MB）。
 * 所以这里现算，文档里的数字由 --write-docs 回写，CI 用 --check 卡住漂移。
 *
 * 用法：
 *   node scripts/stats.js                 # 打印人读统计
 *   node scripts/stats.js --json         # 机器读
 *   node scripts/stats.js --write-docs   # 回写 README / ARCHITECTURE 的自动块
 *   node scripts/stats.js --check        # 只检查文档是否与现算一致（CI 用）
 */
"use strict";
const fs = require("fs");
const path = require("path");
const { countBank } = require(path.join(__dirname, "lib", "bank-count.js"));

const ROOT = path.resolve(process.env.PUBLISH_ROOT || path.resolve(__dirname, ".."));
const BEGIN = "<!-- STATS:BEGIN -->";
const END = "<!-- STATS:END -->";
const DOCS = ["README.md", path.join("docs", "ARCHITECTURE.md")];

/* 把浏览器侧的 js 拉进 vm 里求值，只为读它挂出来的全局量。
   单个文件失败不拖垮统计——统计错了比统计崩了更难发现。 */
function evalInCtx(files) {
  const vm = require("vm");
  const ctx = { console: { log() {} } };
  ctx.window = ctx;
  vm.createContext(ctx);
  files.forEach(f => {
    const p = path.join(ROOT, f);
    if (!fs.existsSync(p)) return;
    try { vm.runInContext(fs.readFileSync(p, "utf8"), ctx, { filename: f }); } catch (e) { /* 见上 */ }
  });
  return ctx;
}

function collect() {
  const bankPath = path.join(ROOT, "bank.json");
  if (!fs.existsSync(bankPath)) throw new Error("找不到 bank.json，先跑 node scripts/build-bank-json.js");
  const bank = JSON.parse(fs.readFileSync(bankPath, "utf8"));

  let questions = 0, papers = 0, withId = 0, withSource = 0;
  const types = {};
  Object.keys(bank).forEach(subj => (bank[subj] || []).forEach(p => {
    papers++;
    (p.questions || []).forEach(q => {
      questions++;
      if (q && q.id) withId++;
      if (q && q.src) withSource++;
      const t = (q && q.type) || "unknown";
      types[t] = (types[t] || 0) + 1;
    });
  }));

  /* 页面口径：用户在首页看到的题数。
     bank.json 由 build-bank-json.js 生成，已经并入了 bank_extra 的题目
     （以前漏了合并，线上比数据源少 21 题）。所以这里不再传 bankExtra，
     否则会重复计入。*/
  const jsCtx = evalInCtx(["papers_core.js", "papers_extra.js"]);
  const pageCount = countBank(bank, null, jsCtx.PAPERS || null);

  /* 先修图：数字进文档，免得「加了边没更新 README」这种漂移 */
  let preEdges = 0, preHard = 0, preCovered = 0;
  try {
    const g = JSON.parse(fs.readFileSync(path.join(ROOT, "prereq.json"), "utf8"));
    const edges = Array.isArray(g.edges) ? g.edges : [];
    preEdges = edges.length;
    preHard = edges.filter(e => (e.type || "hard") === "hard").length;
    const touched = new Set();
    edges.forEach(e => { touched.add(e.source); touched.add(e.target); });
    preCovered = touched.size;
  } catch (e) { /* 没有先修图就不显示这几行 */ }

  /* 可机器验证的题（verify）与知识域归属，同样进文档避免漂移 */
  let verifyInfo = { verified: 0, total: 0, mismatch: 0 };
  try {
    const v = JSON.parse(fs.readFileSync(path.join(ROOT, "verify.json"), "utf8"));
    verifyInfo.verified = v.coverage ? v.coverage.verified : Object.keys(v.entries || {}).length;
    verifyInfo.total = v.coverage ? v.coverage.total : 0;
    verifyInfo.mismatch = (v.mismatches || []).length;
  } catch (e) { /* 没有 verify.json 就记 0 */ }
  let domainInfo = { domains: 0, chapters: 0 };
  try {
    const sd = JSON.parse(fs.readFileSync(path.join(ROOT, "standards.json"), "utf8"));
    domainInfo.domains = Object.keys(sd.domains || {}).length;
    domainInfo.chapters = Object.keys(sd.chapterToDomain || {}).length;
  } catch (e) { /* 同上 */ }

  /* 解答题：扫描全部 solution*.js，收集顶层数组里带 id 的条目并按 id 去重。
     不要写死变量名 —— 之前只认 SOLUTION_PAPERS/SOLUTION_BANK，
     漏掉 SOLUTIONS_BANK（多一个 S），把 1295 算成了 20。 */
  let solutions = 0;
  try {
    const vm = require("vm");
    const ctx = { window: {}, console: { log() {} } };
    ctx.window = ctx;
    vm.createContext(ctx);
    fs.readdirSync(ROOT)
      .filter(f => /^solutions?.*\.js$/i.test(f) && f.endsWith(".js"))
      .forEach(f => {
        try { vm.runInContext(fs.readFileSync(path.join(ROOT, f), "utf8"), ctx, { filename: f }); }
        catch (e) { /* 单个文件失败不拖垮统计 */ }
      });
    const ids = new Set();
    Object.keys(ctx).forEach(k => {
      const arr = ctx[k];
      if (!Array.isArray(arr)) return;
      arr.forEach(x => { if (x && typeof x === "object" && x.id) ids.add(String(x.id)); });
    });
    solutions = ids.size;
  } catch (e) { /* 不因为统计失败而挡住发布 */ }

  return {
    generatedAt: new Date().toISOString(),
    subjects: Object.keys(bank).length,
    papers,
    questions,
    questionsWithId: withId,
    questionsWithSource: withSource,
    types,
    solutions,
    bankJsonBytes: fs.statSync(bankPath).size,
    /* 页面口径（首页「N 道题」显示的就是这个数） */
    pageQuestions: pageCount.total,
    pageBankDedup: pageCount.bankDedup,
    pageBankDropped: pageCount.bankDropped,
    pagePaperCount: pageCount.paperCount,
    pagePaperQuestions: pageCount.paperQ,
    prereqEdges: preEdges,
    prereqHard: preHard,
    prereqCovered: preCovered,
    verifyCovered: verifyInfo.verified,
    verifyTotal: verifyInfo.total,
    verifyMismatch: verifyInfo.mismatch,
    knowledgeDomains: domainInfo.domains,
    chaptersMapped: domainInfo.chapters
  };
}

function block(s) {
  return [
    BEGIN,
    "<!-- 本块由 `node scripts/stats.js --write-docs` 生成，不要手改；`--check` 会卡住漂移 -->",
    "",
    "| 指标 | 数值 |",
    "| --- | --- |",
    "| 学科 | " + s.subjects + " |",
    "| 卷（知识点分类） | " + s.papers + " |",
    "| 题库题目（`bank.json` 原始） | " + s.questions + " |",
    "| **首页显示的题数** | **" + s.pageQuestions + "** |",
    "| 带稳定 ID 的题目 | " + s.questionsWithId + " |",
    "| 带来源标记的题目 | " + s.questionsWithSource + " |",
    "| 解答题 | " + s.solutions + " |",
    "| 先修关系（hard / soft） | " + s.prereqEdges + " 条（" + s.prereqHard +
      " / " + (s.prereqEdges - s.prereqHard) + "） |",
    "| 已接入先修图的考点 | " + s.prereqCovered + " 个 |",
    "| 可机器验证的题（verify） | " + s.verifyCovered + " / " + s.verifyTotal +
      (s.verifyMismatch ? "（其中 " + s.verifyMismatch + " 条算出来与答案不符）" : "") + " |",
    "| 知识域 / 已归属章节 | " + s.knowledgeDomains + " 个 / " + s.chaptersMapped + " 个 |",
    "| 单选题 / 多选题 / 判断题 | " +
      [s.types.single || 0, s.types.multi || 0, s.types.judge || 0].join(" / ") + " |",
    "| `bank.json` 体积 | " + (s.bankJsonBytes / 1048576).toFixed(2) + " MB |",
    "",
    "> 两个题数为什么不同：「首页显示的题数」= 去重后的知识点题（" + s.pageBankDedup +
      "）+ 内置卷题（" + s.pagePaperQuestions + "）。",
    "> `buildBankPapers()` 会跨分类按题干去掉 " + s.pageBankDropped +
      " 道重复题，同时并入 " + s.pagePaperCount + " 个内置卷。",
    "> 两个数都由 `scripts/lib/bank-count.js` 现算，算法与页面逐字一致，不手写。",
    "",
    END
  ].join("\n");
}

function replaceDoc(rel, text) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) return null;
  const src = fs.readFileSync(p, "utf8");
  const i = src.indexOf(BEGIN), j = src.indexOf(END, i);
  if (i < 0 || j < 0) return { rel, hasBlock: false, ok: false };
  const cur = src.slice(i, j + END.length);
  return { rel, hasBlock: true, ok: cur === text, current: cur };
}

function main(argv) {
  const s = collect();
  const text = block(s);
  if (argv.includes("--json")) { console.log(JSON.stringify(s, null, 2)); return 0; }

  if (argv.includes("--write-docs")) {
    DOCS.forEach(rel => {
      const p = path.join(ROOT, rel);
      if (!fs.existsSync(p)) return;
      let src = fs.readFileSync(p, "utf8");
      const i = src.indexOf(BEGIN), j = src.indexOf(END, i);
      if (i < 0 || j < 0) { console.log("  ! " + rel + " 没有自动块，跳过"); return; }
      src = src.slice(0, i) + text + src.slice(j + END.length);
      fs.writeFileSync(p, src, "utf8");
      console.log("  ✓ 已回写 " + rel);
    });
    return 0;
  }

  if (argv.includes("--check")) {
    let bad = 0;
    DOCS.forEach(rel => {
      const r = replaceDoc(rel, text);
      if (!r) return;
      if (!r.hasBlock) { console.error("  ✗ " + rel + " 缺少自动块"); bad++; return; }
      if (!r.ok) { console.error("  ✗ " + rel + " 统计块与现算不一致，跑 node scripts/stats.js --write-docs"); bad++; }
      else console.log("  ✓ " + rel + " 统计块与现算一致");
    });
    console.log(bad ? "  STATS DRIFT" : "  STATS OK");
    return bad ? 1 : 0;
  }

  console.log("=== 题库统计（现算，非手写）===");
  console.log("  学科 " + s.subjects + " / 卷 " + s.papers + " / 题目 " + s.questions +
              " / 解答题 " + s.solutions);
  console.log("  页面口径 " + s.pageQuestions +
              "（去重后知识点 " + s.pageBankDedup + " + 内置卷 " + s.pagePaperQuestions + "，" +
              "去掉重复 " + s.pageBankDropped + " 道）");
  console.log("  带 ID " + s.questionsWithId + " / 带来源 " + s.questionsWithSource);
  console.log("  bank.json " + (s.bankJsonBytes / 1048576).toFixed(2) + " MB");
  console.log("  题种 " + JSON.stringify(s.types));
  return 0;
}

module.exports = { collect, block, BEGIN, END, DOCS };
if (require.main === module) process.exitCode = main(process.argv.slice(2));
