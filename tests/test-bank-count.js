/* 题数口径回归：报告里的数字必须等于页面首页显示的数字。
 *
 * 为什么值得单独立一个测试：
 *   曾经报告写 8012、App 首页显示 8065，差 53。查下去发现是两个 bug 叠在一起——
 *   ① 构建期没把 bank_extra.js 的 21 道补充题并进 bank.json，正常用户永远看不到；
 *   ② 页面 buildBankPapers() 会跨分类按题干去重（-37 道），脚本完全不知道。
 *   数字对不上时没人会怀疑「数据丢了」，只会觉得「差不多就是这么多」。
 *   所以这里做两件事：验算账，以及验页面真的算出同一个数。
 */
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const { qkey, mergeExtra, countBank } = require("../scripts/lib/bank-count.js");

const DIR = path.resolve(__dirname, "..");
let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); }
}
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------------- 1. qkey 规范化 ---------------- */
console.log("\n=== 题干规范化 ===");
{
  ok(qkey("设 f(x) 在 [a,b] 上连续。") === qkey("设f(x)在[a,b]上连续"),
     "空白和标点不影响判重");
  ok(qkey("ABC") === qkey("abc"), "大小写不敏感");
  ok(qkey("") === "", "空串安全");
  ok(qkey(null) === "", "null 安全");
  ok(qkey(" 求 极限  ") === "求极限", "中英文空格都去掉");
}

/* ---------------- 2. mergeExtra ---------------- */
console.log("\n=== BANK_EXTRA 合并 ===");
{
  const bank = {
    "高数": [
      { id: "a", name: "极限", questions: [{ q: "q1" }] },
      { id: "b", name: "导数", questions: [{ q: "q2" }] }
    ]
  };
  const extra = {
    "高数": [
      { id: "a", name: "极限", questions: [{ q: "q3" }] },   /* 同名 → 追加 */
      { id: "c", name: "积分", questions: [{ q: "q4" }] },   /* 新名 → 新增 */
      { id: "b", name: "导数2", questions: [{ q: "q5" }] }   /* 名字不同就是新类 */
    ]
  };
  const m = mergeExtra(bank, extra);
  ok(m["高数"].filter(c => c.name === "极限").length === 1, "同名大类不新增卡片");
  ok(m["高数"].filter(c => c.name === "极限")[0].questions.length === 2, "同名大类的题目被追加");
  ok(m["高数"].filter(c => c.name === "积分").length === 1, "新大类被加入");
  ok(m["高数"].length === 4, "总大类数 = 原有 2 + 新增 2");
  ok(bank["高数"][0].questions.length === 1, "不修改入参（原始数据仍可单独统计）");

  const n = mergeExtra(bank, null);
  ok(n["高数"].length === 2, "extra 为 null 时原样返回");
}

/* ---------------- 3. countBank 账要平 ---------------- */
console.log("\n=== 计数账目 ===");
{
  const bank = { "S": [
    { id: "a", name: "甲", questions: [
      { q: "这是一道足够长的题干内容" },      /* 保留 */
      { q: "这是一道足够长的题干内容。" },   /* 规范化后同上 → 去掉 */
      { q: "短题" }                          /* ≤8 字，不做去重 */
    ]}
  ]};
  const r = countBank(bank, null, { P: { questions: [{}, {}] } });
  ok(r.bankRaw === 3, "原始题数 3");
  ok(r.bankDedup === 2, "去重后 2（重复题干被去掉）");
  ok(r.bankDropped === 1, "去掉 1 道");
  ok(r.paperQ === 2, "内置卷题数 2");
  ok(r.total === 4, "合计 = 去重后 + 内置卷");

  const hidden = countBank(bank, null, { P: { questions: [{}, {}], hidden: true } });
  ok(hidden.paperQ === 0 && hidden.total === 2, "hidden 的卷不计入");
}

/* ---------------- 4. 与页面实际渲染比对 ---------------- */
(async function () {
  console.log("\n=== 页面首页题数 == 脚本口径 ===");

  let html = fs.readFileSync(path.join(DIR, "index.html"), "utf8");
  ["papers_core.js", "papers_extra.js", "knowledge.js", "practice.js"].forEach(f => {
    html = html.replace('<script src="' + f + '"></script>',
      "<script>" + fs.readFileSync(path.join(DIR, f), "utf8") + "</script>");
  });
  const BANK = JSON.parse(fs.readFileSync(path.join(DIR, "bank.json"), "utf8"));

  const expected = countBank(BANK, null, (function () {
    /* papers 也走 vm 求值，和 stats.js 用同一份数据 */
    const vm = require("vm");
    const ctx = { console: { log() {} } };
    ctx.window = ctx;
    vm.createContext(ctx);
    ["papers_core.js", "papers_extra.js"].forEach(f =>
      vm.runInContext(fs.readFileSync(path.join(DIR, f), "utf8"), ctx, { filename: f }));
    return ctx.PAPERS;
  })());

  const dom = new JSDOM(html, {
    runScripts: "dangerously", url: "http://localhost:8080/", pretendToBeVisual: true,
    beforeParse(w) {
      w.scrollTo = () => {};
      w.requestAnimationFrame = cb => { cb(0); return 0; };
      if (!w.matchMedia) w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
      w.indexedDB = { open: () => ({}) };
      w.BANK = BANK;
    }
  });
  await wait(2600);
  const w = dom.window;

  const page = JSON.parse(w.eval(`
    (function(){
      try { buildBankPapers(); } catch(e) { return JSON.stringify({err: e.message}); }
      var codes = paperCodes();
      var total = 0;
      codes.forEach(function(c){ total += ((PAPERS[c]||{}).questions||[]).length; });
      return JSON.stringify({
        total: total,
        sub: (document.getElementById('homeSub')||{}).textContent || ''
      });
    })()
  `));

  ok(!page.err, "页面 buildBankPapers 不报错", page.err);
  ok(page.total === expected.total,
     "页面算出 " + page.total + " 题，脚本算出 " + expected.total + " 题，两边一致",
     page.total === expected.total ? undefined : { page: page.total, script: expected.total });

  /* 首页副标题里的数字就是从 total 来的，顺手确认它真的渲染出去了 */
  const m = String(page.sub).match(/(\d+)\s*道题/);
  ok(m && Number(m[1]) === expected.total,
     "首页副标题写的也是 " + expected.total + " 道题", page.sub);

  /* bank_extra 的题必须真的在页面题库里，不能只存在于数据源 */
  const extraMissing = (function () {
    const vm = require("vm");
    const ctx = { console: { log() {} } };
    ctx.window = ctx;
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(path.join(DIR, "bank_extra.js"), "utf8"), ctx, { filename: "bank_extra.js" });
    const E = ctx.BANK_EXTRA || {};
    const all = [];
    Object.keys(BANK).forEach(s => (BANK[s] || []).forEach(c => (c.questions || []).forEach(q => all.push(qkey(q.q)))));
    const set = new Set(all);
    let miss = 0, total = 0;
    Object.keys(E).forEach(s => (E[s] || []).forEach(c => (c.questions || []).forEach(q => {
      total++;
      if (!set.has(qkey(q.q))) miss++;
    })));
    return { miss, total };
  })();
  ok(extraMissing.total > 0 && extraMissing.miss === 0,
     "bank_extra 的 " + extraMissing.total + " 道补充题都在 bank.json 里（缺失 " + extraMissing.miss + "）");

  dom.window.close();
  console.log("\n" + (fail ? "✗ 有 " + fail + " 项失败" : "✓ 全部通过（通过 " + pass + " 项）") + "\n");
  process.exitCode = fail ? 1 : 0;
})();
