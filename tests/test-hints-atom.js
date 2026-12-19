/* 考点级提示模板回归（B1 内容层 + C3 线代/大物/大化补充 + 高数A(2) 补充）。
 * 检查的是「结构 + 质量门槛」，不是逐字比对文案：
 *   - 高数 110（A(1) 60 + A(2) 50）+ 线代 28 + 大物 52 + 大化 12 共 202 个考点全覆盖，无多无缺
 *   - 每个考点 L1/L2/L3 齐全、不空、不重复
 *   - L1 不泄露答案、L3 不给完整解法（长度上限）
 *   - 不出现「想想这个考点」这类空话
 *   - 通过真实 hintContent 取到模板（不是兜底话术）
 * 跑法：node tests/test-hints-atom.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const ROOT = path.resolve(__dirname, "..");
let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); }
}

/* 独立上下文里加载 knowledge.js 与 hints_by_atom.js */
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "knowledge.js"), "utf8") + ";this.KB=ATOM_KB;", ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "hints_by_atom.js"), "utf8") + ";this.H=HINTS_BY_ATOM;", ctx);
const KB = ctx.KB, H = ctx.H;

const gsIds = Object.keys(KB).filter(k => KB[k].subject === "高等数学");
const laIds = Object.keys(KB).filter(k => KB[k].subject === "线性代数");
const phyIds = Object.keys(KB).filter(k => KB[k].subject === "大学物理");
const chemIds = Object.keys(KB).filter(k => KB[k].subject === "大学化学");
const coveredIds = gsIds.concat(laIds, phyIds, chemIds);

console.log("\n=== 1. 覆盖完整性 ===");
{
  ok(typeof H === "object" && H, "HINTS_BY_ATOM 有定义");
  const a2Ids = Object.keys(KB).filter(k => /^a2_/.test(k));
  ok(gsIds.length === 110, "高数考点共 110 个（A1 60 + A2 50）", gsIds.length);
  ok(a2Ids.length === 50, "高数A(2) 考点共 50 个", a2Ids.length);
  ok(laIds.length === 28, "线代考点共 28 个", laIds.length);
  ok(phyIds.length === 52, "大物考点共 52 个", phyIds.length);
  ok(chemIds.length === 12, "大化考点共 12 个", chemIds.length);
  const missing = coveredIds.filter(id => !H[id]);
  ok(missing.length === 0, "四科都没有缺模板的考点", missing);
  const extra = Object.keys(H).filter(id => coveredIds.indexOf(id) < 0);
  ok(extra.length === 0, "没有多余的键", extra);
  ok(Object.keys(H).length === 202, "HINTS_BY_ATOM 共 202 个考点", Object.keys(H).length);
}

console.log("\n=== 2. 三级齐全、非空、不重复 ===");
{
  const bad = [], dup = [];
  Object.keys(H).forEach(id => {
    [1, 2, 3].forEach(lv => {
      const s = H[id][lv];
      if (typeof s !== "string" || s.trim().length < 12) bad.push(id + " L" + lv);
    });
    if (H[id][1] === H[id][2] || H[id][2] === H[id][3] || H[id][1] === H[id][3]) dup.push(id);
  });
  ok(bad.length === 0, "每条都够长（>=12 字）", bad);
  ok(dup.length === 0, "同考点三级文案不重复", dup);
}

console.log("\n=== 3. 质量红线：不空话、不泄露、不给完整解法 ===");
{
  const emptyPattern = /^(想想这个考点|先别算。?$|认真读题|仔细看题|多想想)/;
  const emptyHits = [], leakHits = [], longHits = [];
  Object.keys(H).forEach(id => {
    const t = H[id];
    [1, 2, 3].forEach(lv => {
      if (emptyPattern.test(t[lv])) emptyHits.push(id + " L" + lv);
    });
    /* L1 只指方向，不该出现「答案是」「等于某数」这类 */
    if (/答案是|应当选|正确答案/.test(t[1])) leakHits.push(id + " L1");
    /* L3 只给第一步，超过 120 字大概率变成完整解法 */
    if (t[3].length > 120) longHits.push(id + " L3(" + t[3].length + "字)");
  });
  ok(emptyHits.length === 0, "没有空话套话", emptyHits);
  ok(leakHits.length === 0, "L1 不泄露答案", leakHits);
  ok(longHits.length === 0, "L3 没膨胀成完整解法（<=120字）", longHits);
}

console.log("\n=== 4. 三级职责分明（L1 方向 / L2 知识 / L3 动作）===");
{
  /* L2 应该是在陈述「通用知识」：要么有列举结构（分号/顿号/数字），要么足够具体（够长）。
     L3 应该是在给「动作」：必须含动词。
     不用窄关键词硬匹配——那会把「要盯四类限制」这种正常表述误判成不合格。 */
  let l2Weak = [], l3Weak = [];
  const hasEnum = /[；;、]|\d/;
  const kw3 = /先|再|把|找|写|求|算|设|代|判|看|圈|拆|移|列|分析/;
  Object.keys(H).forEach(id => {
    const l2 = H[id][2];
    if (!hasEnum.test(l2) && l2.length < 25) l2Weak.push(id);
    if (!kw3.test(H[id][3])) l3Weak.push(id);
  });
  ok(l2Weak.length === 0, "L2 都在讲具体知识（有列举或足够具体）", l2Weak);
  ok(l3Weak.length === 0, "L3 都在给动作（含动词）", l3Weak);
}

console.log("\n=== 5. 长度分布合理（刚好够用，不是长篇） ===");
{
  const lens = [];
  Object.keys(H).forEach(id => [1, 2, 3].forEach(lv => lens.push(H[id][lv].length)));
  const avg = Math.round(lens.reduce((a, b) => a + b, 0) / lens.length);
  ok(Math.min(...lens) >= 12, "最短 >= 12 字", Math.min(...lens));
  ok(Math.max(...lens) <= 120, "最长 <= 120 字", Math.max(...lens));
  ok(avg >= 20 && avg <= 60, "平均在 20-60 字之间（够具体又不啰嗦）", avg);
}

console.log("\n=== 6. 真实 hintContent 命中（不退化成兜底话术） ===");
{
  const { JSDOM } = require("jsdom");
  let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  ["papers_core.js", "papers_extra.js", "knowledge.js", "prereq.js",
   "practice.js", "solutions.js", "hints_by_atom.js"].forEach(f => {
    const p = path.join(ROOT, f);
    if (!fs.existsSync(p)) return;
    html = html.replace('<script src="' + f + '"></script>', "<script>" + fs.readFileSync(p, "utf8") + "</script>");
  });
  const dom = new JSDOM(html, {
    runScripts: "dangerously", url: "http://localhost:8080/", pretendToBeVisual: true,
    beforeParse(w) {
      w.scrollTo = () => {}; w.requestAnimationFrame = cb => { cb(0); return 0; };
      if (!w.matchMedia) w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    }
  });
  const w = dom.window;
  setTimeout(() => {
    try {
      let mismatch = 0;
      Object.keys(H).forEach(id => {
        [1, 2, 3].forEach(lv => {
          const got = w.eval("hintContent({}, " + JSON.stringify(id) + ", " + lv + ")");
          if (got !== H[id][lv]) mismatch++;
        });
      });
      ok(mismatch === 0, "202考点×3级 全部通过 hintContent 命中模板", mismatch);
      /* 兜底话术不应再出现 */
      const fallback = w.eval('hintContent({}, "domain", 1)');
      ok(!/^先别算。看题目问什么/.test(fallback) || fallback === H.domain[1],
         "有模板时不再返回通用兜底话术", fallback.slice(0, 20));
    } catch (e) {
      fail++; console.log("  ✗ 运行异常: " + e.message);
    }
    console.log("\n" + (fail === 0 ? "✓ 全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败"));
    process.exit(fail === 0 ? 0 : 1);
  }, 2000);
}
