/* 知识追踪 + 遗忘预测回归（K1–K5，2026-12-21）。
 * 纯 Node 加载 kt_model.js（vm），验证：
 *   1. 事件模式解析：独立对 / 提示后对 / 看答案 / 答错 / 跳过
 *   2. BKT 单调性：连续独立做对 P(掌握) 升高；看答案/答错后降低；提示后对低于独立对
 *   3. 遗忘曲线：半衰期随连续独立对次数升档；时间越久 P(回想) 越低；到点 due
 *   4. predict / predictAll：样本不足返回 null / 空数组，不编数据；按 pRecall 升序
 *   5. 校准：<20 条 → sufficient=false + 「样本不足」；≥20 条 → Brier 在 [0,1]、可复现
 *   6. 规则基线：跨天两次独立 → 0.85 / 提示后 → 0.5 / 未学 → 0.15
 *   7. 确定性：同日志重复 fit 结果一致
 * 跑法：node tests/test-kt-model.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const DAY = 86400000;

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); }
}

/* 用最小 stub 的 Q_ATOM + ATOM_KB 构造可控环境 */
const ctx = {
  console,
  Date, Math, Object, Array, Number, String, JSON,
  Q_ATOM: { "B_gs-1": "limit_concept", "B_gs-2": "limit_concept", "B_gs-3": "equiv_inf", "B_gs-4": "domain" },
  ATOM_KB: {
    limit_concept: { subject: "高等数学", name: "极限概念" },
    equiv_inf: { subject: "高等数学", name: "等价无穷小" },
    domain: { subject: "高等数学", name: "定义域" }
  }
};
ctx.window = ctx;
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "kt_model.js"), "utf8"), ctx, { filename: "kt_model.js" });
const KT = ctx.CoachKT;

function ev(day, num, okv, coach, code) {
  return { code: code || "B_gs", num: num, ok: !!okv, coach: coach || null, at: day * DAY + 3600000 };
}

(async function main() {
  if (!KT || typeof KT.fit !== "function") {
    console.log("✗ kt_model.js 未导出 CoachKT");
    process.exit(1);
  }
  const I = KT._internals;

  console.log("\n=== 1. 事件模式解析 ===");
  ok(I.modeOf(ev(0, 1, true)) === "independent", "无提示做对 → independent");
  ok(I.modeOf(ev(0, 1, true, { h: 1, r: 0 })) === "hinted", "看了提示做对 → hinted");
  ok(I.modeOf(ev(0, 1, true, { h: 1, r: 1 })) === "revealed", "看了答案 → revealed");
  ok(I.modeOf(ev(0, 1, false)) === "failed", "答错 → failed");
  ok(I.modeOf({ code: "B_gs", num: 1, ok: true, skipped: true }) === "", "跳过事件被忽略");
  ok(I.atomOfEvent(ev(0, 2, true)) === "limit_concept", "atomOfEvent 读 Q_ATOM");
  ok(I.atomOfEvent({ code: "B_gs", num: 99, ok: true }) === "", "未知题 → 空串（不编考点）");

  console.log("\n=== 2. BKT 单调性 ===");
  {
    const P = I.DEFAULT_PARAMS;
    let p = I.DEFAULT_PARAMS.pL0;
    const seq = [];
    for (let i = 0; i < 5; i++) { p = I.bktUpdate(p, "independent", P); seq.push(p); }
    ok(seq[0] > 0.25, "第一次独立做对 P 上升", seq[0]);
    ok(seq[1] > seq[0] && seq[4] > seq[3], "连续独立做对单调上升", seq.map(x => +x.toFixed(3)));
    ok(seq[4] > 0.8, "五次连续独立做对后 P 高", +seq[4].toFixed(3));
    const afterReveal = I.bktUpdate(seq[4], "revealed", P);
    ok(afterReveal < seq[0] && afterReveal <= 0.32, "看答案后 P 大跌（cap 0.32）", +afterReveal.toFixed(3));
    const afterFail = I.bktUpdate(seq[4], "failed", P);
    ok(afterFail < afterReveal * 1.5 && afterFail <= 0.45, "答错后 P 下跌（cap 0.45）", +afterFail.toFixed(3));
    const pHint = I.bktUpdate(0.5, "hinted", P);
    const pIndep = I.bktUpdate(0.5, "independent", P);
    ok(pHint > 0.5 && pIndep > pHint, "提示后做对上升但低于独立做对", { pHint: +pHint.toFixed(3), pIndep: +pIndep.toFixed(3) });
    ok(I.bktUpdate(0.02, "failed", P) >= 0.02 && I.bktUpdate(0.98, "independent", P) <= 0.98, "概率夹在 [0.02, 0.98]");
    ok(I.levelOf(0.9) === "known" && I.levelOf(0.5) === "shaky" && I.levelOf(0.2) === "unknown", "levelOf 三档边界");
  }

  console.log("\n=== 3. 遗忘曲线与下次复习 ===");
  {
    const log = [
      ev(0, 1, true), ev(1, 1, true), ev(2, 1, true)
    ];
    const fit = KT.fit(log);
    const st = fit.byAtom.limit_concept;
    ok(st && st.streak === 3, "连续独立对 3 次 → streak=3", st && st.streak);
    ok(st.halfDays === 4, "半衰期跟 REVIEW_GAPS 升到第 3 档（4 天）", st.halfDays);
    const now = 4 * DAY + 3600000;
    const pr = KT.predict(fit, "limit_concept", now);
    ok(pr && pr.pRecall > 0.5 && pr.pRecall < 0.8, "间隔 2 天（从 day2 到 day4）pRecall 衰减到 0.5–0.8", pr && pr.pRecall);
    ok(pr.due === false && pr.nextReviewAt === (2 * DAY + 3600000 + 4 * DAY), "未到 nextReviewAt → due=false（下次 = 最后作答 + 半衰期）", { due: pr.due, next: pr.nextReviewAt });
    const prDue = KT.predict(fit, "limit_concept", 7 * DAY);
    ok(prDue.due === true && prDue.pRecall < 0.65 && prDue.pRecall < pr.pRecall, "过了 nextReviewAt → due=true 且 pRecall 继续下降", { due: prDue.due, pRecall: prDue.pRecall });
    const pr0 = KT.predict(fit, "limit_concept", 2 * DAY + 3600000);
    ok(pr0.due === false && pr0.pRecall === 1, "刚做完时 pRecall=1、未到期", pr0);
    const r1 = I.recallAt({ last: 0, halfDays: 1 }, DAY, I.DEFAULT_PARAMS);
    ok(r1 === 0, "从未作答 → 0", r1);

    const log2 = [ev(0, 1, true), ev(1, 1, true)];
    const f2 = KT.fit(log2);
    ok(f2.byAtom.limit_concept.halfDays === 2, "连续 2 次 → 半衰期 2 天", f2.byAtom.limit_concept.halfDays);
    const log3 = [ev(0, 1, true), ev(1, 1, false)];
    const f3 = KT.fit(log3);
    ok(f3.byAtom.limit_concept.streak === 0 && f3.byAtom.limit_concept.halfDays === 1, "答错后 streak 归零、半衰期回 1 天");
    ok(f3.byAtom.limit_concept.p < f2.byAtom.limit_concept.p, "答错后 P(掌握) 低于两次独立对", { f3: f3.byAtom.limit_concept.p, f2: f2.byAtom.limit_concept.p });
  }

  console.log("\n=== 4. 样本不足不编数据 / predictAll ===");
  {
    const empty = KT.fit([]);
    ok(empty.n === 0 && Object.keys(empty.byAtom).length === 0, "空日志 fit 为空");
    ok(KT.predict(empty, "limit_concept", Date.now()) === null, "没数据的考点 predict 返回 null");
    ok(KT.predictAll(empty, "", Date.now(), 4).length === 0, "predictAll 空数组");
    const log = [
      ev(0, 1, true), ev(1, 1, true), ev(0, 2, false), ev(0, 3, true)
    ];
    const fit = KT.fit(log);
    ok(fit.n === 4, "4 条有效事件", fit.n);
    ok(!fit.byAtom.domain, "没做过的考点不出现在 byAtom");
    const all = KT.predictAll(fit, "高等数学", 1 * DAY + 3600000, 4);
    ok(all.length === 2, "有记录的 2 个考点", all.length);
    for (let i = 1; i < all.length; i++) {
      ok(all[i - 1].pRecall <= all[i].pRecall, "按 pRecall 升序（最可能忘的排前）");
    }
    ok(KT.predictAll(fit, "线性代数", Date.now(), 4).length === 0, "按学科过滤");
    const bad = KT.fit([null, 1, { code: "B_gs" }, { code: "", num: 1, ok: true }, { code: "B_gs", num: 1, ok: true, skipped: true }]);
    ok(bad.n === 0, "脏事件全部过滤不崩", bad.n);
  }

  console.log("\n=== 5. 校准：不足 20 条 → 样本不足 ===");
  {
    const small = [];
    for (let i = 0; i < 12; i++) small.push(ev(Math.floor(i / 2), (i % 2) + 1, i % 3 !== 0));
    const r = KT.calibrate(small);
    ok(r.sufficient === false, "12 条 → sufficient=false");
    ok(/样本不足/.test(r.note), "note 明确写样本不足", r.note);
    ok(r.modelBrier === undefined && r.baselineBrier === undefined, "不返回编造的 Brier");
    const r16 = KT.calibrate(small, { minSamples: 10 });
    ok(r16.sufficient === true, "调低 minSamples 后可校准（参数生效）");
  }

  console.log("\n=== 6. 校准：≥20 条真实形态日志 ===");
  {
    /* 构造 60 条：按真实规律「做对后更容易继续做对、看答案后更容易错」 */
    const log = [];
    let t = 0;
    for (let i = 0; i < 60; i++) {
      const num = (i % 3) + 1;
      const phase = i % 10;
      let okv, coach = null;
      if (phase < 5) { okv = true; if (phase === 4) coach = { h: 1 }; }
      else if (phase === 5) { okv = false; }
      else if (phase === 6) { okv = true; coach = { h: 0, r: 1 }; }
      else { okv = phase % 2 === 0; if (okv && phase === 8) coach = { h: 2 }; }
      t += 0.5;
      log.push({ code: "B_gs", num: num, ok: okv, coach: coach, at: Math.round(t * DAY) });
    }
    const r = KT.calibrate(log);
    ok(r.sufficient === true, "60 条 → sufficient=true", r);
    ok(r.n === 60 && r.trainN === 42 && r.testN === 18, "70/30 时间切分 42/18", { train: r.trainN, test: r.testN });
    ok(r.modelBrier >= 0 && r.modelBrier <= 1, "modelBrier 在 [0,1]", r.modelBrier);
    ok(r.baselineBrier >= 0 && r.baselineBrier <= 1, "baselineBrier 在 [0,1]", r.baselineBrier);
    ok(Math.abs(r.improvement - (r.baselineBrier - r.modelBrier)) < 0.0002, "improvement = 基线 − 模型", r.improvement);
    ok(typeof r.note === "string" && /基线/.test(r.note), "note 忠实呈现对比结论（不论优劣）", r.note);
    const r2 = KT.calibrate(log);
    ok(JSON.stringify(r) === JSON.stringify(r2), "同日志重复校准结果一致（确定性）");
  }

  console.log("\n=== 7. 规则基线 ===");
  {
    const log = [
      ev(0, 1, true), ev(1, 1, true),      /* 跨天两次独立 → known */
      ev(0, 3, true, { h: 1, r: 0 }),      /* 提示后对 → shaky */
      ev(0, 4, false)                       /* 答错 → unknown */
    ];
    const st = KT.baselineLevels(log);
    ok(st.limit_concept.level === "known", "跨天两次独立 → known", st.limit_concept.level);
    ok(st.equiv_inf.level === "shaky", "提示后对 → shaky", st.equiv_inf.level);
    ok(st.domain.level === "unknown", "答错 → unknown", st.domain.level);
    ok(KT.baselinePredict(st, "limit_concept") === 0.85, "known 基线 0.85");
    ok(KT.baselinePredict(st, "equiv_inf") === 0.5, "shaky 基线 0.5");
    ok(KT.baselinePredict(st, "none") === 0.15, "未学基线 0.15");
    const sameDay = KT.baselineLevels([ev(0, 1, true), { code: "B_gs", num: 1, ok: true, coach: null, at: 0 * DAY + 7200000 }]);
    ok(sameDay.limit_concept.level === "shaky", "同天两次独立不算跨天 → 仍 shaky", sameDay.limit_concept.level);
  }

  console.log("\n=== 8. 界面接入（index.html 报告页「记忆预测」） ===");
  {
    const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
    ok(html.indexOf('src="kt_model.js"') >= 0, "index.html 引入 kt_model.js");
    ok(html.indexOf('src="retrieval.js"') >= 0, "index.html 引入 retrieval.js");
    ok(/CoachKT\.fit\(answerLog\)/.test(html), "报告页用 answerLog 拟合");
    ok(/CoachKT\.predictAll\(/.test(html), "报告页用 predictAll 取预测");
    ok(/记忆预测/.test(html), "报告页有「记忆预测」区块");
    ok(/样本不足/.test(html), "无数据时展示「样本不足」");
    const i = html.indexOf("CoachKT.fit(answerLog)");
    ok(html.slice(i - 400, i + 1400).indexOf("more") >= 0 || html.slice(0, i).lastIndexOf("wk-more") >= 0, "预测卡在报告页折叠区");
  }

  console.log("\n" + (fail === 0 ? "✓ 知识追踪回归全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败（通过 " + pass + "）"));
  process.exit(fail === 0 ? 0 : 1);
})();
