/* 过程性教学（P1-1）回归。
 *   1. 数据质量：10 个高频考点，atom 都在 ATOM_KB、字段齐全（demo/guide/check）
 *   2. 渲染与交互：chips 10 个、示范逐步展开、引导三级提示逐级给、检验答对/答错判分、切考点重置
 * 跑法：node tests/test-lessons.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { JSDOM } = require("jsdom");

const ROOT = path.resolve(__dirname, "..");
let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); }
}

/* --- 1. 数据质量（独立 vm 上下文） --- */
const ctx = { console };
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "knowledge.js"), "utf8") + ";this.KB=ATOM_KB;", ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "lessons_by_atom.js"), "utf8") + ";this.L=LESSONS_BY_ATOM;", ctx);
const KB = ctx.KB, L = ctx.L;

console.log("\n=== 1. 数据质量 ===");
{
  ok(Array.isArray(L) && L.length === 10, "10 个高频考点", L && L.length);
  const ids = L.map(x => x.atom);
  ok(new Set(ids).size === ids.length, "atom 不重复");
  ok(ids.every(id => KB[id]), "atom 都在 ATOM_KB 中", ids.filter(id => !KB[id]));
  ok(ids.filter(id => KB[id] && KB[id].subject === "高等数学").length === 6, "高数 6 个");
  ok(ids.filter(id => KB[id] && KB[id].subject === "线性代数").length === 4, "线代 4 个");
  let bad = [];
  L.forEach(x => {
    if (!x.name || !x.subject) bad.push(x.atom + " 缺 name/subject");
    if (x.name !== KB[x.atom].name && !KB[x.atom].name) bad.push(x.atom + " name 不匹配");
    if (!x.demo || !x.demo.q || !Array.isArray(x.demo.steps) || x.demo.steps.length < 3 || !x.demo.answer) bad.push(x.atom + " demo 不完整");
    if (!x.guide || !x.guide.q || !Array.isArray(x.guide.hints) || x.guide.hints.length !== 3 || !x.guide.answer) bad.push(x.atom + " guide 不完整");
    if (x.guide && new Set(x.guide.hints).size !== x.guide.hints.length) bad.push(x.atom + " hints 有重复");
    if (!x.check || !x.check.q || !x.check.options || !x.check.why) bad.push(x.atom + " check 不完整");
    if (x.check && !x.check.options[x.check.answer]) bad.push(x.atom + " check answer 不在选项");
    if (x.check && Object.keys(x.check.options).length < 2) bad.push(x.atom + " check 选项不足");
  });
  ok(bad.length === 0, "每个考点的 demo / guide / check 字段齐全", bad);
}

/* --- 2. 真实页面渲染与交互 --- */
let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
[
  "papers_core.js", "papers_extra.js", "knowledge.js", "prereq.js",
  "practice.js", "solutions.js", "hints_by_atom.js", "c_atoms.js",
  "teach_refs.js", "lessons_by_atom.js", "vendor/katex.min.js", "viz.js"
].forEach(f => {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) return;
  const tag = '<script src="' + f + '"></script>';
  const code = "<script>" + fs.readFileSync(p, "utf8") + "</script>";
  html = html.replace(tag, function () { return code; });
});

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
    console.log("\n=== 2. 渲染与交互 ===");
    w.eval('showView("concept")');
    const box = w.document.getElementById("lessonBody");
    ok(!!box && box.innerHTML.length > 100, "概念视图底部渲染了过程性教学区");
    ok(box.querySelectorAll(".ls-chip").length === 10, "10 个考点 chips", box.querySelectorAll(".ls-chip").length);
    ok(box.querySelectorAll(".ls-chip.on").length === 1, "默认选中 1 个");
    ok(box.querySelectorAll(".ls-step").length === 0, "示范例题初始不剧透（0 步）");

    /* 逐级展开示范例题 */
    let b = box.querySelector("[data-ls-demo]");
    ok(!!b, "有「看示范的第一步」按钮");
    b.click();
    ok(box.querySelectorAll(".ls-step").length === 1, "点一次出第 1 步");
    for (let i = 0; i < 4; i++) {
      const nb = box.querySelector("[data-ls-demo]");
      if (nb) nb.click(); else break;
    }
    ok(box.querySelectorAll(".ls-step").length >= 3, "继续点直到步骤全部展开", box.querySelectorAll(".ls-step").length);
    ok(box.innerHTML.indexOf("结论") >= 0, "展开完出现结论");

    /* 引导题：提示逐级 */
    ok(box.querySelectorAll(".ls-hint").length === 0, "引导题初始不给提示");
    let hb = box.querySelector("[data-ls-hint]");
    ok(!!hb, "有提示按钮");
    hb.click();
    ok(box.querySelectorAll(".ls-hint").length === 1, "第 1 次提示出现 L1");
    box.querySelector("[data-ls-hint]").click();
    box.querySelector("[data-ls-hint]").click();
    ok(box.querySelectorAll(".ls-hint").length === 3, "三级提示都出现", box.querySelectorAll(".ls-hint").length);
    ok(!box.querySelector("[data-ls-hint]"), "三级给完不再有「再给一级」");
    const gans = box.querySelector("[data-ls-gans]");
    ok(!!gans, "提示给完后才出现「对答案」");
    gans.click();
    ok(box.innerHTML.indexOf("答案") >= 0, "点对答案后显示答案");

    /* 检验题：答错 → 反馈 + 再试；答对 → ✓ */
    const first = w.eval('LESSONS_BY_ATOM[0]');
    const wrongKey = Object.keys(first.check.options).filter(k => k !== first.check.answer)[0];
    box.querySelector('[data-ls-pick="' + wrongKey + '"]').click();
    ok(!!box.querySelector(".ls-fb.bad"), "答错显示错误反馈");
    ok(!!box.querySelector("[data-ls-again]"), "答错给「再试一次」");
    box.querySelector("[data-ls-again]").click();
    ok(!box.querySelector(".ls-fb"), "再试一次后清空选择");
    box.querySelector('[data-ls-pick="' + first.check.answer + '"]').click();
    ok(!!box.querySelector(".ls-fb.ok"), "答对显示通过反馈");
    ok(box.innerHTML.indexOf("答对了") >= 0, "答对文案出现");

    /* 切换考点：内容变化、状态重置 */
    box.querySelector('[data-ls-go="1"]').click();
    ok(box.querySelectorAll(".ls-chip.on")[0].textContent === w.eval("LESSONS_BY_ATOM[1].name"), "切到第 2 个考点");
    ok(box.querySelectorAll(".ls-step").length === 0 && box.querySelectorAll(".ls-hint").length === 0 && !box.querySelector(".ls-fb"),
      "切考点后演示/提示/作答状态重置");
    ok(box.innerHTML.indexOf(w.eval("LESSONS_BY_ATOM[1].check.q").slice(0, 8)) >= 0, "新考点的检验题已渲染");
  } catch (e) {
    fail++;
    console.log("  ✗ 运行异常: " + e.message + "\n" + (e.stack || "").split("\n").slice(0, 4).join("\n"));
  }
  console.log("\n" + (fail === 0 ? "✓ 全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败（通过 " + pass + "）"));
  process.exit(fail === 0 ? 0 : 1);
}, 2200);
