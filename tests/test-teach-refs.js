/* 网课直达（teach_refs.js）回归：
 *   1. 数据：10 个高频考点各有一条；字段齐全、来源已核对、无编造秒数
 *   2. 匹配：考点 id / 中文名 / 自由文本 kp 别名；学科隔离；排除词；未知返回 null
 *   3. 链接：拼出可分 P 直达的外链；有核对过的 t 才带 &t=
 *   4. 渲染：过程性教学卡、检验答错补讲、拍照详解、解答题详解四处都能出链接；无匹配时不出
 * 跑法：node tests/test-teach-refs.js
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

/* --- 1. 纯函数与数据（独立 vm 上下文） --- */
const ctx = { console };
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "knowledge.js"), "utf8") + ";this.KB=ATOM_KB;", ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "lessons_by_atom.js"), "utf8") + ";this.L=LESSONS_BY_ATOM;", ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "teach_refs.js"), "utf8") +
  ";this.T=TEACH_REFS;this.of=teachRefOf;this.url=teachRefVideoURL;this.stamp=teachRefStamp;this.fmt=teachRefFmtTime;", ctx);
const KB = ctx.KB, L = ctx.L, T = ctx.T, of = ctx.of, url = ctx.url, stamp = ctx.stamp, fmt = ctx.fmt;

console.log("\n=== 1. 数据完整性 ===");
{
  ok(T && typeof T === "object", "TEACH_REFS 有定义");
  const keys = Object.keys(T);
  ok(keys.length === 10, "10 个考点", keys.length);
  const lessonIds = L.map(x => x.atom).sort();
  ok(JSON.stringify(keys.slice().sort()) === JSON.stringify(lessonIds), "索引的 key 与过程性教学 10 考点一致");
  const bad = [];
  let videos = 0, withSecs = 0;
  keys.forEach(id => {
    const e = T[id];
    if (!e.subject || !e.name) bad.push(id + " 缺 subject/name");
    if (!KB[id] || e.subject !== KB[id].subject) bad.push(id + " subject 与 ATOM_KB 不一致");
    if (e.name !== KB[id].name) bad.push(id + " name 与 ATOM_KB 不一致");
    if (!Array.isArray(e.aliases) || e.aliases.length < 2) bad.push(id + " 识别标签不足");
    if (!Array.isArray(e.videos) || !e.videos.length) { bad.push(id + " 没有视频"); return; }
    e.videos.forEach((v, i) => {
      videos++;
      if (v.platform !== "bilibili") bad.push(id + "#" + i + " platform 非 bilibili");
      if (!/^BV[0-9A-Za-z]{9,12}$/.test(String(v.bvid || ""))) bad.push(id + "#" + i + " bvid 非法");
      if (!Number.isInteger(v.p) || v.p < 1) bad.push(id + "#" + i + " 分 P 非法");
      if (!v.title || !v.author || !v.part) bad.push(id + "#" + i + " 缺 title/author/part");
      if (v.verified !== true || !/^\d{4}-\d{2}-\d{2}$/.test(String(v.checkedAt || ""))) bad.push(id + "#" + i + " 未标注已核对");
      if (v.t !== 0) {
        if (!Number.isInteger(v.t) || v.t < 1) bad.push(id + "#" + i + " 秒数非法");
        else withSecs++;
      }
    });
  });
  ok(bad.length === 0, "字段齐全、来源已核对、无非法秒数", bad);
  ok(videos >= 10, "每个考点至少一段网课", videos);
  ok(withSecs === 0, "当前没有核对到秒的片段 → 全部只到分 P（不编秒数）", withSecs);
}

console.log("\n=== 2. 标签识别（考点 id / 名称 / 自由文本 / 隔离 / 排除） ===");
{
  const cases = [
    ["考点 id 命中", "equiv_inf", true],
    ["中文考点名命中", { kp: "等价无穷小替换" }, true],
    ["自由文本 kp 含别名命中", { kp: "这道题用等价无穷小代换更快" }, true],
    ["lessons 里的全名命中（牛顿–莱布尼茨）", { atom: "牛顿–莱布尼茨公式计算定积分" }, true],
    ["lessons 里的全名命中（行列式）", { atom: "行列式的计算（对角线 / 降阶）" }, true],
    ["线代考点命中", { kp: "矩阵乘法", subject: "线性代数" }, true],
    ["非齐次方程组命中", { kp: "非齐次方程组解的判定" }, true],
    ["学科不符不命中", { kp: "等价无穷小替换", subject: "线性代数" }, false],
    ["多元极值被排除词挡住", { kp: "多元函数的极值", subject: "高等数学" }, false],
    ["未知知识点不命中", { kp: "泰勒公式", subject: "高等数学" }, false],
    ["空值不命中", "", false],
    ["null 不命中", null, false]
  ];
  cases.forEach(([label, q, want]) => {
    const r = of(q);
    ok(!!r === want, label, r ? r.name : null);
  });
  ok(of("equiv_inf") === T.equiv_inf, "id 命中返回同一条目");
  ok(of({ kp: "等价无穷小替换" }).name === "等价无穷小替换", "别名命中的是等价无穷小条目");
  ok(of({ atom: "牛顿–莱布尼茨公式计算定积分" }).name === "牛顿–莱布尼茨公式计算定积分", "牛顿-莱布尼茨别名命中");
  ok(of({ atom: "行列式的计算（对角线 / 降阶）" }).name === "行列式的计算（对角线 / 降阶）", "行列式全名命中");
}

console.log("\n=== 3. 链接与定位文字 ===");
{
  ok(url({ bvid: "BV1CAxaeHEeH", p: 12, t: 0 }) === "https://www.bilibili.com/video/BV1CAxaeHEeH?p=12",
    "分 P 直达链接", url({ bvid: "BV1CAxaeHEeH", p: 12, t: 0 }));
  ok(url({ bvid: "BV1CAxaeHEeH", p: 12, t: 754 }) === "https://www.bilibili.com/video/BV1CAxaeHEeH?p=12&t=754",
    "有核对过的秒数才带 &t=", url({ bvid: "BV1CAxaeHEeH", p: 12, t: 754 }));
  ok(url({}) === "", "无 bvid 返回空");
  ok(fmt(65) === "01:05" && fmt(754) === "12:34", "分:秒格式", [fmt(65), fmt(754)]);
  const s1 = stamp({ p: 12, t: 0, part: "11 无穷小的比较 等价无穷小替换" });
  ok(s1 === "P12 · 11 无穷小的比较 等价无穷小替换", "没秒时显示「P12 · 分P标题」", s1);
  ok(stamp({ p: 12, t: 754, part: "x" }) === "P12 · 12:34", "有秒时显示「P12 · 12:34」");
  /* 所有条目的链接都必须含 bvid 且分P>=1 */
  let bad = 0;
  Object.keys(T).forEach(id => T[id].videos.forEach(v => {
    const u = url(v);
    if (u.indexOf("https://www.bilibili.com/video/BV") !== 0 || u.indexOf("?p=") < 0) bad++;
  }));
  ok(bad === 0, "所有视频链接都是分 P 直达", bad);
}

/* --- 4. 真实页面渲染（jsdom） --- */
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
    console.log("\n=== 4. 页面渲染与四处接入 ===");
    /* 4.1 工具函数 */
    const a = w.eval('teachRefLinkHTML({ atom: "equiv_inf" }, { lead: "这段还没通？看老师讲" })');
    ok(/<a class="tr-link"/.test(a), "生成外链 <a class=tr-link>");
    ok(/href="https:\/\/www\.bilibili\.com\/video\/BV1CAxaeHEeH\?p=12"/.test(a), "href 是分 P 直达", a.slice(0, 160));
    ok(/target="_blank"/.test(a) && /rel="noopener noreferrer"/.test(a), "新窗口打开且带 noopener");
    ok(/P12/.test(a) && /B站/.test(a), "文案含 P12 与 B站");
    ok(w.eval('teachRefLinkHTML({ atom: "no_such_atom" })') === "", "未知考点返回空串（不显示）");
    ok(w.eval('teachRefLinkHTML({ kp: "多元函数的极值", subject: "高等数学" })') === "", "排除词命中也不显示");
    ok(w.eval('teachRefLinkHTML({})') === "" && w.eval('teachRefLinkHTML(null)') === "", "空输入不崩");

    /* 4.2 过程性教学卡：当前考点下方有链接，切考点跟着换 */
    w.eval('showView("concept")');
    const lb = w.document.getElementById("lessonBody");
    ok(!!lb.querySelector(".tr-box"), "过程性教学卡里有网课链接区");
    let link = lb.querySelector(".tr-link");
    ok(!!link && /BV1CAxaeHEeH\?p=12/.test(link.getAttribute("href")), "当前考点（等价无穷小）链到高数 P12",
      link && link.getAttribute("href"));
    const idx = w.eval('LESSONS_BY_ATOM.findIndex(function(x){return x.atom==="det_calc"})');
    lb.querySelector('[data-ls-go="' + idx + '"]').click();
    link = lb.querySelector(".tr-link");
    ok(!!link && /BV1d7wAzsE8V\?p=5/.test(link.getAttribute("href")), "切到行列式考点 → 链到线代 P5",
      link && link.getAttribute("href"));

    /* 4.2b 答题提示卡：给提示时带上「这个点还没通？看老师讲」 */
    {
      const d = w.document.createElement("div");
      d.id = "chb-1";
      w.document.body.appendChild(d);
      w.eval('curQuestionOf = function(){ return { num: 1, type: "single", question: "q", options: { A: "1", B: "2" } }; };');
      w.eval('atomOf = function(){ return "equiv_inf"; };');
      w.eval('hintProgress = { 1: { level: 0, attempts: 1, stuckAt: "approach" } };');
      w.eval('coachAtomHistory = function(){ return []; };');
      w.eval('coachAskHint(1)');
      const hb = w.document.getElementById("chb-1").innerHTML;
      ok(/class="tr-box"/.test(hb) && /BV1CAxaeHEeH\?p=12/.test(hb), "答题提示卡里有网课链接", hb.slice(0, 200));
      /* 没收录的考点：提示照常出，只是不带链接 */
      w.eval('atomOf = function(){ return "no_such_atom"; };');
      w.eval('hintProgress = { 1: { level: 0, attempts: 1, stuckAt: "approach" } };');
      w.eval('coachAskHint(1)');
      const hb2 = w.document.getElementById("chb-1").innerHTML;
      ok(/ch-tip/.test(hb2) && !/class="tr-box"/.test(hb2), "没收录的考点提示照常、不显示链接", hb2.slice(0, 120));
    }

    /* 4.3 检验答错补讲区：按 kp 别名匹配出链接 */
    w.eval('teachingProgress["photo:tr1"]={at:1,subject:"高等数学",kp:"等价无穷小替换",source:"photo",id:"tr1",status:"failed",tries:1,cause:"",items:[{kind:"concept",q:"q",options:{A:"1",B:"2"},answer:"A",why:"w",userAnswer:"B",correct:false,at:1}],remedy:{at:1,busyAt:0,itemIdx:0,cause:"",diagnosis:"错在系数",lesson:"补一句",variant:null,error:""},passedAt:0,error:""}');
    const ck = w.eval('checkBlockHTML("photo","tr1")');
    ok(/class="tr-box"/.test(ck) && /BV1CAxaeHEeH\?p=12/.test(ck), "检验答错补讲区有网课链接", ck.slice(-240));
    w.eval('teachingProgress["photo:tr2"]={at:1,subject:"高等数学",kp:"某个没收录的考点",source:"photo",id:"tr2",status:"failed",tries:1,cause:"",items:[{kind:"concept",q:"q",options:{A:"1",B:"2"},answer:"A",why:"w",userAnswer:"B",correct:false,at:1}],remedy:null,passedAt:0,error:""}');
    const ck2 = w.eval('checkBlockHTML("photo","tr2")');
    ok(!/class="tr-box"/.test(ck2), "没收录的考点不显示链接", ck2.slice(-160));

    /* 4.4 拍照详解：按 kp + subject 匹配 */
    w.eval('photoBank.unshift({id:"trp1", question:"求矩阵乘法", basic:["b"], detailed:[], kp:"矩阵乘法", subject:"线性代数", mastery:"", createdAt:Date.now()})');
    w.eval('photoCurId="trp1"; renderPhotoView();');
    const ph = w.document.getElementById("phResult").innerHTML;
    ok(/class="tr-box"/.test(ph) && /BV1d7wAzsE8V\?p=9/.test(ph), "拍照详解按 kp 链到线代 P9", ph.slice(-240));

    /* 4.5 解答题详解：展开后有链接 */
    w.eval('solutionBank.unshift({id:"trs1", question:"求极限", stem:"求极限 $\\\\lim_{x\\\\to 0}\\\\frac{\\\\sin 3x}{\\\\tan 5x}$", parts:[{ask:"求值",answer:"3/5",steps:[{t:"等价替换",b:"sin 3x ~ 3x"}]}], traps:[], subject:"高等数学", atom:"等价无穷小替换", mastery:null, diff:3}); solOpen["trs1"]=true; showView("solution"); solFilterSub="all"; solDueOnly=false; solQuery=""; renderSolutionView();');
    const sol = w.document.getElementById("solList").innerHTML;
    const card = w.document.querySelector('.sol-card[data-id="trs1"]');
    ok(!!card, "解答题卡片渲染出来了");
    const sh = card ? card.innerHTML : sol;
    ok(/class="tr-box"/.test(sh) && /BV1CAxaeHEeH\?p=12/.test(sh), "解答题详解里有网课链接", sh.slice(0, 240));

  } catch (e) {
    fail++;
    console.log("  ✗ 渲染测试异常: " + e.message + "\n" + (e.stack || "").split("\n").slice(1, 3).join("\n"));
  }
  console.log("\n" + (fail === 0 ? "✓ 全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败（通过 " + pass + "）"));
  process.exit(fail === 0 ? 0 : 1);
}, 2300);
