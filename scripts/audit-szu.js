/* 体检：从 bank.json 里找出 SZU 导入的 OCR 碎片题，输出带 id 的清单。
 *
 * 背景（2026-11-29）：81 道「待补答案」里绝大多数不是忘了填，而是**切分就错了**——
 * 题干实际是上一题的解析/答案键/页面抬头。这种题配答案只会把错误答案钉死，
 * 所以先出一份清单，人工或重做切分后再补。
 *
 * 用法：node scripts/audit-szu.js            # 打印摘要
 *       node scripts/audit-szu.js --write    # 顺带写出 _szu_ocr/szu_碎片清单.md
 */
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const out = path.join(ROOT, "..", "_szu_ocr", "szu_碎片清单.md");
const WRITE = process.argv.includes("--write");

const bank = JSON.parse(fs.readFileSync(path.join(ROOT, "bank.json"), "utf8"));

const RULES = [
  [/^【/, "以【开头（解析/考点残片）"],
  [/【\s*(参考答案|对应考点|试题解答)/, "题干含答案键/考点标记"],
  [/(试卷|答卷|姓名|学号|专业班级|第\s*\d+\s*页)/, "题干是页面抬头"],
];
function verdict(q) {
  const s = String(q || "");
  for (const [re, why] of RULES) if (re.test(s)) return why;
  return "";
}
/* 只认 SZU 导入的题（src 以 szu-ocr 开头）；其余题库里出现同样字样要单独看 */
function isSzu(q) { return /^szu-ocr/.test(String((q && q.src) || "")); }

const rows = [];
const others = [];
let totalAll = 0, totalSzu = 0;
Object.keys(bank).forEach(subject => (bank[subject] || []).forEach(cat => (cat.questions || []).forEach(q => {
  totalAll++;
  if (isSzu(q)) totalSzu++;
  const why = verdict(q.q);
  if (!why) return;
  const row = {
    id: q.id || "", subject: subject, cat: cat.name,
    hasAns: !!q.answer, nOpts: Object.keys(q.options || {}).length,
    why: why, q: String(q.q || "").replace(/\s+/g, " ").slice(0, 90)
  };
  (isSzu(q) ? rows : others).push(row);
})));

const byWhy = {};
rows.forEach(r => byWhy[r.why] = (byWhy[r.why] || 0) + 1);

console.log("\n  SZU 碎片题体检");
console.log("  ==================");
console.log("  SZU 题 " + totalSzu + " 条 / 全库 " + totalAll + " 条");
console.log("  疑似碎片（SZU）: " + rows.length + " 条");
Object.keys(byWhy).forEach(k => console.log("    · " + k + "：" + byWhy[k]));
console.log("  其中已有答案: " + rows.filter(r => r.hasAns).length + "（这些答案很可能是错位的）");
console.log("  有选项、会被当成可做题: " + rows.filter(r => r.nOpts > 0).length);
if (others.length) {
  console.log("\n  ⚠ 非 SZU 题库里也有 " + others.length + " 条命中同样规则（多为题干里合法地提到「第 N 页/姓名」等，");
  console.log("    或手写资料里以【】开头的题），本次不列为碎片，仅供留意。前 3 条：");
  others.slice(0, 3).forEach(r => console.log("    " + (r.id || "-") + "  " + r.q.slice(0, 60)));
}

if (WRITE) {
  const lines = [
    "# SZU 导入 · OCR 碎片清单",
    "",
    "> 生成：" + new Date().toISOString().slice(0, 19).replace("T", " ") +
      " · `node scripts/audit-szu.js --write`",
    "> 用途：这些题的**题干本身**就是解析/答案键/页面抬头，是导入时切分错位造成的。",
    "> 处理建议：重做切分（会改题号，需评估已有记录）或逐条人工修题干；**不要**直接补答案。",
    "",
    "共 " + rows.length + " 条，其中 " + rows.filter(r => r.nOpts > 0).length + " 条带选项。",
    "",
    "| # | id | 学科 / 章节 | 有答案 | 判定 | 题干（前 90 字） |",
    "|---|---|---|---|---|---|",
  ];
  rows.forEach((r, i) => {
    lines.push("| " + (i + 1) + " | " + (r.id || "-") + " | " + r.subject + " / " + r.cat +
      " | " + (r.hasAns ? "是" : "否") + " | " + r.why + " | " + r.q.replace(/\|/g, "/") + " |");
  });
  fs.writeFileSync(out, lines.join("\n") + "\n", "utf8");
  console.log("\n  已写出：" + path.relative(ROOT, out));
}
