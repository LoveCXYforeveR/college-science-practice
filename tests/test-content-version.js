/* 「题库改了但 content 版本没 bump」必须被抓住。
 *
 * 这是本项目最危险的一类失败：清单照发、请求照发、日志全绿，
 * 用户那边却永远是旧题库。没有任何现象，只能靠指纹比对发现。
 *
 * 判据：上一版报告的 bankHash 变了，而 release.json 的 content 版本没动。
 * 反过来，版本 bump 了就不该报——不然又是「报警器叫假警」。
 */
"use strict";
const fs = require("fs");
const path = require("path");
const os = require("os");

const SRC = path.resolve(__dirname, "..");
const { collect } = require(path.join(SRC, "scripts", "validate.js"));

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "zp-content-"));
const ROOT = path.join(TMP, "repo");

const FILES = ["release.json", "version.json", "update.js", "index.html",
               "solutions_papers.js"];
const SUB = ["scripts/validate.config.json", "scripts/lib/question-ids.js"];

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); }
}

/* 小题库夹具：真 bank.json 有 2.6MB，每个用例重读太慢 */
const BANK = {
  "高等数学": [
    { id: "gs_limit", name: "极限", questions: [
      { id: "gs_limit_q1", type: "single", q: "第一题的题干内容够长了吧", options: { A: "甲", B: "乙", C: "丙", D: "丁" }, answer: "A", explanation: "略" },
      { id: "gs_limit_q2", type: "single", q: "第二题的题干内容也够长了", options: { A: "甲", B: "乙", C: "丙", D: "丁" }, answer: "B", explanation: "略" }
    ]}
  ]
};

function build(bankObj) {
  fs.rmSync(ROOT, { recursive: true, force: true });
  fs.mkdirSync(path.join(ROOT, "scripts", "lib"), { recursive: true });
  FILES.forEach(f => fs.copyFileSync(path.join(SRC, f), path.join(ROOT, f)));
  SUB.forEach(f => fs.copyFileSync(path.join(SRC, f), path.join(ROOT, f)));
  fs.writeFileSync(path.join(ROOT, "bank.json"), JSON.stringify(bankObj || BANK), "utf8");
  fs.writeFileSync(path.join(ROOT, "sw.js"),
    'const CACHE = "sd-math-pwa-v1";\nconst ASSETS = ["./", "./index.html", "./bank.json"];\n');
  /* 夹具的 version.json 要和夹具的 sw.js 对齐 */
  const vp = path.join(ROOT, "version.json");
  const vd = JSON.parse(fs.readFileSync(vp, "utf8"));
  vd.sw = "sd-math-pwa-v1";
  fs.writeFileSync(vp, JSON.stringify(vd, null, 2) + "\n");
}

function setContent(ver) {
  const p = path.join(ROOT, "release.json");
  const d = JSON.parse(fs.readFileSync(p, "utf8"));
  d.content = ver;
  fs.writeFileSync(p, JSON.stringify(d, null, 2) + "\n");
}
function setReport(obj) {
  const p = path.join(ROOT, "validation-report.json");
  if (obj === null) { fs.rmSync(p, { force: true }); return; }
  fs.writeFileSync(p, JSON.stringify(obj, null, 2) + "\n");
}
function has(r, rule) { return r.issues.some(x => x.rule === rule); }
function sevOf(r, rule) {
  const x = r.issues.find(i => i.rule === rule);
  return x ? x.severity : null;
}

/* ---------------- 1. 没有上一版报告 ---------------- */
console.log("\n=== 首次发布（无历史报告） ===");
{
  build();
  setContent("2026.11.11-1200");
  setReport(null);
  const r = collect(ROOT, {});
  ok(!has(r, "content.stale"), "没得比就不报，不制造假警");
  ok(typeof r.stats.bankHash === "string" && r.stats.bankHash.length === 8,
     "报告里记了 8 位内容指纹", r.stats.bankHash);
}

/* ---------------- 2. 内容变了、版本没变 → 必须报 ---------------- */
console.log("\n=== 改了题但没改 content 版本 ===");
{
  build();
  setContent("2026.11.11-1200");
  const first = collect(ROOT, {});
  setReport({
    generatedAt: new Date().toISOString(),
    contentVersion: "2026.11.11-1200",
    stats: { bankHash: first.stats.bankHash }
  });

  /* 同一份内容 → 不该报 */
  let r = collect(ROOT, {});
  ok(!has(r, "content.stale"), "内容没动 → 不报");

  /* 加一道题，版本号不动 → 必须报 */
  const grown = JSON.parse(JSON.stringify(BANK));
  grown["高等数学"][0].questions.push({
    id: "gs_limit_q3", type: "single", q: "第三题是新加进来的内容",
    options: { A: "甲", B: "乙", C: "丙", D: "丁" }, answer: "C", explanation: "略"
  });
  build(grown);
  setContent("2026.11.11-1200");
  setReport({
    generatedAt: new Date().toISOString(),
    contentVersion: "2026.11.11-1200",
    stats: { bankHash: first.stats.bankHash }
  });
  r = collect(ROOT, {});
  ok(has(r, "content.stale"), "内容变了、版本没变 → 报警");
  ok(sevOf(r, "content.stale") === "warn", "级别是 warn（不阻塞正常发布）");
  const msg = (r.issues.find(i => i.rule === "content.stale") || {}).detail || "";
  ok(/2026\.11\.11-1200/.test(msg), "提示里写清是哪个版本没动", msg);
}

/* ---------------- 3. 内容变了、版本也 bump 了 → 不该报 ---------------- */
console.log("\n=== 改了题也 bump 了版本（正确操作） ===");
{
  build();
  setContent("2026.11.11-1200");
  const first = collect(ROOT, {});
  const grown = JSON.parse(JSON.stringify(BANK));
  grown["高等数学"][0].questions.push({
    id: "gs_limit_q9", type: "single", q: "这是另一道新增题目内容",
    options: { A: "甲", B: "乙", C: "丙", D: "丁" }, answer: "D", explanation: "略"
  });
  build(grown);
  setContent("2026.11.11-1500");        /* 版本跟着走了 */
  setReport({
    generatedAt: new Date().toISOString(),
    contentVersion: "2026.11.11-1200",
    stats: { bankHash: first.stats.bankHash }
  });
  const r = collect(ROOT, {});
  ok(!has(r, "content.stale"), "版本已 bump → 不报（不误伤正确流程）");
}

/* ---------------- 4. 上一版报告没有指纹（老报告） ---------------- */
console.log("\n=== 老报告没有指纹字段 ===");
{
  build();
  setContent("2026.11.11-1200");
  setReport({
    generatedAt: new Date().toISOString(),
    contentVersion: "2026.11.11-1200",
    stats: {}                                   /* 升级前生成的报告没有 bankHash */
  });
  const r = collect(ROOT, {});
  ok(!has(r, "content.stale"), "缺字段时跳过检查，不炸也不误报");
  ok(typeof r.stats.bankHash === "string", "本次照样把指纹写进报告，下一版就有得比了");
}

fs.rmSync(TMP, { recursive: true, force: true });
console.log("\n" + (fail ? "✗ 有 " + fail + " 项失败" : "✓ 全部通过（通过 " + pass + " 项）") + "\n");
process.exitCode = fail ? 1 : 0;
