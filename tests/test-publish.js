/* 发布门禁回归：校验不过绝不写 version.json。
 * 元测试思想参考 video-shotcraft / cn-math-taxonomy 的 test_ci_workflow.js：
 * 不测业务，测「门禁本身会不会被绕过」。
 *
 * 关键：每个用例都从真实源目录重建临时夹具，避免用例之间互相污染
 * （之前用快照目录复用，坏数据被带进基线，误报过一次）。
 */
"use strict";
const fs = require("fs");
const path = require("path");
const os = require("os");
const { spawnSync } = require("child_process");

const SRC = path.resolve(__dirname, "..");
const PUB = path.join(SRC, "scripts", "publish-update.js");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "zp-publish-"));
const ROOT = path.join(TMP, "repo");
const VER = path.join(ROOT, "version.json");

const FILES = ["release.json", "version.json", "update.js", "index.html",
               "bank.json", "solutions_papers.js"];
const SUB = ["scripts/validate.config.json", "scripts/lib/question-ids.js"];

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + extra : "")); }
}
function reset() {
  fs.rmSync(ROOT, { recursive: true, force: true });
  fs.mkdirSync(path.join(ROOT, "scripts", "lib"), { recursive: true });
  FILES.forEach(f => fs.copyFileSync(path.join(SRC, f), path.join(ROOT, f)));
  SUB.forEach(f => fs.copyFileSync(path.join(SRC, f), path.join(ROOT, f)));
  /* 精简版 sw.js：只引用夹具里确实存在的文件，避免误报「预缓存文件不存在」。
     真实 sw.js 的 ASSETS 完整性由 validate.js 在真实仓库里检查。
     注意夹具自己的 CACHE 名要和 version.json 的 sw 字段对齐，否则 sw.versionSync
     会（正确地）报不一致——那是夹具没同步，不是产品逻辑错。 */
  const SW_CACHE = "sd-math-pwa-v1";
  fs.writeFileSync(path.join(ROOT, "sw.js"),
    'const CACHE = "' + SW_CACHE + '";\nconst ASSETS = ["./", "./index.html", "./bank.json"];\n');
  const vp = path.join(ROOT, "version.json");
  const vd = JSON.parse(fs.readFileSync(vp, "utf8"));
  vd.sw = SW_CACHE;
  fs.writeFileSync(vp, JSON.stringify(vd, null, 2) + "\n");
}
function write(file, fn) {
  const p = path.join(ROOT, file);
  fn(p);
}
function run(args) {
  const r = spawnSync(process.execPath, [PUB].concat(args || []), {
    env: Object.assign({}, process.env, { PUBLISH_ROOT: ROOT }),
    encoding: "utf8", timeout: 30000
  });
  return { code: r.status, out: (r.stdout || "") + (r.stderr || "") };
}
function editText(file, a, b) {
  write(file, p => {
    const s = fs.readFileSync(p, "utf8");
    if (s.indexOf(a) < 0) throw new Error("找不到待改文本：" + a);
    fs.writeFileSync(p, s.replace(a, b), "utf8");
  });
}
function editJson(file, fn) {
  write(file, p => {
    const d = JSON.parse(fs.readFileSync(p, "utf8"));
    fn(d);
    fs.writeFileSync(p, JSON.stringify(d), "utf8");
  });
}

function caseOf(name, mutate, opts) {
  opts = opts || {};
  reset();
  fs.writeFileSync(VER, '{"_sentinel":"DO NOT TOUCH"}\n', "utf8");
  const before = fs.readFileSync(VER);
  if (mutate) mutate();
  const r = run(opts.args || []);
  const untouched = Buffer.compare(before, fs.readFileSync(VER)) === 0;
  /* 给了 mustSay 的用例默认就是「应当被拦下」；只有基线显式传 expectFail:false */
  const expectFail = opts.expectFail !== undefined ? opts.expectFail : !!opts.mustSay;
  const codeOk = expectFail ? r.code !== 0 : r.code === 0;
  const sayOk = !opts.mustSay || r.out.indexOf(opts.mustSay) >= 0;
  const guardOk = expectFail ? untouched : true;
  const good = codeOk && sayOk && guardOk;
  ok(good, name + "（exit=" + r.code + "，清单未改动=" + untouched + "）",
     good ? undefined : r.out.split("\n").slice(-4).join(" / "));
}

console.log("=== 发布门禁：校验不过绝不写清单 ===");
caseOf("基线正常发布", null, { expectFail: false });
/* 版本号从源文件读，别硬编码 —— 否则每次发布 bump 都会把这条门禁测试挂掉 */
const CUR_VER = (fs.readFileSync(path.join(SRC, "update.js"), "utf8")
  .match(/var LOCAL_VERSION = "([^"]+)"/) || [])[1] || "";
caseOf("三处版本号不一致 → 拦下",
  () => editText("update.js", 'var LOCAL_VERSION = "' + CUR_VER + '";',
                              'var LOCAL_VERSION = "2099.01.01-9999";'),
  { mustSay: "已阻止生成清单" });
caseOf("题库 ID 重复 → 拦下",
  () => editJson("bank.json", d => { const q = d["高等数学"][0].questions; q[1].id = q[0].id; }),
  { mustSay: "ids.unique" });
caseOf("答案指向不存在选项 → 拦下",
  () => editJson("bank.json", d => { d["高等数学"][0].questions[0].answer = "Z"; }),
  { mustSay: "answers.key" });
caseOf("三处 ID 正则漂移 → 拦下",
  () => editText("index.html", "/^[A-Za-z0-9_]+_q[A-Za-z0-9_]+$/.test",
                               "/^[A-Za-z0-9_]+_q[A-Za-z0-9]+$/.test"),
  { mustSay: "rules.regex" });
caseOf("--force 不能豁免数据校验",
  () => editJson("bank.json", d => { d["高等数学"][0].questions[0].answer = "Z"; }),
  { args: ["--force"], mustSay: "已阻止生成清单" });
/* 故意在夹具里制造「选项文字重复」这一软警告，验证 STRICT 会把它升级成硬失败。
 * 之前这条用例依赖真实题库里恰好有 2 题选项重复（gs_ode_q190 / la_quadratic_q109），
 * 而那 2 题正是本轮增补包的 T1 坏题修正——修正后重复消失，用例随之误报。
 * 改成在夹具内确定性地制造软警告，不再依赖真实题库的偶发状态。 */
caseOf("STRICT 把软警告升级为硬失败",
  () => editJson("bank.json", d => {
    const q = d["高等数学"][0].questions[0];
    q.options.C = q.options.A; /* 人为制造两选项文字相同 */
  }),
  { args: ["--strict"], mustSay: "options.dupText" });

console.log("\n=== 校验器本身：纯只读 ===");
{
  reset();
  const before = {};
  FILES.concat(SUB).forEach(f => { before[f] = fs.readFileSync(path.join(ROOT, f)); });
  const r = spawnSync(process.execPath, [path.join(SRC, "scripts", "validate.js"), "--root", ROOT],
                      { encoding: "utf8", timeout: 30000 });
  let same = true;
  FILES.concat(SUB).forEach(f => {
    if (Buffer.compare(before[f], fs.readFileSync(path.join(ROOT, f))) !== 0) same = false;
  });
  ok(r.status === 0 && same, "默认运行不改动任何源文件（含 version.json）");
}

/* ---- 更新源带 query 的 URL（云端分享链接必须） ----
   曾经是 base+file 直接拼，query 会被顶到路径中间，手机拿到 403。 */
const upd = fs.readFileSync(path.join(SRC, "update.js"), "utf8");
const mN = upd.match(/function normalizeSource\(raw\) \{[\s\S]*?\n  \}/);
const mU = upd.match(/function sourceUrl\(base, file, extra\) \{[\s\S]*?\n  \}/);
ok(!!mN && !!mU, "update.js 里能取到 normalizeSource / sourceUrl");
if (mN && mU) {
  const norm = new Function("return " + mN[0])();
  const join = new Function("return " + mU[0])();
  ok(norm("https://h/?sharecode=X") === "https://h/?sharecode=X", "带 query 的源：斜杠不会补到 query 后面");
  ok(norm("192.168.1.5:8800") === "http://192.168.1.5:8800/", "局域网简写仍自动补协议和斜杠");
  ok(join("https://h/?sharecode=X", "version.json", "t=123") ===
     "https://h/version.json?t=123&sharecode=X", "清单 URL：参数在前、sharecode 保留");
  ok(join("https://h/?sharecode=X", "zuopin.apk") ===
     "https://h/zuopin.apk?sharecode=X", "APK URL：路径正确且带 sharecode");
  ok(join("https://h/", "version.json", "t=1") ===
     "https://h/version.json?t=1", "不带 query 的老源行为不变（防回归）");
  ok(join("https://h/?a=1&b=2", "x.apk", "t=9") ===
     "https://h/x.apk?t=9&a=1&b=2", "多参数源也能拼对");
}

fs.rmSync(TMP, { recursive: true, force: true });
console.log("\n" + (fail ? "✗ 有 " + fail + " 项失败" : "✓ 全部通过（通过 " + pass + " 项）") + "\n");
process.exitCode = fail ? 1 : 0;

