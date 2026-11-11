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

const sources = ["bank.js", "bank_extra.js"];
sources.forEach(function (f) {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) {
    console.error("缺少 " + f);
    process.exit(1);
  }
  vm.runInContext(fs.readFileSync(p, "utf8"), ctx, { filename: f });
});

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
let extraQ = 0;
if (ctx.BANK_EXTRA) {
  Object.keys(ctx.BANK_EXTRA).forEach(s => (ctx.BANK_EXTRA[s] || []).forEach(c => {
    extraQ += (c.questions || []).length;
  }));
}
const MERGED = mergeExtra(BANK, ctx.BANK_EXTRA || null);

/* 题目稳定 ID：在这里统一补齐，规则只有一份（scripts/lib/question-ids.js）。
 * 运行时 buildBankPapers() 另有兜底，因为单文件版内联的是 bank.js 而不是本文件产物。 */
const ids = QIDS.normalizeBank(MERGED);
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
            "（其中 bank_extra 并入 " + extraQ + " 道）");
console.log("  题目 ID：补写 " + ids.added + " / 已有 " + (questions - ids.added) +
            " / 冲突 " + ids.conflicts.length);
console.log("  体积 " + mb(fs.statSync(OUT).size) +
            "（源 bank.js " + mb(fs.statSync(path.join(ROOT, "bank.js")).size) + "）");
