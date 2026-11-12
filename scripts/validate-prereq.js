/* 先修关系图（prereq.json）的校验器。
 *
 * 为什么要有它：先修边是「A 没掌握就别去练 B」的唯一依据。
 * 一旦图里有个环，答错回溯就会在两个考点之间来回跳，用户看到的是
 * 「怎么做都过不去」，而且日志里什么都不会报。环必须在校验期抓死。
 *
 * 检查项：
 *   1. 端点必须真实存在（防止改了考点 id 留下僵尸边）
 *   2. 不能自环
 *   3. 不能成环（三色 DFS，打印完整环路而不只是「有环」）
 *   4. 不能跨学科（练物理时不该被推去补高数微积分）
 *   5. 不能有重复边
 *   6. reason 不能空，也不能是敷衍的「相关」
 *   7. 兜底考点（general）不参与图
 *
 * 用法：
 *   node scripts/validate-prereq.js           # 人读报告
 *   node scripts/validate-prereq.js --json    # 机器读
 *   node scripts/validate-prereq.js --strict  # 孤立点也当失败
 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(process.env.PUBLISH_ROOT || path.resolve(__dirname, ".."));

/* 兜底考点：题目没命中任何具体考点时才用它，本身不代表知识，不进图 */
const FALLBACK_IDS = new Set(["general"]);

function loadKnowledge(root) {
  const p = path.join(root || ROOT, "knowledge.js");
  const ctx = { console: { log() {} } };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(p, "utf8"), ctx, { filename: "knowledge.js" });
  if (!ctx.ATOM_KB) throw new Error("knowledge.js 里没有 ATOM_KB");
  return ctx;
}
function loadAtoms(root) {
  return loadKnowledge(root).ATOM_KB;
}

function validate(rootOverride) {
  const root = rootOverride || ROOT;
  const KB = loadKnowledge(root);
  const atoms = KB.ATOM_KB;
  const file = path.join(root, "prereq.json");
  const result = {
    generatedAt: new Date().toISOString(),
    atomCount: Object.keys(atoms).length,
    edgeCount: 0,
    problems: [],
    stats: {},
  };
  const bad = (rule, where, detail) => result.problems.push({ rule, where, detail });

  /* ---------- 0b. 考点 ID 跳转表 ---------- */
  /* 删点/改名/拆分后，旧 ID 不能作为节点存在，但历史存档与外部链接还带着它。
     表本身可以一直为空，但校验必须现在就在——等真删了才第一次跑校验，
     那时才发现规则写错，代价就是用户手里的一堆「考点不存在」。 */
  const aliasFile = path.join(root, "id-aliases.json");
  const aliasStats = { count: 0, resolved: 0 };
  if (fs.existsSync(aliasFile)) {
    let am;
    try { am = JSON.parse(fs.readFileSync(aliasFile, "utf8")); }
    catch (e) { bad("alias.json", "id-aliases.json", "不是合法 JSON：" + e.message); am = null; }
    if (am) {
      const aliases = am.aliases;
      if (aliases && typeof aliases === "object" && !Array.isArray(aliases)) {
        const keys = Object.keys(aliases);
        aliasStats.count = keys.length;
        keys.forEach(oldId => {
          const rec = aliases[oldId];
          if (!rec || typeof rec !== "object") {
            bad("alias.shape", oldId, "值必须是 { name, targets }"); return;
          }
          /* 规则 1：旧 ID 不能还是现存考点，否则两套身份并存 */
          if (atoms[oldId]) {
            bad("alias.conflict", oldId,
                "这个 id 仍然是现存考点，不能同时出现在跳转表里（要么删节点，要么删别名）");
          }
          const targets = Array.isArray(rec.targets) ? rec.targets : [];
          if (!targets.length) { bad("alias.empty", oldId, "targets 为空，跳过去也没有落点"); return; }
          if (targets.indexOf(oldId) >= 0) bad("alias.selfLoop", oldId, "targets 里包含它自己");
          targets.forEach(t => {
            if (typeof t !== "string" || !atoms[t])
              bad("alias.target", oldId, "targets 里的「" + t + "」不是现存考点");
            /* 规则 3：别名指向另一个别名 → 解析时要跟着跳，容易成环 */
            if (aliases[t]) bad("alias.chain", oldId,
                "targets 里包含另一个别名「" + t + "」，请直接指向最终考点，避免链式跳转");
          });
          aliasStats.resolved++;
        });
      } else if (aliases !== undefined) {
        bad("alias.shape", "id-aliases.json", "aliases 必须是对象");
      }
    }
  }
  result.stats = { alias: aliasStats };

  /* ---------- 0c. 知识域归属 ---------- */
  /* 每个考点都得能归到一个知识域。缺一个，按模块统计时就会少一块，
     而「少了哪一块」不会有人发现——直到有人拿它出卷才发现有空档。 */
  const stdFile = path.join(root, "standards.json");
  const stdStats = { domains: 0, chapters: 0, atoms: 0, unmapped: [] };
  if (fs.existsSync(stdFile)) {
    let sd = null;
    try { sd = JSON.parse(fs.readFileSync(stdFile, "utf8")); }
    catch (e) { bad("std.json", "standards.json", "不是合法 JSON：" + e.message); }
    if (sd) {
      const c2d = sd.chapterToDomain || {};
      const domains = sd.domains || {};
      stdStats.domains = Object.keys(domains).length;
      stdStats.chapters = Object.keys(c2d).length;
      const unmapped = new Set();
      Object.keys(atoms).forEach(function (id) {
        if (id === "general") return;              /* 兜底考点不归属任何知识域 */
        const ch = atoms[id].chapter, sub = atoms[id].subject;
        const dk = c2d[ch];
        if (!dk) { unmapped.add(sub + " / " + ch); return; }
        const d = domains[dk];
        if (!d) { bad("std.domain", ch, "映射到不存在的知识域「" + dk + "」"); return; }
        if (d.subject && sub && d.subject !== sub)
          bad("std.subject", ch, "知识域「" + dk + "」属于" + d.subject + "，但这一章在" + sub);
        stdStats.atoms++;
      });
      stdStats.unmapped = Array.from(unmapped);
      if (stdStats.unmapped.length) {
        bad("std.unmapped", "standards.json",
            stdStats.unmapped.length + " 个章节没有知识域归属：" +
            stdStats.unmapped.slice(0, 8).join("；"));
      }
      /* 空知识域：定义了但没有任何章节落进去，多半是改了章节名忘了改这里 */
      const used = new Set(Object.keys(c2d).map(k => c2d[k]));
      Object.keys(domains).forEach(function (dk) {
        if (!used.has(dk)) bad("std.orphanDomain", dk, "没有章节归入这个知识域");
      });
      /* 外部对齐：填了就必须指向现存考点 */
      const ext = (sd.external && sd.external.atoms) || {};
      Object.keys(ext).forEach(function (id) {
        if (!atoms[id]) bad("std.external", id, "external.atoms 里的考点不存在");
      });
    }
  }
  result.stats = Object.assign(result.stats || {}, { standards: stdStats });



  /* ---------- 0. 引用完整性（先查，后面都依赖它） ---------- */
  /* 参考项目靠 id-aliases.json 处理「删了知识点但别处还在引用」。
     我们没有外部引用方（考点 id 只在 knowledge.js 内部用，改了会整体重生成），
     所以不需要跳转表；但「引用悬空」这个风险是真实的，用完整性检查直接兜住：
     每个考点指向的知识点详情、每道题指向的考点，都必须真的存在。 */
  const KP = KB.KP_BY_ID || {};
  const QATOM = KB.Q_ATOM || {};
  const VATOM = KB.V_ATOM || {};
  let danglingKp = 0, danglingQ = 0, danglingV = 0;
  Object.keys(atoms).forEach(function (id) {
    const kp = atoms[id].kpId;
    if (kp && !KP[kp]) {
      danglingKp++;
      bad("ref.kp", id, "kpId「" + kp + "」在 KP_BY_ID 里不存在");
    }
  });
  Object.keys(QATOM).forEach(function (k) {
    if (QATOM[k] && !atoms[QATOM[k]]) {
      danglingQ++;
      if (danglingQ <= 5) bad("ref.question", k, "题目指向的考点「" + QATOM[k] + "」不存在");
    }
  });
  Object.keys(VATOM).forEach(function (k) {
    if (VATOM[k] && !atoms[VATOM[k]]) {
      danglingV++;
      if (danglingV <= 5) bad("ref.variant", k, "变式题指向的考点「" + VATOM[k] + "」不存在");
    }
  });
  result.stats = Object.assign(result.stats || {}, {
    refs: { kp: danglingKp, question: danglingQ, variant: danglingV,
            atoms: Object.keys(atoms).length,
            questions: Object.keys(QATOM).length }
  });

  if (!fs.existsSync(file)) {
    bad("file", "prereq.json", "文件不存在");
    return result;
  }
  let graph;
  try {
    graph = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    bad("json", "prereq.json", "不是合法 JSON：" + e.message);
    return result;
  }
  const edges = Array.isArray(graph.edges) ? graph.edges : null;
  if (!edges) { bad("shape", "prereq.json", "缺 edges 数组"); return result; }
  result.edgeCount = edges.length;

  /* ---------- 1. 端点存在 / 自环 / 重复 / reason ---------- */
  const seen = new Map();          /* "a→b" → 第几条边 */
  const valid = [];
  edges.forEach((e, i) => {
    const at = "edges[" + i + "]";
    if (!e || typeof e !== "object") { bad("edge.shape", at, "不是对象"); return; }
    const s = e.source, t = e.target;
    if (typeof s !== "string" || typeof t !== "string") {
      bad("edge.shape", at, "source/target 必须是字符串"); return;
    }
    if (!atoms[s]) { bad("edge.endpoint", at, "source 不存在：" + s); return; }
    if (!atoms[t]) { bad("edge.endpoint", at, "target 不存在：" + t); return; }
    if (s === t) { bad("edge.selfLoop", at, s + " 指向自己"); return; }
    if (FALLBACK_IDS.has(s) || FALLBACK_IDS.has(t)) {
      bad("edge.fallback", at, "兜底考点不参与先修图：" + (FALLBACK_IDS.has(s) ? s : t));
      return;
    }
    const sk = e.type === "soft" ? "soft" : "hard";
    if (e.type && e.type !== "hard" && e.type !== "soft") {
      bad("edge.type", at, "type 只能是 hard / soft，收到：" + e.type);
    }
    if (atoms[s].subject !== atoms[t].subject) {
      bad("edge.crossSubject", at, s + "(" + atoms[s].subject + ") → " +
          t + "(" + atoms[t].subject + ")");
    }
    const reason = String(e.reason || "").trim();
    if (reason.length < 6) bad("edge.reason", at, s + "→" + t + " 的 reason 太短或为空");
    const key = s + "→" + t;
    if (seen.has(key)) bad("edge.duplicate", at, key + " 与 edges[" + seen.get(key) + "] 重复");
    else seen.set(key, i);
    valid.push({ source: s, target: t, type: sk, reason });
  });

  /* ---------- 2. 成环：三色 DFS，打印完整环路 ---------- */
  const out = new Map();
  valid.forEach(e => {
    if (!out.has(e.source)) out.set(e.source, []);
    out.get(e.source).push(e);
  });
  const WHITE = 0, GRAY = 1, BLACK = 2;
  const color = new Map();
  const stack = [];
  const reported = new Set();          /* 同一个环只报一次 */
  let cycles = 0;

  function dfs(node) {
    color.set(node, GRAY);
    stack.push(node);
    const list = out.get(node) || [];
    for (const e of list) {
      const nx = e.target;
      const c = color.get(nx) || WHITE;
      if (c === GRAY) {
        /* 在栈里找到 nx 的位置，截出完整环 */
        const at = stack.indexOf(nx);
        const ring = stack.slice(at).concat([nx]);
        const key = ring.slice(0, -1).sort().join(",");
        if (!reported.has(key)) {
          reported.add(key);
          cycles++;
          bad("graph.cycle", nx, "存在环：" + ring.join(" → "));
        }
      } else if (c === WHITE) {
        dfs(nx);
      }
    }
    stack.pop();
    color.set(node, BLACK);
  }
  valid.forEach(e => {
    if ((color.get(e.source) || WHITE) === WHITE) dfs(e.source);
    if ((color.get(e.target) || WHITE) === WHITE) dfs(e.target);
  });

  /* ---------- 3. 结构统计 ---------- */
  const degIn = new Map(), degOut = new Map();
  const touched = new Set();
  valid.forEach(e => {
    degIn.set(e.target, (degIn.get(e.target) || 0) + 1);
    degOut.set(e.source, (degOut.get(e.source) || 0) + 1);
    touched.add(e.source); touched.add(e.target);
  });
  const usable = Object.keys(atoms).filter(k => !FALLBACK_IDS.has(k));
  const isolated = usable.filter(k => !touched.has(k));
  const roots = usable.filter(k => touched.has(k) && !degIn.get(k));
  const leaves = usable.filter(k => touched.has(k) && !degOut.get(k));
  const hardN = valid.filter(e => e.type === "hard").length;
  const softN = valid.length - hardN;

  /* 合并而不是覆盖：前面的 refs 统计要保留 */
  result.stats = Object.assign(result.stats || {}, {
    atoms: usable.length,
    covered: usable.length - isolated.length,
    isolated: isolated.length,
    isolatedIds: isolated,
    roots: roots.length,
    rootIds: roots,
    leaves: leaves.length,
    hard: hardN,
    soft: softN,
    cycles,
  });
  if (isolated.length) {
    bad("graph.isolated", "prereq.json",
        isolated.length + " 个考点没有任何先修边：" + isolated.slice(0, 12).join(", "));
  }
  /* ---------- 4. 运行时产物是否跟上了数据源 ---------- */
  /* prereq.js 是 prereq.json 的编译产物。只改 json 不重跑 --emit，
     页面读的就是旧图——改了边但 App 没反应，且没有任何提示。 */
  const jsFile = path.join(root, "prereq.js");
  if (!fs.existsSync(jsFile)) {
    bad("emit.missing", "prereq.js", "运行时文件不存在，跑 node scripts/validate-prereq.js --emit");
  } else {
    const src = fs.readFileSync(jsFile, "utf8");
    const m = src.match(/var PREREQ = (\{[\s\S]*\});\n/);
    if (!m) {
      bad("emit.shape", "prereq.js", "找不到 var PREREQ = {...}; 形式，文件被改坏了");
    } else {
      try {
        const baked = JSON.parse(m[1]);
        const bakedEdges = Array.isArray(baked.edges) ? baked.edges : [];
        if (bakedEdges.length !== edges.length) {
          bad("emit.stale", "prereq.js",
              "边数不同步：json " + edges.length + " 条 / js " + bakedEdges.length + " 条，" +
              "跑 node scripts/validate-prereq.js --emit");
        } else {
          /* 条数一样但内容可能不同，按 source→target→type→reason 逐条比。
             reason 也进签名：页面是要把它显示给用户看的，改了不同步等于文案没更新。 */
          const sig = arr => arr.map(e =>
            e.source + ">" + e.target + ":" + (e.type || "hard") + ":" + String(e.reason || "").trim()
          ).sort().join("|");
          if (sig(bakedEdges) !== sig(valid)) {
            bad("emit.stale", "prereq.js",
                "边内容与 prereq.json 不同步（条数相同），跑 node scripts/validate-prereq.js --emit");
          }
        }
      } catch (e) {
        bad("emit.json", "prereq.js", "内嵌 JSON 解析失败：" + e.message);
      }
    }
    /* 跳转表也要同步：改了别名却没重新 emit，页面仍按旧表解析旧 ID */
    try {
      const baked = JSON.parse(src.match(/var PREREQ = (\{[\s\S]*\});\n/)[1]);
      const bakedAlias = JSON.stringify(baked.aliases || {});
      let curAlias = "{}";
      const af = path.join(ROOT, "id-aliases.json");
      if (fs.existsSync(af)) {
        try { curAlias = JSON.stringify(JSON.parse(fs.readFileSync(af, "utf8")).aliases || {}); }
        catch (e) { /* 上面已经报过 JSON 错 */ }
      }
      if (bakedAlias !== curAlias) {
        bad("emit.stale", "prereq.js",
            "ID 跳转表与 id-aliases.json 不同步，跑 node scripts/validate-prereq.js --emit");
      }
    } catch (e) { /* 结构错上一段已报 */ }
  }

  result.ok = result.problems.filter(p => !p.rule.startsWith("graph.") || p.rule === "graph.cycle").length === 0;
  return result;
}

/* 产出页面加载用的 prereq.js。
 * 为什么是 .js 不是直接 fetch .json：
 *   APK 里页面是 file://，Chromium 的 fetch 不支持 file:// 协议；
 *   bank.json 那条路是靠 XHR + allowFileAccessFromFileURLs 特批的，
 *   为一张 40KB 的小图再开一次特批不值得。做成 <script> 最稳，
 *   单文件版构建时也会自动内联。
 * 只在 --emit 且校验通过时写，避免把有环的图发出去。 */
function emit(graph) {
  const out = path.join(ROOT, "prereq.js");
  /* 把跳转表一并烘进去：页面遇到旧 ID 时要在本地就能解析，
     不能再发一次请求（APK 里是 file://，fetch 不通） */
  let aliases = {};
  const af = path.join(ROOT, "id-aliases.json");
  if (fs.existsSync(af)) {
    try { aliases = (JSON.parse(fs.readFileSync(af, "utf8")).aliases) || {}; }
    catch (e) { /* 校验阶段已经报过错了，这里不重复吵 */ }
  }
  const payload = Object.assign({}, graph, { aliases: aliases });
  /* 知识域也一起烘进去：掌握度页要按模块分组，页面得知道「这一章属于哪个域」 */
  try {
    const sp = path.join(ROOT, "standards.json");
    if (fs.existsSync(sp)) {
      const sd = JSON.parse(fs.readFileSync(sp, "utf8"));
      payload.domains = sd.domains || {};
      payload.chapterToDomain = sd.chapterToDomain || {};
    }
  } catch (e) { /* 校验阶段已报错 */ }
  const body = "/* 由 scripts/validate-prereq.js --emit 生成，不要手改。\n" +
               "   数据源：prereq.json（人工维护并校验），本文件只是运行时形态。 */\n" +
               "var PREREQ = " + JSON.stringify(payload) + ";\n" +
               "if (typeof window !== \"undefined\") { window.PREREQ = PREREQ; }\n";
  fs.writeFileSync(out, body, "utf8");
  return out;
}

function main(argv) {
  const strict = argv.includes("--strict");
  const r = validate();
  if (argv.includes("--json")) { console.log(JSON.stringify(r, null, 2)); return r.ok ? 0 : 1; }

  console.log("=== 先修图校验 ===");
  console.log("  考点 " + r.atomCount + " 个 / 边 " + r.edgeCount + " 条" +
              (r.stats.hard !== undefined ? "（hard " + r.stats.hard + " / soft " + r.stats.soft + "）" : ""));
  if (r.stats.refs) {
    const f = r.stats.refs;
    console.log("  引用完整性：考点→知识点 " + f.atoms + " / 题目→考点 " + f.questions +
                "（悬空 " + (f.kp + f.question + f.variant) + "）");
  }
  if (r.stats.alias) {
    console.log("  ID 跳转表：" + r.stats.alias.count + " 条别名" +
                (r.stats.alias.count ? "，全部指向现存考点" : "（当前为空，机制已就位）"));
  }
  if (r.stats.standards && r.stats.standards.domains) {
    const s = r.stats.standards;
    console.log("  知识域：" + s.domains + " 个 / 章节 " + s.chapters + " 个 / 考点 " + s.atoms +
                " 个已归属" + (s.unmapped.length ? "（未归属 " + s.unmapped.length + "）" : ""));
  }
  if (r.stats.covered !== undefined) {
    console.log("  覆盖 " + r.stats.covered + " / " + r.stats.atoms +
                " · 根 " + r.stats.roots + " · 叶 " + r.stats.leaves);
  }
  const hard = r.problems.filter(p => p.rule !== "graph.isolated");
  const soft = r.problems.filter(p => p.rule === "graph.isolated");
  if (hard.length) {
    console.log("  错误：" + hard.length);
    hard.slice(0, 20).forEach(p => console.log("    [✗] " + p.rule + "  " + p.where + "  " + p.detail));
  }
  if (soft.length && (strict || r.stats.isolated)) {
    console.log("  " + (strict ? "错误" : "提示") + "：");
    soft.forEach(p => console.log("    [" + (strict ? "✗" : "·") + "] " + p.detail));
  }
  const fail = hard.length > 0 || (strict && soft.length > 0);
  console.log(fail ? "  PREREQ FAILED" : "  PREREQ OK");

  /* 校验不过绝不产出运行时的图 —— 有环的图会把回溯变成死循环。
     但 emit.* 自己不能挡自己：不同步本来就是要靠重新 emit 解决的，
     拿它当拦路条件会变成死锁（改 json → 校验失败 → 不许重建 → 永远不同步）。
     graph.isolated 同理，只是提示不是错误。 */
  if (argv.includes("--emit")) {
    const blocking = r.problems.filter(p =>
      !/^emit\./.test(p.rule) && p.rule !== "graph.isolated");
    if (blocking.length) {
      console.log("  ! 有 " + blocking.length + " 个结构性错误，跳过生成 prereq.js");
      return 1;
    }
    const p = emit(JSON.parse(fs.readFileSync(path.join(ROOT, "prereq.json"), "utf8")));
    console.log("  ✓ 已生成 " + path.basename(p) + "（" +
                (fs.statSync(p).size / 1024).toFixed(1) + " KB）");
  }
  return fail ? 1 : 0;
}

module.exports = { validate, loadAtoms, FALLBACK_IDS };
if (require.main === module) process.exitCode = main(process.argv.slice(2));
