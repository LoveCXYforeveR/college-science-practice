/* 网课参考（前端 teach_refs.js）回归：
 *   1) 数据边界：201 考点（高数 109 / 线代 28 / 大物 52 / 大化 12）、全部 B 站、bvid/分P 合法、t=0 不编秒
 *   2) 匹配：atom id → 名称/别名精确 → 包含（最长优先，支持 exclude）；学科隔离；未知返回 null
 *   3) 链接与定位：bvid?p= 直达；只有 t>0 才带 &t=；stamp 文案（P12 · 分P标题 / P12 · mm:ss）
 *   4) teachRefHTML：命中才输出一行；未命中返回空串；escape 正常
 *   5) index.html 已引入 teach_refs.js，且页面里提示/补讲调用了 teachRefHTML
 * 跑法：node tests/test-teach-refs.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ROOT = path.resolve(__dirname, "..");
const SRC = fs.readFileSync(path.join(ROOT, "teach_refs.js"), "utf8");
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
let pass = 0, fail = 0;
function ok(c, label, extra) { if (c) { pass++; console.log("  ✓ " + label); } else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); } }
const c = { console, JSON, Object, Array, Number, String, Math, RegExp };
c.escS = s => String(s == null ? "" : s).replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
vm.createContext(c);
vm.runInContext(SRC, c);
const R = c.TEACH_REFS;

console.log("=== 1. 数据边界 ===");
const ids = Object.keys(R);
ok(ids.length === 201, "201 个考点有网课参考", ids.length);
const bySub = {}; let vids = 0; const bad = [];
ids.forEach(id => {
  const e = R[id];
  bySub[e.subject] = (bySub[e.subject] || 0) + 1;
  if (!e.name || !Array.isArray(e.aliases) || e.aliases.length < 2) bad.push(id + " 标签不足");
  if (!e.videos || !e.videos.length) bad.push(id + " 没视频");
  (e.videos || []).forEach((v, i) => {
    vids++;
    if (v.platform !== "bilibili") bad.push(id + "#" + i + " 非 bilibili");
    if (!/^BV[0-9A-Za-z]{9,12}$/.test(v.bvid || "")) bad.push(id + "#" + i + " bvid");
    if (!(v.p >= 1)) bad.push(id + "#" + i + " p");
    if (v.t !== 0) bad.push(id + "#" + i + " t≠0（当前没有人工核对到秒的片段，不编秒）");
    if (!v.title || !v.author || !v.part) bad.push(id + "#" + i + " 缺 title/author/part");
    if (v.verified !== true || v.checkedAt !== "2026-12-20") bad.push(id + "#" + i + " 未标注核对");
    if (!(v.dur > 0)) bad.push(id + "#" + i + " 缺时长");
  });
});
ok(bad.length === 0, "字段齐全 / 均为 B 站 / 无编造秒数", bad.slice(0, 5));
ok(bySub["高等数学"] === 109 && bySub["线性代数"] === 28 && bySub["大学物理"] === 52 && bySub["大学化学"] === 12, "覆盖：高数 109 + 线代 28 + 大物 52 + 大化 12", bySub);
ok(vids >= 201, "视频条目 " + vids + " 条");
ok(c.TEACH_REFS.equiv_inf.videos[0].p === 12 && /\u7b49\u4ef7\u65e0\u7a77\u5c0f/.test(c.TEACH_REFS.equiv_inf.name), "等价无穷小 → P12");
ok(c.TEACH_REFS.def_sub.videos.length === 3, "定积分的换元与分部给 3 段（换元上/下 + 分部）");
ok(c.TEACH_REFS.a2_ci_green.videos[0].p === 94, "格林公式 → P94");
ok(c.TEACH_REFS.eig_diag.videos.map(v => v.p).join(",") === "30,31", "相似对角化 → P30/P31");
ok(c.TEACH_REFS.a2_vec_mixed.videos[0].p === 71 && c.TEACH_REFS.a2_vec_proj.videos[0].p === 72, "高数补齐：混合积 P71 / 投影 P72");
ok(c.TEACH_REFS.a2_se_fourier.videos[0].bvid === "BV1Mq4y117JJ" && c.TEACH_REFS.a2_se_fourier.videos[0].p === 1, "傅里叶级数 → 第140讲 P1");
ok(c.TEACH_REFS.space_transform.videos[0].p === 39 && c.TEACH_REFS.space_transform.videos[0].title.indexOf("线性代数") >= 0, "线性变换 → 线代 P39");
ok(c.TEACH_REFS.new_fma.videos[0].bvid === "BV16t411u7p2" && c.TEACH_REFS.new_fma.videos[0].p === 9, "大物：牛顿第二定律 → 同济大物 P9");
ok(c.TEACH_REFS.th_entropy.videos[0].bvid === "BV16t411u7p2" && c.TEACH_REFS.th_entropy.videos.length === 2, "大物：熵与熵增 → P73/P74");
ok(c.TEACH_REFS.chem_acid.videos[0].bvid === "BV19DN16YEt1" && c.TEACH_REFS.chem_acid.videos[0].p === 13, "大化：酸碱电离与 pH → 天大无机化学 P13");
ok(c.TEACH_REFS.chem_coord.videos[0].bvid === "BV19DN16YEt1" && c.TEACH_REFS.chem_coord.videos[0].p === 45, "大化：配合物 → P45");
ok(!c.TEACH_REFS.general, "general 是兜底类不映射网课（不硬凑）");

console.log("\n=== 2. 匹配 ===");
const m = (a, k, s) => c.teachRefOf(a, k, s);
ok(m("equiv_inf", "", "")[0] === "equiv_inf", "atom id 精确命中");
ok(m("", "等价无穷小替换", "")[0] === "equiv_inf", "中文名命中");
ok(m("", "这道题用等价无穷小代换更快", "")[0] === "equiv_inf", "自由文本含别名命中");
ok(m("", "等价无穷小替换", "线性代数") === null, "学科不符不命中");
ok(m("", "傅里叶级数", "高等数学")[0] === "a2_se_fourier", "傅里叶级数命中 a2_se_fourier（第140讲）");
ok(m("", "量子力学", "高等数学") === null && m("", "量子力学", "大学物理") === null, "未收录（量子力学）不命中，不编");
ok(m("", "牛顿第二定律", "大学物理")[0] === "new_fma" && m("", "牛顿第二定律", "高等数学") === null, "大物考点按学科命中、不串科");
ok(m("", "酸碱电离与pH", "大学化学")[0] === "chem_acid", "大化考点名称命中");
ok(m("", "配合物", "大学化学")[0] === "chem_coord" && m("", "配合物", "高等数学") === null, "大化别名命中且学科隔离");
ok(m("", "泰勒公式", "高等数学")[0] === "mvt_concept" && m("", "泰勒公式", "高等数学")[1].videos[0].p === 31, "泰勒公式命中 mvt_concept（P31 泰勒公式）");
ok(m("", "函数的幂级数展开", "高等数学")[0] === "a2_se_taylor", "幂级数展开命中 a2_se_taylor");
ok(m("", "洛必达法则", "高等数学")[0] === "lhopital", "洛必达命中");
ok(m("", "行列式的计算（对角线 / 降阶）", "")[0] === "det_calc", "lessons 全名命中行列式计算");
ok(m("", "多元函数的极值", "高等数学") === null, "多元极值不被一元极值抢走（exclude / 无包含）");
ok(m("a2_mv_extremum", "", "")[0] === "a2_mv_extremum", "atom id 直达多元极值");
ok(m("", "", "") === null && m(null, null, null) === null, "空值不崩返回 null");

console.log("\n=== 3. 链接与定位 ===");
ok(c.teachVideoUrl({ bvid: "BV1CAxaeHEeH", p: 12, t: 0 }) === "https://www.bilibili.com/video/BV1CAxaeHEeH?p=12", "分 P 直达链接");
ok(c.teachVideoUrl({ bvid: "BV1CAxaeHEeH", p: 12, t: 754 }) === "https://www.bilibili.com/video/BV1CAxaeHEeH?p=12&t=754", "有核对过的 t 才带 &t=");
ok(c.teachVideoUrl({}) === "" && c.teachVideoUrl(null) === "", "无 bvid 返回空");
ok(c.teachFmtTime(65) === "01:05" && c.teachFmtTime(754) === "12:34", "mm:ss 格式");
ok(c.teachStamp({ p: 12, t: 0, part: "11 无穷小的比较 等价无穷小替换" }) === "P12 · 11 无穷小的比较 等价无穷小替换", "没秒时显示「P12 · 分P标题」");
ok(c.teachStamp({ p: 12, t: 754, part: "x" }) === "P12 · 12:34", "有秒时显示「P12 · 12:34」");

console.log("\n=== 4. teachRefHTML ===");
const h1 = c.teachRefHTML("equiv_inf", "", "高等数学");
ok(/class="teach-ref"/.test(h1) && /https:\/\/www\.bilibili\.com\/video\/BV1CAxaeHEeH\?p=12/.test(h1) && /target="_blank"/.test(h1), "命中：输出一行带 B 站外链的 HTML");
ok(/约 \d+ 分钟/.test(h1), "带分P时长（约 N 分钟）");
ok(c.teachRefHTML("", "量子力学", "高等数学") === "", "未命中：返回空串（界面不留空行）");
ok(c.teachRefHTML("a2_ci_arc", "", "") .indexOf("P92") >= 0, "高数下考点也能命中（对弧长曲线积分 → P92）");
ok(/BV16t411u7p2\?p=13/.test(c.teachRefHTML("imp_theorem", "", "大学物理")), "大物考点输出 B 站指针（动量定理 → 同济大物 P13）");
ok(/BV19DN16YEt1\?p=34/.test(c.teachRefHTML("chem_bond", "", "大学化学")), "大化考点输出 B 站指针（化学键 → 天大无机化学 P34）");
ok(/BV1Mq4y117JJ\?p=1/.test(c.teachRefHTML("", "傅里叶级数", "高等数学")), "傅里叶级数输出第140讲链接");

console.log("\n=== 5. 页面接线 ===");
ok(html.indexOf('<script src="teach_refs.js"></script>') >= 0, "index.html 已引入 teach_refs.js");
ok((html.match(/teachRefHTML\(/g) || []).length >= 4, "提示卡/补讲/展开解答处调用了 teachRefHTML", (html.match(/teachRefHTML\(/g) || []).length);

console.log("\n" + (fail ? "✗ 有 " + fail + " 项失败（通过 " + pass + "）" : "✓ 全部通过（通过 " + pass + " 项）"));
process.exitCode = fail ? 1 : 0;
