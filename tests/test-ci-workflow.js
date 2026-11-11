/* 给 CI 本身写测试（元测试）。
 *
 * 为什么值得：软硬分级这种约定最容易被人「顺手改一下」悄悄破坏 ——
 * 把严格模式改成硬卡、或把硬门禁改成 continue-on-error，都能让门禁形同虚设。
 * 这个文件只读 ci.yml / package.json，把分级写成可执行契约，并做变异自检。
 *
 * 只做只读检查，不修改任何文件。
 */
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const YML = path.join(ROOT, ".github", "workflows", "ci.yml");
const PKG = path.join(ROOT, "package.json");
const TESTS = __dirname;

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); }
}

/* 极简 YAML 步骤解析：只认本 workflow 用到的字段，不引第三方依赖 */
function parseSteps(yml) {
  const blocks = [];
  let cur = null;
  yml.split(/\r?\n/).forEach(function (line) {
    if (/^\s{6}-\s/.test(line)) {              // 新 step（steps: 下的 "- "）
      if (cur) blocks.push(cur);
      cur = [];
    }
    if (cur) cur.push(line);
  });
  if (cur) blocks.push(cur);
  return blocks.map(function (lines) {
    const txt = lines.join("\n");
    function pick(re) { const m = txt.match(re); return m ? m[1].trim() : null; }
    return {
      name: pick(/^\s+(?:-\s+)?name:\s*(.+)$/m),
      uses: pick(/^\s+(?:-\s+)?uses:\s*(.+)$/m),
      run: pick(/^\s+run:\s*(.+)$/m),
      continueOnError: /\bcontinue-on-error:\s*true\b/.test(txt)
    };
  });
}

function check(yml, pkgText) {
  const errors = [];
  const steps = parseSteps(yml);
  let pkg = null;
  try { pkg = JSON.parse(pkgText); }
  catch (e) { errors.push("package.json 不是合法 JSON"); return { errors, steps }; }

  if (!/\bon:/.test(yml) || !/push:/.test(yml) || !/pull_request:/.test(yml))
    errors.push("触发条件缺少 push / pull_request");
  if (!/branches:\s*\[main\]/.test(yml)) errors.push("未限定 main 分支");
  if (!/permissions:[\s\S]*?contents:\s*read/.test(yml)) errors.push("权限不是 contents: read");

  const strict = steps.filter(s => s.run && /validate\.js\s+--strict/.test(s.run));
  if (strict.length !== 1) errors.push("严格模式步骤数量应为 1，实际 " + strict.length);
  else if (!strict[0].continueOnError) errors.push("严格模式必须 continue-on-error: true（只报告不阻塞）");

  const tests = steps.filter(s => s.run && /\bnpm test\b/.test(s.run));
  if (tests.length !== 1) errors.push("npm test 步骤数量应为 1，实际 " + tests.length);
  else if (tests[0].continueOnError) errors.push("npm test 不得被豁免");

  const extra = steps.filter(s => s.continueOnError && strict.indexOf(s) < 0);
  if (extra.length) errors.push("存在未授权的 continue-on-error 步骤：" + extra.length);

  const allRun = steps.map(s => s.run || "").join("\n");
  if (/git\s+push|npm\s+publish|wrangler|publish-cloud|deploy-cf|curl\s+-X\s*(POST|PUT)/i.test(allRun))
    errors.push("CI 里出现了部署 / 上传 / 推送命令（本仓库发布由人工显式触发）");

  const cmd = (pkg.scripts && pkg.scripts.test) || "";
  const parts = cmd.split("&&").map(s => s.trim());
  if (parts[0] !== "node scripts/validate.js")
    errors.push("npm test 第一步必须是不带 --strict 的硬校验，实际：" + parts[0]);

  const files = fs.readdirSync(TESTS).filter(f => /^test-[\w-]+\.js$/.test(f));
  files.forEach(f => {
    if (cmd.indexOf("tests/" + f) < 0) errors.push("npm test 未覆盖 " + f);
  });
  const refs = cmd.match(/tests\/(test-[\w-]+\.js)/g) || [];
  refs.forEach(r => {
    const f = r.slice(6);
    if (!fs.existsSync(path.join(TESTS, f))) errors.push("引用了不存在的测试 " + f);
  });
  if (!pkg.devDependencies || !pkg.devDependencies.jsdom)
    errors.push("缺少 jsdom 依赖声明（CI 上 npm install 需要）");
  if (/--strict/.test(cmd)) errors.push("npm test 不应带 --strict（那是灰度步骤的职责）");

  return { errors, steps, parts, files };
}

console.log("=== 当前 CI 契约 ===");
if (!fs.existsSync(YML)) { console.error("  ✗ 找不到 .github/workflows/ci.yml"); process.exit(1); }
const yml = fs.readFileSync(YML, "utf8");
const pkgText = fs.readFileSync(PKG, "utf8");
const base = check(yml, pkgText);
ok(base.errors.length === 0, "真实配置无违规", base.errors);
ok(base.steps.length >= 4, "解析到 " + base.steps.length + " 个 CI 步骤");
ok(base.files.length >= 7, "测试目录有 " + base.files.length + " 个测试文件且全部被 npm test 覆盖");

console.log("\n=== 变异自检：故意改坏配置，元测试必须能发现 ===");
function mutate(name, transform, mustMention) {
  const bad = transform(yml, pkgText);
  const r = check(bad.yml, bad.pkg);
  const hit = r.errors.some(e => e.indexOf(mustMention) >= 0);
  ok(r.errors.length > 0 && hit, name, r.errors);
}

mutate("去掉严格模式的 continue-on-error → 应报错",
  (y, p) => ({ yml: y.replace(/        continue-on-error: true\n/, ""), pkg: p }),
  "严格模式必须");

mutate("把 --strict 拿掉 → 应报错",
  (y, p) => ({ yml: y.replace("node scripts/validate.js --strict", "node scripts/validate.js"), pkg: p }),
  "严格模式步骤数量");

mutate("给 npm test 加一句 git push → 应报错",
  (y, p) => ({ yml: y.replace("run: npm test", "run: npm test && git push"), pkg: p }),
  "部署 / 上传 / 推送");

mutate("给普通步骤也加豁免 → 应报错",
  (y, p) => ({ yml: y.replace("run: npm test", "run: npm test\n        continue-on-error: true"), pkg: p }),
  "npm test 不得被豁免");

mutate("package.json 少跑一个测试 → 应报错",
  (y, p) => ({ yml: y, pkg: p.replace(" && node tests/test-publish.js", "") }),
  "未覆盖");

mutate("把硬校验从 npm test 里挪走 → 应报错",
  (y, p) => ({ yml: y, pkg: p.replace('"test": "node scripts/validate.js && ', '"test": "') }),
  "第一步");

mutate("权限改成 write → 应报错",
  (y, p) => ({ yml: y.replace("contents: read", "contents: write"), pkg: p }),
  "权限");

console.log("\n" + (fail ? "✗ 有 " + fail + " 项失败" : "✓ 全部通过（通过 " + pass + " 项）") + "\n");
process.exitCode = fail ? 1 : 0;
