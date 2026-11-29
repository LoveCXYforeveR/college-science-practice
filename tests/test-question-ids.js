/* 题目稳定 ID 与 mergeBank 双键去重的专项回归。
 * 跑法：node tests/test_question_ids.js
 *
 * 与 test_update.js 的分工：那个测「检测→下载→校验→落库→合并」整条链，
 * 这个只测合并语义，特别是新增的 id 判重与旧包兼容。
 */
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const { JSDOM } = require("jsdom");
const QIDS = require("../scripts/lib/question-ids.js");

const ROOT = path.resolve(__dirname, "..");
const UPDATE_SRC = fs.readFileSync(path.join(ROOT, "update.js"), "utf8");
const HTML_SRC = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");

let pass = 0, fail = 0;
function ok(cond, label, extra) {
  if (cond) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + extra : "")); }
}
function q(id, text) {
  return { id, type: "single", q: text, options: { A: "甲", B: "乙" }, answer: "A", explanation: "" };
}

/* 建一个最小页面环境，暴露 UPDATE.overlay 供直接注入覆盖层 */
function env(bank) {
  const dom = new JSDOM("<!doctype html><html><body><button id='profileBtn'></button>" +
    "<span id='pmVerText'></span><button id='pmCheckBtn'></button>" +
    "<div id='pmUpdBody'></div></body></html>", {
    url: "http://localhost/index.html", runScripts: "outside-only", pretendToBeVisual: true
  });
  const w = dom.window;
  w.indexedDB = { open: () => ({ onsuccess: null, onerror: null, onupgradeneeded: null }) };
  w.eval("var BANK = " + JSON.stringify(bank) + ";");
  w.eval("var SOLUTION_PAPERS = []; var currentView='home'; var builtTimes=0;");
  w.eval("function buildBankPapers(){ builtTimes++; } function renderHome(){}");
  w.eval("function renderSolutionView(){} function renderWrongView(){}");
  w.eval("function updateSubtitle(){} function toast(){}");
  w.eval(UPDATE_SRC);
  return w;
}

function run(name, bank, overlayBank, check) {
  console.log("\n=== " + name + " ===");
  const w = env(bank);
  const U = w.UPDATE;
  U.overlay.bank = overlayBank;
  const first = U.mergeBank();
  const second = U.mergeBank();
  check({ w, U, first, second, bank: w.BANK });
}

/* ---------------- 1. 正常追加 ---------------- */
run("有 id 的包：追加新题、保留 id、不动原有顺序", {
  "高等数学": [{ id: "gs_limit", name: "极限", questions: [q("gs_limit_q1", "题一"), q("gs_limit_q2", "题二")] }]
}, {
  "高等数学": [{ id: "gs_limit", questions: [q("gs_limit_q3", "题三"), q("gs_limit_q4", "题四")] }]
}, ({ first, second, bank }) => {
  const qs = bank["高等数学"][0].questions;
  ok(first === true, "首次合并报告有变化");
  ok(second === false, "二次合并幂等（返回 false）");
  ok(qs.length === 4, "题数 2 → 4", qs.length);
  ok(qs.map(x => x.q).join("|") === "题一|题二|题三|题四", "原有题顺序完全不变");
  ok(qs.every(x => QIDS.isValidId(x.id)), "四题都有合法 id");
  ok(qs[3].id === "gs_limit_q4", "新题自带的 id 被保留，没被下标覆盖");
});

/* ---------------- 2. id 相同、题干改了 ---------------- */
run("id 相同但题干不同：判为同一题，不重复追加", {
  "高等数学": [{ id: "gs_limit", questions: [q("gs_limit_q1", "题一（原题干）")] }]
}, {
  "高等数学": [{ id: "gs_limit", questions: [q("gs_limit_q1", "题一（改过题干）")] }]
}, ({ bank }) => {
  const qs = bank["高等数学"][0].questions;
  ok(qs.length === 1, "没有因题干变化而重复追加", qs.length);
  ok(qs[0].q === "题一（原题干）", "本地原有题没被覆盖");
});

/* ---------------- 3. 题干相同、id 不同 ---------------- */
run("题干相同但 id 不同：判为同一题，不重复追加", {
  "高等数学": [{ id: "gs_limit", questions: [q("gs_limit_q1", "题一")] }]
}, {
  "高等数学": [{ id: "gs_limit", questions: [q("gs_limit_q_new9", "题一")] }]
}, ({ bank }) => {
  ok(bank["高等数学"][0].questions.length === 1, "题干键仍然生效（双键去重）");
});

/* ---------------- 4. 旧包无 id（升级前的内容包） ---------------- */
run("旧包无 id：题干去重仍生效，追加的题自动补 id", {
  "高等数学": [{ id: "gs_limit", questions: [q("gs_limit_q1", "题一"), q("gs_limit_q2", "题二")] }]
}, {
  "高等数学": [{ id: "gs_limit", questions: [
    { type: "single", q: "题二", options: {}, answer: "A" },
    { type: "single", q: "题三", options: {}, answer: "A" }
  ] }]
}, ({ bank }) => {
  const qs = bank["高等数学"][0].questions;
  ok(qs.length === 3, "旧题去重、新题追加 → 3 题", qs.length);
  ok(qs[2].q === "题三", "新题落在末尾（num 不漂移）");
  ok(qs[2].id === "gs_limit_q3", "无 id 的新题按追加位置补上 id", qs[2].id);
});

/* ---------------- 5. 本地旧数据无 id + 新包有 id ---------------- */
run("本地无 id、新包有 id 且题干相同：不重复追加", {
  "高等数学": [{ id: "gs_limit", questions: [
    { type: "single", q: "题一", options: {}, answer: "A" }
  ] }]
}, {
  "高等数学": [{ id: "gs_limit", questions: [q("gs_limit_q1", "题一")] }]
}, ({ bank }) => {
  ok(bank["高等数学"][0].questions.length === 1, "旧本地数据与新包互相判重成功");
});

/* ---------------- 6. 新卷 ---------------- */
run("新卷：整卷补 id；已有 id 的新卷原样保留", {
  "高等数学": [{ id: "gs_limit", questions: [q("gs_limit_q1", "题一")] }]
}, {
  "高等数学": [
    { id: "gs_new", questions: [{ type: "single", q: "新卷题一", options: {}, answer: "A" }] },
    { id: "gs_new2", questions: [q("gs_new2_q1", "新卷二题一")] }
  ]
}, ({ bank }) => {
  const list = bank["高等数学"];
  ok(list.length === 3, "新增 2 张卷", list.length);
  ok(list[1].questions[0].id === "gs_new_q1", "无 id 新卷自动补 id", list[1].questions[0].id);
  ok(list[2].questions[0].id === "gs_new2_q1", "已有 id 的新卷保留原 id");
});

/* ---------------- 7. 运行时兜底：单文件版走 bank.js（无 id） ---------------- */
console.log("\n=== buildBankPapers() 运行时兜底 ===");
{
  /* 从 index.html 里抽出真实函数体（连它依赖的 mergeExtraInto 一起），在 jsdom 里跑，
     不复制实现。切到合并辅助函数那里，是因为 buildBankPapers 现在依赖它。 */
  const fnStart = HTML_SRC.indexOf("function mergeExtraInto");
  const start = HTML_SRC.indexOf("function buildBankPapers()");
  const end = HTML_SRC.indexOf("buildBankPapers();", start);
  assert(fnStart > 0 && start > fnStart && end > start, "能定位到 mergeExtraInto + buildBankPapers");
  const fnSrc = HTML_SRC.slice(fnStart, end);

  const dom = new JSDOM("<!doctype html><html><body></body></html>", { runScripts: "outside-only" });
  const w = dom.window;
  w.eval("var PAPERS = {}; var bankPermCnt = 0;");
  w.eval("function bankShuffleQ(q){ return null; }");   /* 关掉选项重排，只测 id */
  w.eval("var BANK = " + JSON.stringify({
    "高等数学": [{ id: "gs_limit", name: "极限", desc: "", questions: [
      { type: "single", q: "题一", options: { A: "甲" }, answer: "A" },
      { type: "single", q: "题二", options: { A: "甲" }, answer: "A" }
    ] }]
  }) + ";");
  w.eval(fnSrc);
  w.eval("buildBankPapers()");

  const p = w.PAPERS["B_gs_limit"];
  ok(!!p && p.questions.length === 2, "生成了 2 题的虚拟卷");
  ok(p.questions.map(x => x.num).join(",") === "1,2", "num 仍是数组下标 + 1");
  ok(p.questions.map(x => x.id).join(",") === "gs_limit_q1,gs_limit_q2",
     "PAPERS 题对象透传了 id", p.questions.map(x => x.id).join(","));
  ok(w.BANK["高等数学"][0].questions.every(x => QIDS.isValidId(x.id)),
     "源 BANK 也被就地补全（与 bank.json 路径对齐）");
}

/* ---------------- 8. Node 规则与浏览器 qKeys 语义一致 ---------------- */
console.log("\n=== 双键规则一致性 ===");
{
  const w = env({ "高等数学": [] });
  /* qKeys 是 IIFE 内部函数，通过 mergeBank 的行为间接验证；
     这里只比 Node 侧 keysFor 对同类输入的输出 */
  const cases = [
    [q("gs_limit_q1", "题一"), ["id:gs_limit_q1", "q:题一"]],
    [{ q: "题一" }, ["q:题一", "id:gs_limit_q3"]],
    [q("gs_limit_q_new1", ""), ["id:gs_limit_q_new1"]]
  ];
  cases.forEach(([item, expected], i) => {
    const got = QIDS.keysFor(item, "gs_limit", 2);
    ok(JSON.stringify(got) === JSON.stringify(expected),
       "keysFor 用例 " + (i + 1), JSON.stringify(got));
  });
  w.close();
}

console.log("\n" + (fail ? "✗ 有 " + fail + " 项失败" : "✓ 全部通过（通过 " + pass + " 项）") + "\n");
process.exitCode = fail ? 1 : 0;
