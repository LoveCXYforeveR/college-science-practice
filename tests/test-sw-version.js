/* SW 缓存版本纳入统一校验：四条规则各自必须能单独触发。
 *
 * 为什么单独测这一组：CACHE 版本是「改了文件但用户拿不到新版」的唯一闸门，
 * 闸门坏了没有任何现象——页面照常打开，只是永远是旧的。
 * 这类静默失效只能靠断言锁住，靠肉眼看不出来。
 */
"use strict";
const fs = require("fs");
const path = require("path");
const os = require("os");

const SRC = path.resolve(__dirname, "..");
const { collect } = require(path.join(SRC, "scripts", "validate.js"));

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "zp-sw-"));
const ROOT = path.join(TMP, "repo");

const FILES = ["release.json", "version.json", "update.js", "index.html",
               "bank.json", "solutions_papers.js"];
const SUB = ["scripts/validate.config.json", "scripts/lib/question-ids.js"];

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + extra : "")); }
}

/* 夹具只建一次：bank.json 有 2.8MB，每个用例重建太慢 */
function build() {
  fs.rmSync(ROOT, { recursive: true, force: true });
  fs.mkdirSync(path.join(ROOT, "scripts", "lib"), { recursive: true });
  FILES.forEach(f => fs.copyFileSync(path.join(SRC, f), path.join(ROOT, f)));
  SUB.forEach(f => fs.copyFileSync(path.join(SRC, f), path.join(ROOT, f)));
}
build();

function setSw(cache, assets) {
  const list = assets || ["./", "./index.html", "./bank.json"];
  fs.writeFileSync(path.join(ROOT, "sw.js"),
    'const CACHE = "' + cache + '";\nconst ASSETS = [' +
    list.map(x => '"' + x + '"').join(", ") + '];\n');
}
function setVerSw(sw) {
  const p = path.join(ROOT, "version.json");
  const d = JSON.parse(fs.readFileSync(p, "utf8"));
  if (sw === null) delete d.sw; else d.sw = sw;
  fs.writeFileSync(p, JSON.stringify(d, null, 2) + "\n");
}
function setReport(obj) {
  const p = path.join(ROOT, "validation-report.json");
  if (obj === null) { fs.rmSync(p, { force: true }); return; }
  fs.writeFileSync(p, JSON.stringify(obj, null, 2) + "\n");
}
function rules(r) { return r.issues.map(x => x.rule); }
function has(r, rule) { return rules(r).includes(rule); }
function sevOf(r, rule) {
  const x = r.issues.find(i => i.rule === rule);
  return x ? x.severity : null;
}

/* ---------------- 1. CACHE 名格式 ---------------- */
console.log("\n=== CACHE 名格式 ===");
{
  setSw("sd-math-pwa-v44"); setVerSw("sd-math-pwa-v44"); setReport(null);
  let r = collect(ROOT, {});
  ok(!has(r, "sw.cache"), "正常名字不报错", rules(r).join(","));

  /* 改项目名不该引起误报：真正要抓的是「末尾没有 -v 数字」 */
  setSw("zuopin-pwa-v45"); setVerSw("zuopin-pwa-v45");
  r = collect(ROOT, {});
  ok(!has(r, "sw.cache"), "换项目名（zuopin-pwa-v45）不误报");

  setSw("v44"); setVerSw("v44");
  r = collect(ROOT, {});
  ok(has(r, "sw.cache") && sevOf(r, "sw.cache") === "error",
     "只有 v44、没有名字 → 报错");

  setSw("sd-math-pwa"); setVerSw("sd-math-pwa");
  r = collect(ROOT, {});
  ok(has(r, "sw.cache"), "缺 -v 数字 → 报错");
}

/* ---------------- 2. ASSETS 文件存在性 ---------------- */
console.log("\n=== 预缓存清单存在性 ===");
{
  setSw("sd-math-pwa-v44", ["./", "./index.html", "./bank.json"]);
  setVerSw("sd-math-pwa-v44"); setReport(null);
  let r = collect(ROOT, {});
  ok(!has(r, "sw.assets"), "文件都在 → 不报错");

  setSw("sd-math-pwa-v44", ["./", "./index.html", "./not-exist.js"]);
  r = collect(ROOT, {});
  ok(has(r, "sw.assets") && sevOf(r, "sw.assets") === "error",
     "引用了不存在的文件 → 报错");
}

/* ---------------- 3. version.json 与 sw.js 同步 ---------------- */
console.log("\n=== 清单记录的 SW 版本 ===");
{
  setSw("sd-math-pwa-v44"); setVerSw("sd-math-pwa-v44"); setReport(null);
  let r = collect(ROOT, {});
  ok(!has(r, "sw.versionSync"), "两处一致 → 不报错");

  setVerSw("sd-math-pwa-v43");
  r = collect(ROOT, {});
  ok(has(r, "sw.versionSync") && sevOf(r, "sw.versionSync") === "info",
     "清单是上一版 v43 → 只记录，不拦发布（收尾会回写）");

  setVerSw(null);
  r = collect(ROOT, {});
  ok(!has(r, "sw.versionSync"), "清单没有 sw 字段 → 不误报（老清单兼容）");
}

/* ---------------- 4. 资源变了但版本没 bump ---------------- */
console.log("\n=== 资源指纹漂移（staleCache） ===");
{
  /* 先建一份「上一版报告」：生效的 CACHE 和当前一样，但资源指纹是旧的。
     这正是「改了文件忘了 bump」的真实现场。 */
  setSw("sd-math-pwa-v44"); setVerSw("sd-math-pwa-v44");
  setReport({
    generatedAt: new Date().toISOString(),
    swCache: "sd-math-pwa-v44",
    stats: { swCache: "sd-math-pwa-v44", swAssetsHash: "deadbeef" }
  });
  let r = collect(ROOT, {});
  ok(has(r, "sw.staleCache") && sevOf(r, "sw.staleCache") === "warn",
     "指纹不同且版本没变 → 警告（用户会一直拿旧文件）");

  /* 同指纹 = 没改过资源，不该报 */
  setReport({
    generatedAt: new Date().toISOString(),
    swCache: "sd-math-pwa-v44",
    stats: { swCache: "sd-math-pwa-v44", swAssetsHash: r.stats.swAssetsHash }
  });
  r = collect(ROOT, {});
  ok(!has(r, "sw.staleCache"), "指纹相同 → 不报错");

  /* 上一版是 v44、本版 bump 到 v45 = 正确操作，不该报 */
  setReport({
    generatedAt: new Date().toISOString(),
    swCache: "sd-math-pwa-v44",
    stats: { swCache: "sd-math-pwa-v44", swAssetsHash: "deadbeef" }
  });
  setSw("sd-math-pwa-v45"); setVerSw("sd-math-pwa-v45");
  r = collect(ROOT, {});
  ok(!has(r, "sw.staleCache"), "资源变了但版本已 bump → 不报错");
}

/* ---------------- 5. 报告新鲜度 ---------------- */
console.log("\n=== 报告新鲜度 ===");
{
  setSw("sd-math-pwa-v44"); setVerSw("sd-math-pwa-v44");
  const old = new Date(Date.now() - 45 * 86400000).toISOString();
  setReport({ generatedAt: old, stats: { swAssetsHash: "deadbeef" } });
  const r = collect(ROOT, {});
  ok(has(r, "report.freshness"), "报告超过 30 天 → 提醒刷新");

  setReport({ generatedAt: new Date().toISOString(), stats: { swAssetsHash: "deadbeef" } });
  const r2 = collect(ROOT, {});
  ok(!has(r2, "report.freshness") && r2.stats.reportAgeDays === 0,
     "今天的报告 → 不报错，天数记 0");
}

fs.rmSync(TMP, { recursive: true, force: true });
console.log("\n" + (fail ? "✗ 有 " + fail + " 项失败" : "✓ 全部通过（通过 " + pass + " 项）") + "\n");
process.exitCode = fail ? 1 : 0;
