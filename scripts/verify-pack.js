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

/* --- 从清单解析补题目标表（T2 补到 10 / T3 补到 20），避免手抄漂移 ---
 * 清单文件名不含模型名（执行方中立）；这里按候选名依次找，兼容历史命名。
 * 关键：找不到清单必须显式报错，不能静默 return {} —— 否则「分布校验」会无声跳过，
 * 一个题数不对的包也会被判成通过（这类静默失效没有任何现象，最危险）。 */
const CHECKLIST_NAMES = ["题库补充任务清单.md", "题库补充任务清单-交千问.md"];
let mdText = null, mdUsed = "";
for (const n of CHECKLIST_NAMES) {
  const p = path.join(WS, n);
  if (fs.existsSync(p)) { mdText = fs.readFileSync(p, "utf8"); mdUsed = n; break; }
}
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
const T2 = parseTable("### T2", "### T3");
const T3 = parseTable("### T3", "### T4");
const checklistOk = mdText != null && Object.keys(T2).length > 0 && Object.keys(T3).length > 0;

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
/* 工具链自检：清单读不到 / 目标表解析不出来 → 直接判失败，绝不放行「没验过分布」的包 */
ok("清单可解析（T2/T3 目标表非空）", checklistOk,
   checklistOk ? "" : "找不到 " + CHECKLIST_NAMES.join(" 或 ") + "，或目标表为空 → 分布校验无法执行");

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
  if (!/（　　）|\(\s{4}\)/.test(stem)) badHolder++;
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

/* ============ 3. 考点分布 vs 清单目标表（自动判 T2 / T3 / 其它） ============ */
const pKeys = Object.keys(perAtom), t2Keys = Object.keys(T2);
const allTarget = Object.assign({}, T2); Object.keys(T3).forEach(k => allTarget[k] = (allTarget[k] || 0) + T3[k]);
let target = null, phase = "自定义";
if (pKeys.length === t2Keys.length && t2Keys.every(k => k in perAtom)) { target = T2; phase = "T2(补到10)"; }
else if (pKeys.length === Object.keys(allTarget).length && Object.keys(allTarget).every(k => k in perAtom)) { target = allTarget; phase = "T2+T3(补到20)"; }
if (target) {
  ok("[" + phase + "] 覆盖目标表全部考点", Object.keys(target).every(k => k in perAtom),
     Object.keys(target).filter(k => !(k in perAtom)).join(","));
  ok("[" + phase + "] 无目标表之外的考点", pKeys.every(k => k in target), pKeys.filter(k => !(k in target)).join(","));
  const mm = [];
  Object.keys(target).forEach(k => { if ((perAtom[k] || 0) !== target[k]) mm.push(k + ":期望" + target[k] + "/实际" + (perAtom[k] || 0)); });
  ok("[" + phase + "] 每个考点题数严格等于目标", mm.length === 0, mm.join("; "));
} else {
  warn("考点集合不对应清单 T2/T3 整批目标（" + pKeys.length + " 个），跳过分布校验；适用于分批交付");
}

/* 答案分布（仅当全为单选时按 A–D 均匀判；混合题型只记录） */
const types = [...new Set(qs.map(q => q.type))];
if (types.length === 1 && types[0] === "single") {
  ok("单选答案 A/B/C/D 各占 25%±10%",
     ["A", "B", "C", "D"].every(a => (answerDist[a] || 0) >= qs.length * 0.15 && (answerDist[a] || 0) <= qs.length * 0.35),
     JSON.stringify(answerDist));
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
    if (!/（　　）|\(\s{4}\)/.test(f.value)) fixBad.push(f.id + ": 题干缺占位括号");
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
  const goal = phase === "T2(补到10)" ? 10 : 20;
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
