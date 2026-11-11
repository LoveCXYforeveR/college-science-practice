/* 校验器三桶报告与 STRICT 灰度的独立回归。
 * 跑法：node tests/test_validate_buckets.js
 *
 * 为什么单独测：真实仓库有 8012 题，只看大数字无法判断三桶是不是在追踪真实对象。
 * 这里用一个 3 题的小夹具做性质断言，并验证「注入一个错误后计数会联动变化」。
 */
"use strict";
const fs = require("fs");
const path = require("path");
const os = require("os");
const assert = require("assert");
const { collect, formatText } = require("../scripts/validate.js");

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + extra : "")); }
}

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "zp-validate-"));
const VER = "2026.11.11-1200";
const RE_BODY = "[A-Za-z0-9_]+_q[A-Za-z0-9_]+";

function q(id, opts) {
  return Object.assign({
    id, type: "single", q: "题干 " + id,
    options: { A: "甲", B: "乙" }, answer: "A", explanation: "解析", src: "手写"
  }, opts || {});
}

function build(bankOverride) {
  const root = fs.mkdtempSync(path.join(TMP, "case-"));
  const bank = bankOverride || {
    "高等数学": [{ id: "gs_limit", name: "极限", desc: "", questions: [
      q("gs_limit_q1"),
      q("gs_limit_q2", { options: { A: "甲", B: "甲" } }),   // 软规则：选项文字重复
      q("gs_limit_q3", { explanation: "", src: undefined })   // 软规则：缺解析、缺来源
    ] }]
  };
  fs.writeFileSync(path.join(root, "release.json"), JSON.stringify({
    app: VER, content: "2026.11.11-1200", notes: [], packFile: "", apkUrl: ""
  }));
  fs.writeFileSync(path.join(root, "version.json"), JSON.stringify({ app: VER, content: VER }));
  fs.writeFileSync(path.join(root, "update.js"),
    'var LOCAL_VERSION = "' + VER + '";\nvar QID_RE = /^' + RE_BODY + '$/;\n');
  fs.writeFileSync(path.join(root, "index.html"),
    '<b id="pmVerText">' + VER + '</b>\n!/^' + RE_BODY + '$/.test(String(q.id || ""))\n');
  fs.writeFileSync(path.join(root, "bank.json"), JSON.stringify(bank));
  /* 最小 SW：CACHE 格式合法、ASSETS 只引用夹具里存在的文件 */
  fs.writeFileSync(path.join(root, "sw.js"),
    'const CACHE = "sd-math-pwa-v1";\nconst ASSETS = ["./", "./index.html", "./bank.json"];\n');
  return { root, bank };
}

try {
  console.log("=== 三桶计数性质 ===");
  const { root } = build();
  const r = collect(root, { strict: false });

  ok(r.counts.auto_verified > 0, "auto_verified 有实际计数", r.counts.auto_verified);
  ok(r.counts.unverifiable >= 3, "unverifiable 至少覆盖全部题目语义", r.counts.unverifiable);
  ok(!Number.isNaN(new Date(r.generatedAt).getTime()), "generatedAt 是合法时间戳");
  ok(r.strict === false, "非严格模式标记正确");

  const mismatches = r.issues.filter(x => x.bucket === "mismatch");
  ok(r.counts.mismatch === mismatches.length,
     "mismatch 计数等于明细条数", r.counts.mismatch + " vs " + mismatches.length);
  ok(r.counts.errors === r.issues.filter(x => x.severity === "error").length,
     "errors 计数等于 error 明细条数");
  ok(r.counts.warnings === r.issues.filter(x => x.severity === "warn").length,
     "warnings 计数等于 warn 明细条数");
  ok(r.counts.errors === 0 && r.counts.warnings === 2,
     "软规则只警告、不阻塞（errors=0, warnings=2）",
     "errors=" + r.counts.errors + " warnings=" + r.counts.warnings);

  const unv = r.issues.filter(x => x.bucket === "unverifiable");
  ok(unv.length >= 2 && unv.every(x => x.count > 0 && /不|需|只/.test(x.where)),
     "每条 unverifiable 都写明「不验收什么」");
  ok(formatText(r).includes("三个维度"),
     "人读报告里明确写了三桶不是互斥分类");

  console.log("\n=== STRICT 灰度：软规则升级，硬规则不变 ===");
  const s = collect(root, { strict: true });
  ok(s.strict === true, "STRICT 标记正确");
  ok(s.counts.errors === 2 && s.counts.warnings === 0,
     "两条软警告升级为错误", "errors=" + s.counts.errors + " warnings=" + s.counts.warnings);
  ok(s.counts.mismatch === r.counts.mismatch, "问题总条数不变，只是严重度变了");
  ok(s.issues.filter(x => x.bucket === "mismatch").every(x => x.severity === "error"),
     "报告里也标成 error，不出现「说是错误却显示 !」");

  console.log("\n=== 注入确证错误后，三桶必须联动 ===");
  const badBank = {
    "高等数学": [{ id: "gs_limit", name: "极限", questions: [
      q("gs_limit_q1", { answer: "Z" }),   // 确证错误：答案指向不存在的选项
      q("gs_limit_q2"), q("gs_limit_q3")
    ] }]
  };
  const { root: root2 } = build(badBank);
  const b = collect(root2, { strict: false });
  ok(b.counts.errors >= 1, "确证错误进入 errors", b.counts.errors);
  ok(b.counts.auto_verified === r.counts.auto_verified - 1,
     "该题不再计入 auto_verified（计数确实在追踪对象）",
     b.counts.auto_verified + " vs " + (r.counts.auto_verified - 1));
  ok(b.counts.mismatch === r.counts.mismatch - 1,
     "少 2 条软警告、多 1 条硬错误", b.counts.mismatch + " vs " + (r.counts.mismatch - 1));
  ok(b.issues.some(x => x.rule === "answers.key"), "错误定位到 answers.key 规则");

  console.log("\n=== 字段白名单：拼错字段必须被抓到 ===");
  {
    /* 真实场景：answer 手滑写成 Answer，页面读不到答案，
       这道题会变成「永远没有正确答案」——而且不报任何错。 */
    const bad = build({
      "高等数学": [{ id: "gs_limit", name: "极限", desc: "", questions: [
        { id: "gs_limit_q1", type: "single", q: "题干", options: { A: "甲", B: "乙" },
          Answer: "A", explanation: "解析", src: "手写" }        /* 大小写错 */
      ] }]
    });
    const r = collect(bad.root, { strict: false });
    ok(r.issues.some(x => x.rule === "bank.field" && /Answer/.test(x.detail)),
       "answer 写成 Answer → 报未知字段", r.issues.filter(x => x.rule === "bank.field").map(x => x.detail));
    ok(r.issues.some(x => x.rule === "answers.present"),
       "同时报「缺 answer」——两处一起说清问题出在哪");

    /* 自造字段：没人读，以后也没人知道它是什么 */
    const bad2 = build({
      "高等数学": [{ id: "gs_limit", name: "极限", desc: "", questions: [
        q("gs_limit_q1", { difficulty: 3 })
      ] }]
    });
    const r2 = collect(bad2.root, { strict: false });
    ok(r2.issues.some(x => x.rule === "bank.field" && /difficulty/.test(x.detail)),
       "塞进来的自造字段 difficulty → 报未知字段");

    /* 卷上的未知字段同样要抓 */
    const bad3 = build({
      "高等数学": [{ id: "gs_limit", name: "极限", desc: "", questions: [q("gs_limit_q1")], color: "red" }]
    });
    const r3 = collect(bad3.root, { strict: false });
    ok(r3.issues.some(x => x.rule === "bank.field" && /color/.test(x.detail)),
       "卷上的未知字段 color → 报未知字段");

    /* 正常数据不能误报 */
    const good = build();
    const r4 = collect(good.root, { strict: false });
    ok(!r4.issues.some(x => x.rule === "bank.field"),
       "字段都合规的夹具 → 不误报", r4.issues.filter(x => x.rule === "bank.field"));
  }

  console.log("\n=== 报告可序列化（供回写 / CI 消费） ===");
  const json = JSON.stringify(r);
  const back = JSON.parse(json);
  ok(back.counts.auto_verified === r.counts.auto_verified &&
     back.issues.length === r.issues.length, "JSON 往返无损");
  assert(back.stats.questions === 3, "统计数字由脚本现算，不手写");
  ok(back.stats.questions === 3, "stats.questions 由数据现算 = 3");

  console.log("\n=== 例外走配置，不在校验器里写前缀特判 ===");
  {
    const vSrc = fs.readFileSync(path.join(__dirname, "..", "scripts", "validate.js"), "utf8");
    const qSrc = fs.readFileSync(path.join(__dirname, "..", "scripts", "lib", "question-ids.js"), "utf8");
    /* 参考项目 validate.py:658 为 cnd_j 按 id 前缀开白名单，让「无孤立节点」
       这条不变量出现例外。我们的规则应保持数据无关。 */
    ok(!/startsWith\(\s*["'][A-Za-z]{2,}_/.test(vSrc + qSrc),
       "校验器源码里没有按学科/前缀开的特判");
    const fixture = build();
    fs.mkdirSync(path.join(fixture.root, "scripts"), { recursive: true });
    const before = collect(fixture.root, { strict: false });
    const dup = before.issues.filter(x => x.rule === "options.dupText");
    ok(dup.length === 1, "夹具里确有 1 条选项重复软警告");
    fs.writeFileSync(path.join(fixture.root, "scripts", "validate.config.json"),
      JSON.stringify({ minQuestionsPerPaper: 1, severity: {},
                       allow: { "options.dupText": [dup[0].id] } }));
    const after = collect(fixture.root, { strict: false });
    ok(!after.issues.some(x => x.rule === "options.dupText" && x.bucket === "mismatch"),
       "精确 id 写进 allow 后，该条不再报错");
    ok(after.counts.auto_verified > before.counts.auto_verified,
       "被豁免的对象计入 auto_verified 而不是凭空消失");
  }
} finally {
  fs.rmSync(TMP, { recursive: true, force: true });
}

console.log("\n" + (fail ? "✗ 有 " + fail + " 项失败" : "✓ 全部通过（通过 " + pass + " 项）") + "\n");
process.exitCode = fail ? 1 : 0;
