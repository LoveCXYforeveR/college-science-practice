/* 把 bank.js + bank_extra.js 合成一份 bank.json。
 *
 * 为什么要这一步：3MB 的 JS 对象字面量在手机上解析要好几秒，会堵死主线程
 * 触发「应用无响应」。JSON.parse 是原生实现，同样的数据快一个数量级
 * （实测 20–50ms）。
 *
 * 页面优先读 bank.json，读不到才回落到 bank.js。单文件版走回落路径。
 *
 * 用法：node scripts/build-bank-json.js
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const QIDS = require("./lib/question-ids.js");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "bank.json");

const ctx = { console: console };
ctx.window = ctx;              // bank.js 里可能引用 window
vm.createContext(ctx);

const sources = ["bank.js", "bank_extra.js", "bank_extra_pack.js", "bank_extra_szu.js", "bank_extra_a2.js"];
sources.forEach(function (f) {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) {
    if (f === "bank_extra_szu.js") { console.log("  （可选源 " + f + " 不存在，跳过）"); return; }
    console.error("缺少 " + f);
    process.exit(1);
  }
  vm.runInContext(fs.readFileSync(p, "utf8"), ctx, { filename: f });
});

/* 内容包里的修正（按 id 改 options.C / explanation），build 时应用一次；
 * 必须与 bank_extra_pack.js 同源、同批次。 */
const fixesPath = path.join(ROOT, "bank_fixes.js");
if (fs.existsSync(fixesPath)) {
  vm.runInContext(fs.readFileSync(fixesPath, "utf8"), ctx, { filename: "bank_fixes.js" });
}

const BANK = ctx.BANK;
if (!BANK || typeof BANK !== "object") {
  console.error("没有拿到 BANK，生成失败");
  process.exit(1);
}

/* bank_extra.js 只是定义 BANK_EXTRA，并不会自己并进 BANK。
 * 以前这里只 vm 加载不合并，导致那 21 道补充题只存在于兜底路径（bank.js + bank_extra.js），
 * 正常走 bank.json 的用户永远看不到——线上首页比分发出去的数据少 21 题。
 * 合并规则只有一份：scripts/lib/bank-count.js 的 mergeExtra。
 */
const { mergeExtra } = require("./lib/bank-count.js");
let extraQ = 0, szuQ = 0;
if (ctx.BANK_EXTRA) {
  Object.keys(ctx.BANK_EXTRA).forEach(s => (ctx.BANK_EXTRA[s] || []).forEach(c => {
    extraQ += (c.questions || []).length;
  }));
}
if (ctx.BANK_EXTRA_PACK) {
  Object.keys(ctx.BANK_EXTRA_PACK).forEach(s => (ctx.BANK_EXTRA_PACK[s] || []).forEach(c => {
    extraQ += (c.questions || []).length;
  }));
}
if (ctx.BANK_EXTRA_SZU) {
  Object.keys(ctx.BANK_EXTRA_SZU).forEach(s => (ctx.BANK_EXTRA_SZU[s] || []).forEach(c => {
    szuQ += (c.questions || []).length;
  }));
}
let a2Q = 0;
if (ctx.BANK_EXTRA_A2) {
  Object.keys(ctx.BANK_EXTRA_A2).forEach(s => (ctx.BANK_EXTRA_A2[s] || []).forEach(c => {
    a2Q += (c.questions || []).length;
  }));
}
let MERGED = mergeExtra(BANK, ctx.BANK_EXTRA || null);
if (ctx.BANK_EXTRA_PACK) MERGED = mergeExtra(MERGED, ctx.BANK_EXTRA_PACK);
if (ctx.BANK_EXTRA_SZU) MERGED = mergeExtra(MERGED, ctx.BANK_EXTRA_SZU);
if (ctx.BANK_EXTRA_A2) MERGED = mergeExtra(MERGED, ctx.BANK_EXTRA_A2);

/* 题目稳定 ID：在这里统一补齐，规则只有一份（scripts/lib/question-ids.js）。
 * 运行时 buildBankPapers() 另有兜底，因为单文件版内联的是 bank.js 而不是本文件产物。 */
const ids = QIDS.normalizeBank(MERGED);

/* 应用内容包修正（T1 选项修正 + T4 解析扩写）。必须在 normalizeBank 之后，
 * 因为 fixes 按 id 定位，而 id 是 normalizeBank 才补齐的。不改答案、不改题面。 */
if (Array.isArray(ctx.BANK_FIXES) && ctx.BANK_FIXES.length) {
  const fixById = {};
  ctx.BANK_FIXES.forEach(f => { fixById[f.id] = f; });
  let applied = 0;
  Object.keys(MERGED).forEach(s => (MERGED[s] || []).forEach(c => (c.questions || []).forEach(q => {
    const f = fixById[q.id];
    if (!f) return;
    if (f.field === "options.C") { if (q.options) q.options.C = f.value; }
    else if (f.field === "explanation") { q.explanation = f.value; }
    else if (f.field === "q") { q.q = f.value; }
    applied++;
  })));
  console.log("  应用 fixes: " + applied + " / " + ctx.BANK_FIXES.length + " 条");
}
/* OCR 碎片题只标记、不删除：题号是 answerLog / reviewSchedule / masteryData
 * 的锚，物理删题会让几年积累的作答记录串到别的题上。
 * 清单来自 _szu_ocr/szu_碎片清单.md（44 条，其中 42 条在 bank.json 内）。
 * 标记后两侧统一按 disabled 字段过滤：本页 buildBankPapers + scripts/lib/bank-count.js。 */
const disabledPath = path.join(ROOT, "bank_disabled.json");
if (fs.existsSync(disabledPath)) {
  const disabled = JSON.parse(fs.readFileSync(disabledPath, "utf8"));
  const idSet = new Set(Array.isArray(disabled) ? disabled : (disabled.ids || []));
  let marked = 0;
  Object.keys(MERGED).forEach(s => (MERGED[s] || []).forEach(c => (c.questions || []).forEach(q => {
    if (q && idSet.has(q.id)) { q.disabled = true; marked++; }
  })));
  console.log("  标记 disabled（OCR 碎片）: " + marked + " / " + idSet.size + " 条");
}
if (ids.conflicts.length) {
  console.error("题目 ID 冲突（" + ids.conflicts.length + " 处）：");
  ids.conflicts.slice(0, 10).forEach(function (c) {
    console.error("  " + c.subject + "/" + c.paper + "  " + c.id + "  位置 " + c.at.join(" & "));
  });
  process.exit(1);
}

let questions = 0, categories = 0;
Object.keys(MERGED).forEach(function (subject) {
  (MERGED[subject] || []).forEach(function (cat) {
    categories++;
    questions += (cat.questions || []).length;
  });
});

const json = JSON.stringify(MERGED);
fs.writeFileSync(OUT, json, "utf8");

const mb = (n) => (n / 1048576).toFixed(2) + "MB";
console.log("bank.json 已生成");
console.log("  学科 " + Object.keys(MERGED).length +
            " / 分类 " + categories + " / 题目 " + questions +
            "（其中 bank_extra 并入 " + extraQ + " 道，SZU 导入 " + szuQ + " 道，高数A(2) 并入 " + a2Q + " 道）");
console.log("  题目 ID：补写 " + ids.added + " / 已有 " + (questions - ids.added) +
            " / 冲突 " + ids.conflicts.length);
console.log("  体积 " + mb(fs.statSync(OUT).size) +
            "（源 bank.js " + mb(fs.statSync(path.join(ROOT, "bank.js")).size) + "）");
