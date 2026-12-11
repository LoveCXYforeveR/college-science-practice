/* 教练层掌握度回归（大纲 ③）。
 * 从真实 index.html 抽取 deriveCoachMastery / effectiveMastery / dayKeyOf 执行。
 * 重点：跨天两次独立才 known；看答案打回；同一天连对不算；冲突取更低。
 * 跑法：node tests/test-coach-mastery.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const ROOT = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");

function slice(a, b) {
  const i = html.indexOf(a), j = html.indexOf(b, i);
  assert(i >= 0 && j > i, "切片失败：" + a + " → " + b);
  return html.slice(i, j);
}

const SRC = [
  slice("function deriveCoachMastery(events){", "/* 考点 → events 索引"),
  slice("var MASTERY_RANK = {", "/* 取当前卷里指定题号的题对象 */"),
  /* 解答题自评并入（缺口二）：需要 SOLUTIONS + solMastery */
  "var SOLUTIONS = []; var solMastery = {};"
].join("\n");

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); }
}
const ctx = { console, String, Math, Object, Array, Number, JSON, Date };
vm.createContext(ctx);
vm.runInContext(SRC, ctx);
const M = ctx.deriveCoachMastery;
const E = ctx.effectiveMastery;

/* 时间工具：把"第几天"变成时间戳（每天间隔 24h） */
const DAY = 86400000;
const T0 = new Date(2026, 11, 1).getTime();
const d = n => T0 + n * DAY;

console.log("\n=== 1. 从零开始的档位演进 ===");
{
  ok(M([]).level === "unknown", "无记录 → unknown");
  ok(M([{ m: "independent", at: d(0) }]).level === "shaky", "一次独立 → shaky（还不敢说会）");
  ok(M([{ m: "failed", at: d(0) }]).level === "unknown", "一次失败 → unknown");
  ok(M([{ m: "hinted", at: d(0) }]).level === "shaky", "提示后做对 → shaky");
  ok(M([{ m: "revealed", at: d(0) }]).level === "unknown", "看答案 → unknown（不算会）");
}

console.log("\n=== 2. 跨天两次独立才 known（核心规则） ===");
{
  const sameDay = M([
    { m: "independent", at: d(0) + 1000 },
    { m: "independent", at: d(0) + 5000 }
  ]);
  ok(sameDay.level === "shaky", "同一天连对两次 → 只到 shaky（防短时记忆）", sameDay);

  const crossDay = M([
    { m: "independent", at: d(0) },
    { m: "independent", at: d(1) }
  ]);
  ok(crossDay.level === "known", "跨天两次独立 → known", crossDay);
  ok(crossDay.indepDays === 2, "记录独立天数 = 2");

  const crossDay3 = M([
    { m: "independent", at: d(0) },
    { m: "independent", at: d(1) },
    { m: "independent", at: d(2) }
  ]);
  ok(crossDay3.level === "known", "连续三天独立 → 仍 known（不越级）");
}

console.log("\n=== 3. 退档与打回 ===");
{
  const knownThenHint = M([
    { m: "independent", at: d(0) },
    { m: "independent", at: d(1) },
    { m: "hinted", at: d(2) }
  ]);
  ok(knownThenHint.level === "shaky", "known 后需要提示 → 退到 shaky", knownThenHint);

  const knownThenReveal = M([
    { m: "independent", at: d(0) },
    { m: "independent", at: d(1) },
    { m: "revealed", at: d(2) }
  ]);
  ok(knownThenReveal.level === "unknown", "known 后看答案 → 直接打回 unknown", knownThenReveal);

  const afterRevealAgain = M([
    { m: "independent", at: d(0) },
    { m: "independent", at: d(1) },
    { m: "revealed", at: d(2) },
    { m: "independent", at: d(3) }
  ]);
  ok(afterRevealAgain.level === "shaky", "打回后一次独立 → 只回到 shaky（要重新攒跨天）", afterRevealAgain);

  const afterRevealTwice = M([
    { m: "revealed", at: d(0) },
    { m: "independent", at: d(1) },
    { m: "independent", at: d(2) }
  ]);
  ok(afterRevealTwice.level === "known", "打回后跨天两次独立 → 重新 known");
}

console.log("\n=== 4. 提示打断连续独立链 ===");
{
  const broken = M([
    { m: "independent", at: d(0) },
    { m: "hinted", at: d(1) },
    { m: "independent", at: d(2) }
  ]);
  ok(broken.level === "shaky", "独立→提示→独立（三天）→ 仍 shaky，因为链被打断", broken);
}

console.log("\n=== 5. 乱序输入按时间排序 ===");
{
  const shuffled = M([
    { m: "independent", at: d(1) },
    { m: "independent", at: d(0) }
  ]);
  ok(shuffled.level === "known", "乱序传入仍按时间算，跨天成立");
}

console.log("\n=== 6. 冲突取更低档 effectiveMastery ===");
{
  ok(E("known", "shaky") === "shaky", "自评 known + 算法 shaky → shaky");
  ok(E("known", "unknown") === "unknown", "自评 known + 算法 unknown → unknown");
  ok(E("shaky", "known") === "shaky", "自评 shaky + 算法 known → shaky（自评更保守也听）");
  ok(E("known", "known") === "known", "两边都 known → known");
  ok(E("", "shaky") === "shaky", "自评为空 → 用算法档");
  ok(E("unknown", "") === "unknown", "算法为空 → 用自评档");
  ok(E("", "") === "unknown", "都为空 → unknown");
}

console.log("\n=== 7. 边界与健壮性 ===");
{
  ok(M(null).level === "unknown", "null 输入 → unknown，不崩");
  ok(M(undefined).level === "unknown", "undefined 输入 → unknown");
  ok(M([{}, null]).level === "unknown", "空事件 → unknown，不崩");
  ok(M([{ m: "independent", at: 0 }]).level === "shaky", "at=0 也能算（按一天）");
  const unknownMode = M([{ m: "weird", at: d(0) }]);
  ok(unknownMode.level === "unknown", "未知 mode 不影响档位");
}

console.log("\n=== 8. 纯函数性（不改入参） ===");
{
  const ev = [{ m: "independent", at: d(1) }, { m: "independent", at: d(0) }];
  const before = JSON.stringify(ev);
  M(ev);
  ok(JSON.stringify(ev) === before, "不修改入参数组（内部先拷贝再排序）");
}

console.log("\n=== 9. 解答题自评并入 selfRatedOfAtom（缺口二） ===");
{
  const S = ctx.selfRatedOfAtom;
  ctx.SOLUTIONS = [
    { id: "s1", atom: "a1" },
    { id: "s2", atom: "a1" },
    { id: "s3", atom: "b1" }
  ];
  ctx.solMastery = { s1: "known", s2: "shaky", s3: "known" };
  ok(S("a1") === "shaky", "同考点多道解答题 → 取最保守的一档", S("a1"));
  ok(S("b1") === "known", "另一考点独立取值");
  ok(S("nope") === "", "无解答题的考点 → 空（不参与取低）");
  ctx.solMastery = {};
  ok(S("a1") === "", "都没自评 → 空");
  ok(S(null) === "", "atom 为空 → 空，不崩");
  ctx.SOLUTIONS = [];
  ok(S("a1") === "", "无解答题数据 → 空，不崩");
}

console.log("\n=== 10. 冲突取低端到端（缺口一：真的接线） ===");
{
  const E = ctx.effectiveMastery;
  /* 模拟 masteryData 里的组合：算法 shaky + 自评 known → 最终必须 shaky */
  const cases = [
    ["known", "shaky", "shaky", "自评 known 被算法压低"],
    ["shaky", "known", "shaky", "算法 known 被自评压低"],
    ["known", "unknown", "unknown", "看答案后即使自评 known 也压到 unknown"],
    ["unknown", "shaky", "unknown", "自评 unknown 不被抬高"],
    ["", "shaky", "shaky", "只有算法档时用它"]
  ];
  cases.forEach(function(c){
    ok(E(c[0], c[1]) === c[2], c[3] + " → " + c[2], E(c[0], c[1]));
  });
}

console.log("\n=== 11. 解答题自评与算法档取低（完整链路） ===");
{
  const E = ctx.effectiveMastery;
  /* 解答题自评 weak + 算法 raw 强 → 取弱 */
  ok(E("unknown", "known") === "unknown", "解答题自评 unknown 压住算法 known");
  /* 解答题自评强 + 算法 raw 弱 → 取弱 */
  ok(E("known", "shaky") === "shaky", "算法 shaky 压住自评 known");
}

console.log("\n" + (fail === 0 ? "✓ 全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败"));
process.exit(fail === 0 ? 0 : 1);
