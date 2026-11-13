/* 验收外部交付的「题库增补包」JSON（纯只读，不改任何题库文件）。
 *
 * 依据：题库补充任务清单.md 第 2/4/5/6 节 + 项目单一来源脚本（执行方中立，不限定模型）。
 * 用法：node scripts/verify-pack.js <增补包.json>
 * 退出码：0 = 可转人工抽验（可能有扣量提示）；1 = 存在必须退回的硬错误。
 *
 * 分级口径（重要，别把「扣量」当「退回」）：
 *   ERROR  = 违反清单硬性规范 → 整批退回。
 *   DEDUCT = 题干与现有题库重复 → 清单第 4 节写明「工程侧全局去重会丢弃、不计交付量」，
 *            不是格式错误，但要算清连锁影响（某个考点可能因此没补够）。
 *   WARN   = 提示人工抽验时留意，不影响接收。
 *
 * 边界：学科正确性 / 干扰项质量 / 公式语义一律不由本脚本判定（清单第 6 节，留人工抽验）。
 */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.resolve(__dirname, "..");
const WS = path.resolve(ROOT, "..");
const PACK = process.argv[2];
if (!PACK) { console.error("用法: node scripts/verify-pack.js <增补包.json>"); process.exit(2); }
let j;
try { j = JSON.parse(fs.readFileSync(PACK, "utf8")); }
catch (e) { console.error("读取/解析失败: " + e.message); process.exit(2); }

/* --- 合法考点：knowledge.js 的 ATOM_KB；题量：Q_ATOM（唯一标注源） --- */
const ctx = { console: { log() {} } }; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "knowledge.js"), "utf8"), ctx, { filename: "knowledge.js" });
const ATOMS = ctx.ATOM_KB, Q_ATOM = ctx.Q_ATOM;
const atomCount = {};
Object.values(Q_ATOM).forEach(a => atomCount[a] = (atomCount[a] || 0) + 1);

/* --- 现有题库：全局题干去重 + 按 id 找原题（验 fixes 用） --- */
const bank = JSON.parse(fs.readFileSync(path.join(ROOT, "bank.json"), "utf8"));
const { qkey } = require(path.join(ROOT, "scripts", "lib", "bank-count.js"));
const existing = new Map(), existingById = {};
Object.keys(bank).forEach(s => (bank[s] || []).forEach(c => (c.questions || []).forEach(q => {
  const k = qkey(q.q);
  if (k.length > 8) { if (!existing.has(k)) existing.set(k, []); existing.get(k).push(q); }
  existingById[q.id] = q;
})));

/* --- 从清单解析「机器规格 + 补题目标表」，数字全从清单取，不在脚本里硬编码 ---
 * 清单文件名不含模型名（执行方中立）；这里按候选名依次找，兼容历史命名。
 * 关键：找不到清单 / 规格 / 目标表必须显式报错，不能静默 return {} ——
 * 否则「总量与分布校验」会无声跳过，一个少交一大块的包也会被判成通过。 */
const CHECKLIST_NAMES = ["题库补充任务清单.md", "题库补充任务清单-交千问.md"];
let mdText = null, mdUsed = "";
for (const n of CHECKLIST_NAMES) {
  const p = path.join(WS, n);
  if (fs.existsSync(p)) { mdText = fs.readFileSync(p, "utf8"); mdUsed = n; break; }
}
/* PACK_SPEC 注释块：questions/fixes/target_atoms/target_questions/... */
const SPEC = {};
if (mdText != null) {
  const sm = /<!--\s*PACK_SPEC([\s\S]*?)-->/.exec(mdText);
  if (sm) sm[1].split("\n").forEach(l => {
    const kv = /^\s*([a-z_]+)\s*=\s*(\d+)\s*$/.exec(l);
    if (kv) SPEC[kv[1]] = +kv[2];
  });
}
/* T2 段现在是合并后的「51 个考点补到 20」单表；T3 是题型结构表（无考点 id 行）。 */
function parseTable(begin, end) {
  if (mdText == null) return {};
  const a = mdText.indexOf(begin), b = mdText.indexOf(end);
  if (a < 0 || b < 0) return {};
  const out = {};
  mdText.slice(a, b).split("\n").filter(l => /^\|\s*`/.test(l)).forEach(l => {
    const id = (l.match(/`([^`]+)`/) || [])[1];
    const m = l.match(/\|\s*(\d+)\s*\|\s*\+(\d+)\s*\|/);
    if (id && m) out[id] = +m[2];
  });
  return out;
}
const TARGET = parseTable("### T2", "### T3");       /* 一次性总包：51 考点 → 490 道 */
const targetKeys = Object.keys(TARGET);
const targetSum = targetKeys.reduce((s, k) => s + TARGET[k], 0);
const specRequired = ["questions", "fixes", "target_atoms", "target_questions", "tolerance"];
const specOk = specRequired.every(k => Number.isFinite(SPEC[k]));
const checklistOk = mdText != null && specOk && targetKeys.length > 0;

let nErr = 0, nDeduct = 0, nWarn = 0, nPass = 0;
const errors = [], deducts = [], warns = [];
function ok(name, cond, detail) {
  if (cond) nPass++; else { nErr++; errors.push(name + (detail ? " → " + detail : "")); }
}
function deduct(s) { nDeduct++; deducts.push(s); }
function warn(s) { nWarn++; warns.push(s); }

/* ============ 1. 顶层结构 ============ */
const qs = Array.isArray(j.questions) ? j.questions : [];
const fx = Array.isArray(j.fixes) ? j.fixes : [];
const TOP = ["batch", "generator", "notes", "questions", "fixes"];
ok("顶层 5 个键齐全", TOP.every(k => k in j));
ok("无越界顶层键", Object.keys(j).every(k => TOP.includes(k)), Object.keys(j).join(","));
ok("batch/generator/notes 非空", ["batch", "generator", "notes"].every(k => typeof j[k] === "string" && j[k].trim()));
ok("questions/fixes 是数组", Array.isArray(j.questions) && Array.isArray(j.fixes));
/* T5 那种「纯 fixes 批次」允许 0 道新题，但整包全空必须拦下（空包不该一路判通过） */
ok("增补包非空（至少 1 道新题或 1 条修正）", qs.length + fx.length > 0);
/* 工具链自检：清单读不到 / 规格缺失 / 目标表解析不出来 → 直接判失败，绝不放行「没验过」的包 */
ok("清单可解析（PACK_SPEC 规格 + 目标表非空）", checklistOk,
   checklistOk ? "" : "找不到 " + CHECKLIST_NAMES.join(" 或 ") + "，或 PACK_SPEC/T2 表解析失败 → 无法验收");
if (specOk) {
  ok("清单规格自洽：目标表考点数/题数与 PACK_SPEC 一致",
     targetKeys.length === SPEC.target_atoms && targetSum === SPEC.target_questions,
     "目标表 " + targetKeys.length + " 考点/" + targetSum + " 道 vs 规格 " + SPEC.target_atoms + "/" + SPEC.target_questions);
}

/* ============ 2. 新题逐条字段 ============ */
const perAtom = {}, answerDist = {}, stemKeys = new Map();
const allowed = ["atom", "type", "q", "options", "answer", "explanation", "src"];
const BANNED = /\$|\\[a-zA-Z]|如下图|图中|见图|下图中|图所示/;
const droppedByAtom = {};
let badAtom = 0, badType = 0, badAns = 0, badOpts = 0, badQ = 0, badExp = 0,
    hasId = 0, badSrc = 0, extraField = 0, badHolder = 0, banOptExp = 0, dupInPack = 0;

qs.forEach((q, i) => {
  const tag = "Q" + (i + 1) + "(" + (q.atom || "?") + ")";
  Object.keys(q).forEach(k => { if (!allowed.includes(k)) extraField++; });
  if ("id" in q) hasId++;

  if (!q.atom || !ATOMS[q.atom] || q.atom === "general") { badAtom++; warn(tag + " atom 非法或为 general: " + q.atom); }
  else perAtom[q.atom] = (perAtom[q.atom] || 0) + 1;

  if (!["single", "multi", "judge"].includes(q.type)) badType++;
  const ans = String(q.answer == null ? "" : q.answer);
  if (q.type === "single" && !/^[A-D]$/.test(ans)) badAns++;
  if (q.type === "multi" && (!/^[A-D]{2,4}$/.test(ans) || ans !== ans.split("").sort().join(""))) badAns++;
  if (q.type === "judge" && !/^[AB]$/.test(ans)) badAns++;
  answerDist[ans] = (answerDist[ans] || 0) + 1;

  const o = q.options || {}, keys = Object.keys(o);
  const expected = q.type === "judge" ? ["A", "B"] : ["A", "B", "C", "D"];
  if (JSON.stringify(keys.slice().sort()) !== JSON.stringify(expected.slice().sort())) badOpts++;
  else if (new Set(Object.values(o).map(v => String(v).trim())).size !== keys.length) badOpts++;
  if (q.type === "judge" && (o.A !== "正确" || o.B !== "错误")) badOpts++;
  Object.values(o).forEach(v => { if (BANNED.test(String(v))) banOptExp++; });

  const stem = String(q.q || "");
  if (!stem || BANNED.test(stem)) badQ++;
  /* 占位括号兼容三种历史写法：（　　）/ （    ）/ (    )；
     现有 1156 道判断题里 808 道用「全角括号+半角空格」，只认一种会误杀。 */
  if (!/[（(][\s\u3000]*[）)]\s*$/.test(stem)) badHolder++;
  const exp = String(q.explanation || "").trim();
  if (exp.length < 20) badExp++;
  if (BANNED.test(exp)) banOptExp++;
  if (!q.src || typeof q.src !== "string") badSrc++;

  const k = qkey(stem);
  if (k.length > 8) {
    if (stemKeys.has(k)) { dupInPack++; warn(tag + " 批次内重复题干，与 " + stemKeys.get(k)); }
    else stemKeys.set(k, tag);
    if (existing.has(k)) {
      const hit = existing.get(k)[0];
      /* 只报扣量，不判错：清单第 4 节明确重复项由工程侧去重丢弃 */
      deduct(tag + " [" + q.atom + "] 与现有 " + hit.id + " 题干重复 → 将被去重丢弃");
      droppedByAtom[q.atom] = (droppedByAtom[q.atom] || 0) + 1;
    }
  }
});

ok("无 id 字段（ID 由工程侧分配）", hasId === 0, hasId + " 个");
ok("无越界字段", extraField === 0, extraField + " 个");
ok("atom 全部合法且非 general", badAtom === 0, badAtom + " 个");
ok("type 合法", badType === 0, badType + " 个");
ok("answer 格式与 type 匹配", badAns === 0, badAns + " 个");
ok("options 键完整且文字互不重复", badOpts === 0, badOpts + " 个");
ok("题干无 LaTeX/反斜杠/图形引用", badQ === 0, badQ + " 个");
ok("选项与解析也无 LaTeX/图形引用", banOptExp === 0, banOptExp + " 个");
ok("选择题题干带占位括号", badHolder === 0, badHolder + " 个");
ok("解析均 ≥20 字", badExp === 0, badExp + " 个");
ok("新增题均有 src", badSrc === 0, badSrc + " 个");
ok("批次内题干无重复", dupInPack === 0, dupInPack + " 组");

/* ============ 3. 一次性总包：总量 + 目标考点分布 ============
 * 与旧「按批严格等于」不同：总包允许 T3 的 90 道题型题落在**目标表之外**的已达标考点
 * （化学多选、判断题补偏斜），所以对目标表只做「每个考点 >= 需求」检查，不禁止额外考点。 */
const pKeys = Object.keys(perAtom);
const tol = specOk ? SPEC.tolerance : 5;
let phase = "一次性总包(FULL)";
/* 旧版分批包（如第 01 批 96 道）不再单独验收：明确提示并入总包，不刷一屏「缺 26 个考点」的噪音。
   判据：题数不足规格的一半，且 fixes 也不足一半。 */
const looksLegacy = specOk && qs.length < SPEC.questions * 0.5 && fx.length < SPEC.fixes * 0.5;
if (looksLegacy) {
  phase = "旧分批包（已废止的分批口径）";
  nErr++; errors.push("这是旧版分批包（" + qs.length + " 道/" + fx.length + " fix），新口径要求一次性总包 " +
    SPEC.questions + " 道/" + SPEC.fixes + " fix；请把合规内容并入总包后重交，不要单独验收");
}
let isFull = false;
if (specOk && !looksLegacy) {
  isFull = true;
  ok("新题总量 = " + SPEC.questions + " ±" + tol,
     Math.abs(qs.length - SPEC.questions) <= tol, "实际 " + qs.length);
  ok("fixes 总量 = " + SPEC.fixes + " ±" + tol,
     Math.abs(fx.length - SPEC.fixes) <= tol, "实际 " + fx.length);
  const missing = targetKeys.filter(k => !(k in perAtom));
  ok("T2 全部 " + SPEC.target_atoms + " 个目标考点都有补题", missing.length === 0,
     missing.length ? "缺 " + missing.length + " 个: " + missing.slice(0, 8).join(",") : "");
  const short = [];
  targetKeys.forEach(k => { if ((perAtom[k] || 0) < TARGET[k]) short.push(k + ":需" + TARGET[k] + "/实际" + (perAtom[k] || 0)); });
  ok("T2 每个考点补题数 >= 需补列", short.length === 0,
     short.length ? short.length + " 个不足: " + short.slice(0, 8).join("; ") : "");
  /* T3 题型结构：化学多选题与判断题的存在性（只提示，不硬卡具体章节分布） */
  const chemMulti = qs.filter(q => q.type === "multi" && ATOMS[q.atom] && ATOMS[q.atom].subject === "大学化学").length;
  const judgeN = qs.filter(q => q.type === "judge").length;
  if (chemMulti === 0 && qs.length > 200) warn("未见大学化学多选题（T3 要求 60 道）");
  if (judgeN === 0 && qs.length > 200) warn("未见判断题（T3 要求 30 道）");
  /* T4：扩写短解析的 fix 数量 */
  const expFix = fx.filter(f => f.field === "explanation").length;
  if (Number.isFinite(SPEC.short_exp_fixes) && Math.abs(expFix - SPEC.short_exp_fixes) > tol)
    ok("T4 短解析扩写 = " + SPEC.short_exp_fixes + " ±" + tol, false, "实际 " + expFix);
  const optFix = fx.filter(f => /^options\.[A-D]$/.test(f.field || "")).length;
  if (optFix < 2) warn("选项修正仅 " + optFix + " 条（T1 应为 2 条）");
} else if (!specOk) {
  phase = "规格缺失，跳过总量校验";
  warn("清单无 PACK_SPEC，无法核验总量；仅执行逐题字段校验");
}
/* specOk && looksLegacy：phase 已在上面标为「旧分批包」，总量校验按设计跳过，不再刷噪音 */

/* 答案分布：按题型分别判，别把 multi/judge 混进单选的 A–D 均匀性 */
const types = [...new Set(qs.map(q => q.type))];
const singleQs = qs.filter(q => q.type === "single");
if (singleQs.length) {
  const d = {}; singleQs.forEach(q => d[q.answer] = (d[q.answer] || 0) + 1);
  ok("单选答案 A/B/C/D 各占 25%±10%",
     ["A", "B", "C", "D"].every(a => (d[a] || 0) >= singleQs.length * 0.15 && (d[a] || 0) <= singleQs.length * 0.35),
     JSON.stringify(d));
}

/* ============ 4. fixes：按 field 类型分别校验，不得动答案 ============
 * 清单里 fixes 有两类，不能只按 T1 的 options.C 硬编码：
 *   - options.[A-D]：T1 修选项重复 → 必须模拟改后与其余三个选项 + 正确答案比对
 *   - explanation / q：T5 扩写短解析等 → 校验长度/禁用字符，不涉选项唯一性
 * 后续批次（T5 有 256 条 explanation fix）走同一套工具，别让工具只认第 01 批。 */
let fixBad = [];
fx.forEach(f => {
  if (!f.id || !existingById[f.id]) { fixBad.push(f.id + ": 题库里找不到该题"); return; }
  if (f.answerChanged === true || "answer" in f) { fixBad.push(f.id + ": 涉及改答案，需人工复核"); return; }
  if (!f.value || typeof f.value !== "string" || BANNED.test(f.value)) {
    fixBad.push(f.id + ": value 为空或含禁用字符"); return;
  }
  if (!f.reason) fixBad.push(f.id + ": 缺 reason");
  const orig = existingById[f.id];
  const mOpt = /^options\.([A-D])$/.exec(f.field || "");
  if (mOpt) {
    const letter = mOpt[1];
    const after = Object.assign({}, orig.options, { [letter]: f.value });
    const vals = Object.values(after).map(v => String(v).trim());
    if (new Set(vals).size !== vals.length) {
      const conflict = Object.keys(after).filter(k => k !== letter && String(after[k]).trim() === String(f.value).trim());
      fixBad.push(f.id + ": 改成「" + f.value + "」后与 " + conflict.join("/") + " 仍重复");
    }
    if (String(orig.answer) === letter) fixBad.push(f.id + ": 正确答案正是 " + letter + "，改其文字等于改答案");
  } else if (f.field === "explanation") {
    if (f.value.trim().length < 20) fixBad.push(f.id + ": 扩写后解析仍 <20 字");
  } else if (f.field === "q") {
    if (!/[（(][\s\u3000]*[）)]\s*$/.test(f.value)) fixBad.push(f.id + ": 题干缺占位括号");
  } else {
    fixBad.push(f.id + ": field 非法 = " + f.field);
  }
});
ok("fixes 全部合法（选项类改后唯一 / 解析类达标）", fixBad.length === 0, fixBad.join(" | "));

/* ============ 5. 边界 ============ */
ok("未回填历史题 src（无 id 即无回填）", !qs.some(q => q.id));
ok("src 与 generator 一致（来源真实，不编造）", qs.every(q => String(q.src).startsWith(String(j.generator))),
   "样例 " + (qs[0] && qs[0].src));

/* ============ 6. 连锁影响：扣量后哪些考点没补够 ============ */
const shortfall = [];
Object.keys(droppedByAtom).forEach(a => {
  const goal = 20;   /* 一次性总包统一目标：每个目标考点补到 20 题 */
  const real = (atomCount[a] || 0) + (perAtom[a] || 0) - droppedByAtom[a];
  if (real < goal) shortfall.push("  " + a + ": 原有 " + (atomCount[a] || 0) + " + 本批 " + (perAtom[a] || 0) +
    " - 去重丢弃 " + droppedByAtom[a] + " = 实际 " + real + " 题（目标 " + goal + "，仍缺 " + (goal - real) + " 道）");
});

/* ============ 输出 ============ */
console.log("=== 题库增补包 · 工程侧机器验收 ===");
console.log("批次 " + j.batch + " | generator " + j.generator + " | 新题 " + qs.length + " | fixes " + fx.length + " | 考点 " + pKeys.length + " 个");
console.log("目标表来源: " + (mdUsed || "（未找到清单）") + " | 执行阶段判定: " + phase);
console.log("题型 " + (types.join(",") || "-") + " | 答案分布 " + JSON.stringify(answerDist));
console.log("通过 " + nPass + " 项 | 硬错误 " + nErr + " 项 | 扣量 " + nDeduct + " 道 | 提示 " + nWarn + " 条");
if (errors.length) { console.log("\n--- 必须退回（整批） ---"); errors.forEach(s => console.log("  ✗ " + s)); }
if (deducts.length) { console.log("\n--- 去重扣量（不退回，但不计交付量） ---"); deducts.forEach(s => console.log("  - " + s)); }
if (shortfall.length) { console.log("\n--- 连锁影响：扣量后未达目标 ---"); shortfall.forEach(s => console.log(s)); }
if (warns.length) { console.log("\n--- 人工抽验提示 ---"); warns.slice(0, 15).forEach(s => console.log("  ! " + s)); if (warns.length > 15) console.log("  ...共 " + warns.length + " 条"); }
console.log("\n结论: " + (nErr ? "机器验收未通过，整批退回" : "机器验收通过（扣量项按清单处理），可转人工抽验"));
console.log("注: 学科正确性 / 干扰项质量 / 公式语义不在本脚本判定范围，按清单第 6 节由人工抽验。");
process.exit(nErr ? 1 : 0);
