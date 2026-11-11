/* 选题策略专项回归：两级去重 / 答错降难度 / 种子化可复现。
 * 跑法：node tests/test_pick.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { JSDOM } = require("jsdom");

const ROOT = path.resolve(__dirname, "..");
const DIR = ROOT;
const html = fs.readFileSync(path.join(DIR, "index.html"), "utf8");

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); }
}

/* ---- 从真实 index.html 抽取策略函数体 ---- */
const a = html.indexOf("var SEEN_LS_KEY");
const b = html.indexOf("/* 单题的推荐权重", a);
if (!(a > 0 && b > a)) { console.error("切片失败"); process.exit(1); }
const SRC = html.slice(a, b);

function ctx() {
  const store = {};
  const c = {
    console, Date, Math, Object, Array, Number, String, JSON,
    PAPERS: {}, smartSubjects: null,
    localStorage: {
      getItem: k => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: k => { delete store[k]; }
    },
    dayKey: () => "2026-11-11",
    qKey: (code, num) => code + "-" + num
  };
  c.globalThis = c;
  vm.createContext(c);
  vm.runInContext(SRC, c);
  return c;
}

function items(n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push({ code: "B_gs_limit", num: i + 1, score: 2,
               seen: false, diff: (i % 5) + 1 });
  }
  return out;
}
function keys(r) { return r.map(x => x.code + "-" + x.num).join(","); }

console.log("=== 种子化随机 ===");
{
  const c = ctx();
  ok(c.rand01("s1", "k1") === c.rand01("s1", "k1"), "同 (seed,key) 结果一致");
  ok(c.rand01("s1", "k1") !== c.rand01("s1", "k2"), "换 key 会变");
  ok(c.rand01("s1", "k1") !== c.rand01("s2", "k1"), "换 seed 会变");
  let inRange = true;
  for (let i = 0; i < 500; i++) {
    const v = c.rand01("s" + i, "k" + i);
    if (!(v >= 0 && v < 1)) { inRange = false; break; }
  }
  ok(inRange, "500 组取值都在 [0,1)");
  ok(c.smartSeed().indexOf("2026-11-11") > 0, "smartSeed 按天定种");
}

console.log("\n=== 排序可复现 ===");
{
  const c = ctx();
  const pool = items(30);
  const r1 = c.rankSmartPool(pool, { seed: "day-1", recentWrong: false });
  const r2 = c.rankSmartPool(pool, { seed: "day-1", recentWrong: false });
  const r3 = c.rankSmartPool(pool, { seed: "day-2", recentWrong: false });
  ok(keys(r1) === keys(r2), "同种子两次排序完全一致");
  ok(keys(r1) !== keys(r3), "换种子出题顺序会变");
  ok(r1.length === 30, "候选题一题不丢");
  ok(r1.every(x => typeof x.rnd === "number"), "每项带确定性 rnd");
  ok(new Set(r1.map(x => x.num)).size === 30, "没有重复题");
}

console.log("\n=== 跨会话 seen：降权但不排除 ===");
{
  const c = ctx();
  const pool = items(20);
  pool[0].seen = true; pool[1].seen = true;
  const r = c.rankSmartPool(pool, { seed: "s", recentWrong: false });
  ok(r.length === 20, "seen 的题仍在队列里（全出过也能出题）");
  const p0 = r.findIndex(x => x.num === 1), p1 = r.findIndex(x => x.num === 2);
  const avgSeen = (p0 + p1) / 2, avgOther = 9.5;
  ok(avgSeen > avgOther, "seen 题平均排位更靠后", { avgSeen, avgOther });
}

console.log("\n=== 答错后降难度 ===");
{
  const c = ctx();
  const pool = [];
  for (let i = 1; i <= 10; i++) pool.push({ code: "C", num: i, score: 2, seen: false, diff: i % 5 + 1 });
  const normal = c.rankSmartPool(pool, { seed: "s", recentWrong: false });
  const afterWrong = c.rankSmartPool(pool, { seed: "s", recentWrong: true });
  function avgDiff(r) {
    const m = {}; pool.forEach(x => m[x.num] = x.diff);
    return r.slice(0, 3).reduce((s, x) => s + m[x.num], 0) / 3;
  }
  ok(avgDiff(afterWrong) <= avgDiff(normal),
     "刚答错时，前 3 题的平均难度不高于平时", { wrong: avgDiff(afterWrong), normal: avgDiff(normal) });
  const low = pool.filter(x => x.diff === 1).map(x => x.num);
  const firstPos = afterWrong.findIndex(x => low.indexOf(x.num) >= 0);
  const firstPosNormal = normal.findIndex(x => low.indexOf(x.num) >= 0);
  ok(firstPos >= 0 && firstPos <= firstPosNormal,
     "最低难度题在答错后被提前", { afterWrong: firstPos, normal: firstPosNormal });
}

console.log("\n=== seen 持久化与重置 ===");
{
  const c = ctx();
  c.PAPERS["B_gs_limit"] = { questions: [{ num: 3, id: "gs_limit_q3" }] };
  ok(!c.isSeenQ("B_gs_limit", 3), "初始未出过");
  c.markSeenQ("B_gs_limit", 3);
  ok(c.isSeenQ("B_gs_limit", 3), "出题后按稳定 ID 记下");
  ok(c.qIdentity("B_gs_limit", 3) === "gs_limit_q3", "优先用题目稳定 ID");
  ok(c.qIdentity("WU", 7) === "WU-7", "无 id 时回退 code-num");
  c.resetSeenQ();
  ok(!c.isSeenQ("B_gs_limit", 3), "重置后清空");
}

console.log("\n=== 页面级：buildSmartQueue 同日可复现 ===");
(async function () {
  let page = html;
  ["papers_core.js", "papers_extra.js", "bank.js", "knowledge.js", "practice.js"].forEach(f => {
    page = page.replace('<script src="' + f + '"></script>',
      "<script>" + fs.readFileSync(path.join(DIR, f), "utf8") + "</script>");
  });
  const dom = new JSDOM(page, {
    runScripts: "dangerously", url: "http://localhost:8080/", pretendToBeVisual: true,
    beforeParse(w) {
      w.scrollTo = function () {};
      w.requestAnimationFrame = cb => { cb(0); return 0; };
      if (!w.matchMedia) w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
      w.indexedDB = { open: () => ({}) };
    }
  });
  await new Promise(r => setTimeout(r, 2600));
  const w = dom.window;
  const q1 = w.eval("JSON.stringify(buildSmartQueue(10).map(function(x){return x.code+'-'+x.num;}))");
  const q2 = w.eval("JSON.stringify(buildSmartQueue(10).map(function(x){return x.code+'-'+x.num;}))");
  ok(q1 === q2, "同一天连续两次「今日推荐」得到完全相同的 10 题");
  const arr = JSON.parse(q1);
  ok(arr.length === 10, "确实出了 10 题", arr.length);
  ok(new Set(arr).size === arr.length, "队列内不重复");
  ok(w.eval("typeof rankSmartPool") === "function" && w.eval("typeof markSeenQ") === "function",
     "策略函数已挂到页面全局");
  dom.window.close();

  console.log("\n" + (fail ? "✗ 有 " + fail + " 项失败" : "✓ 全部通过（通过 " + pass + " 项）") + "\n");
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });
