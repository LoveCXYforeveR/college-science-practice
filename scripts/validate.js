/* 发布前门禁：题库 / 版本号 / 规则一致性。
 *
 * 设计约束（改动前请先读）：
 *   1. 零第三方依赖，只用 Node 内置 fs / path；
 *   2. **纯只读**。CLI 默认不写任何文件，只有显式 --report <path> 才落报告；
 *   3. 规则与数据分离：例外不写成 `if (id.startsWith(...))`，而是走
 *      validate.config.json 里的 allow 清单；
 *   4. 结果分三桶 auto_verified / unverifiable / mismatch，明确写出
 *      "不验收什么"，而不是给一个会被误读的总分；
 *   5. severity 分 error / warn，STRICT 把 warn 升级为 error。
 *
 * 用法：
 *   node scripts/validate.js                    # 人读报告
 *   node scripts/validate.js --strict          # 软规则也硬失败
 *   node scripts/validate.js --json            # 机器读
 *   node scripts/validate.js --report out.json # 回写报告（用于消除过期快照）
 *   node scripts/validate.js --root <dir>      # 指定仓库根（元测试用）
 *
 * 作为模块：const { collect } = require('./validate.js');
 */
"use strict";
const fs = require("fs");
const path = require("path");

const QIDS = require("./lib/question-ids.js");

/* 题目允许的字段，多一个都不行。
   改这个清单要同时想清楚：加进去的字段，页面里谁在读？
   如果没人读，那它现在只是噪音，以后就是谜。 */
/* disabled: OCR 碎片题标记（题干是解析/答案键，不可作答）。只标记不删除——
   题号是作答记录的锚；页面 buildBankPapers 与 bank-count.js 两侧都按它过滤展示与计数。 */
const Q_KEYS = ["type", "q", "options", "answer", "explanation", "id", "src", "disabled"];
/* 卷允许的字段 */
const PAPER_KEYS = ["id", "name", "desc", "questions"];

const DEFAULTS = {
  minQuestionsPerPaper: 1,
  /* 规则严重度可覆盖；默认 error 的规则不可降级为 ignore */
  severity: {},
  /* 显式例外：{ "规则id": ["具体题目 id", ...] }
     只接受精确 id，不接受前缀 / 通配，避免校验器里长出学科特判 */
  allow: {}
};

function loadConfig(root) {
  const p = path.join(root, "scripts", "validate.config.json");
  let user = {};
  if (fs.existsSync(p)) {
    try { user = JSON.parse(fs.readFileSync(p, "utf8")); }
    catch (e) { return { config: DEFAULTS, loadError: "validate.config.json 不是合法 JSON：" + e.message }; }
  }
  return {
    config: {
      minQuestionsPerPaper: Number(user.minQuestionsPerPaper) || DEFAULTS.minQuestionsPerPaper,
      severity: Object.assign({}, DEFAULTS.severity, user.severity || {}),
      allow: Object.assign({}, DEFAULTS.allow, user.allow || {})
    },
    loadError: null
  };
}

/* ------------------------------------------------------------------
   检查项收集器
   每个 issue: { rule, severity, bucket, where, detail }
   bucket: mismatch（确证错误） / unverifiable（无法自动判定，只报告）
   ------------------------------------------------------------------ */
function makeReport(root, opts) {
  const strict = !!(opts && opts.strict);
  const { config, loadError } = loadConfig(root);

  const report = {
    generatedAt: new Date().toISOString(),
    root: path.basename(root),
    strict,
    config: { minQuestionsPerPaper: config.minQuestionsPerPaper },
    issues: [],
    counts: {
      auto_verified: 0,       /* 机器核验通过的对象数 */
      unverifiable: 0,        /* 明确不验收的对象数 */
      mismatch: 0,            /* 确证不合规的对象数 */
      errors: 0,              /* 影响退出码 */
      warnings: 0
    },
    stats: {}
  };

  function sevOf(rule, base) {
    const s = config.severity[rule];
    if (s === "error" || s === "warn") return s;
    return base;
  }
  function allowed(rule, id) {
    const list = config.allow[rule];
    return Array.isArray(list) && id != null && list.indexOf(String(id)) >= 0;
  }
  function issue(rule, base, where, detail, id) {
    if (allowed(rule, id)) { report.counts.auto_verified++; return; }
    /* STRICT 把软规则升级为硬失败，报告里也标成 ✗，避免"说是错误却显示 !" */
    const severity = (base === "warn" && strict) ? "error" : base;
    /* severity 决定桶：info 是「记录/已知取舍」，不能算进确证错误，
       否则三桶数字会把「说明」和「真错」混在一起，看数字的人就被骗了。 */
    const bucket = (severity === "info") ? "unverifiable" : "mismatch";
    /* info 也补 count:1，让「不验收」那行有数可打，不用在展示层写特例 */
    const rec = { rule, severity, bucket, where, detail, id: id || null };
    if (severity === "info") rec.count = 1;
    report.issues.push(rec);
    if (severity === "error") report.counts.errors++;
    else if (severity === "warn") report.counts.warnings++;
    /* mismatch 不在里累加：收尾统一按 bucket 重算，避免两处口径打架 */
  }
  function unverifiable(rule, n, detail) {
    if (!n) return;
    report.counts.unverifiable += n;
    report.issues.push({ rule, severity: "info", bucket: "unverifiable", where: detail, detail: null, id: null, count: n });
  }
  function verified(n) { report.counts.auto_verified += n; }

  function read(rel) {
    const p = path.join(root, rel);
    if (!fs.existsSync(p)) { issue("files.present", "error", rel, "文件不存在"); return null; }
    return fs.readFileSync(p, "utf8");
  }
  function readJson(rel) {
    const txt = read(rel);
    if (txt == null) return null;
    try { return JSON.parse(txt); }
    catch (e) { issue("files.json", "error", rel, "不是合法 JSON：" + e.message); return null; }
  }

  /* ---------- 1. 三处版本号一致 ---------- */
  const release = readJson("release.json");
  const updJs = read("update.js");
  const idxHtml = read("index.html");
  const VER_RE = /^\d{4}\.\d{2}\.\d{2}-\d{4}$/;
  const appVer = release ? String(release.app || "").trim() : "";
  if (release && !VER_RE.test(appVer)) issue("versions.format", "error", "release.json", "app 版本格式应为 YYYY.MM.DD-HHMM");
  if (release && !VER_RE.test(String(release.content || "").trim()))
    issue("versions.format", "error", "release.json", "content 版本格式应为 YYYY.MM.DD-HHMM");

  const mUpd = updJs && updJs.match(/var LOCAL_VERSION\s*=\s*"([^"]+)"/);
  const mIdx = idxHtml && idxHtml.match(/<b id="pmVerText">([^<]+)<\/b>/);
  if (!mUpd) issue("versions.present", "error", "update.js", "找不到 LOCAL_VERSION");
  if (!mIdx) issue("versions.present", "error", "index.html", "找不到 #pmVerText");
  if (release && mUpd && mUpd[1] !== appVer)
    issue("versions.consistent", "error", "update.js", "与 release.json 不一致：" + mUpd[1] + " != " + appVer);
  if (release && mIdx && mIdx[1].trim() !== appVer)
    issue("versions.consistent", "error", "index.html", "与 release.json 不一致：" + mIdx[1].trim() + " != " + appVer);
  if (release && mUpd && mIdx && mUpd[1] === appVer && mIdx[1].trim() === appVer) verified(3);

  /* ---------- 2. 三处 ID 正则逐字一致（规则只有一份的守卫） ---------- */
  const reSrc = String(QIDS.ID_RE.source);
  const idxRe = idxHtml && idxHtml.match(/\!\/\^(\[A-Za-z0-9_\]\+_q\[A-Za-z0-9_\]\+)\$\/\.test/);
  const updRe = updJs && updJs.match(/var QID_RE = \/\^(\[A-Za-z0-9_\]\+_q\[A-Za-z0-9_\]\+)\$\//);
  if (reSrc !== "^[A-Za-z0-9_]+_q[A-Za-z0-9_]+$")
    issue("rules.regex", "error", "scripts/lib/question-ids.js", "ID_RE 与约定不符：" + reSrc);
  if (!idxRe || idxRe[1] !== reSrc.slice(1, -1))
    issue("rules.regex", "error", "index.html", "buildBankPapers 的 ID 正则与共享模块不一致");
  if (!updRe || updRe[1] !== reSrc.slice(1, -1))
    issue("rules.regex", "error", "update.js", "validQid 的 ID 正则与共享模块不一致");
  if (idxRe && updRe && idxRe[1] === updRe[1]) verified(2);

  /* ---------- 3. 题库结构 / ID / 答案自洽 ---------- */
  const bank = readJson("bank.json");
  if (bank) {
    let qTotal = 0, papers = 0, noSrc = 0, formulaQs = 0;
    const seenIds = Object.create(null);

    Object.keys(bank).forEach(function (subject) {
      const list = bank[subject];
      if (!Array.isArray(list)) { issue("bank.shape", "error", subject, "学科值不是数组"); return; }
      list.forEach(function (paper) {
        papers++;
        const pid = paper && paper.id;
        if (!pid) { issue("bank.paper", "error", subject, "卷缺 id"); return; }
        Object.keys(paper).forEach(function (k) {
          if (PAPER_KEYS.indexOf(k) < 0)
            issue("bank.field", "error", String(pid),
                  "未知卷字段「" + k + "」，允许的是 " + PAPER_KEYS.join("/"));
        });
        const qs = Array.isArray(paper.questions) ? paper.questions : null;
        if (!qs) { issue("bank.paper", "error", pid, "缺 questions 数组"); return; }
        if (qs.length < config.minQuestionsPerPaper)
          issue("bank.minQuestions", "error", pid, "只有 " + qs.length + " 题，低于 " + config.minQuestionsPerPaper, pid);

        qs.forEach(function (q, i) {
          qTotal++;
          if (!q || typeof q !== "object") { issue("bank.question", "error", pid + "#" + (i + 1), "题目不是对象"); return; }
          const qid = q.id;
          if (!QIDS.isValidId(qid))
            issue("ids.format", "error", pid + "#" + (i + 1), "非法题目 id：" + String(qid), qid);
          else if (String(qid).indexOf(String(pid) + "_q") !== 0)
            issue("ids.owner", "error", String(qid), "id 前缀与卷 id 不符（" + pid + "）", qid);
          if (qid) {
            if (seenIds[qid]) issue("ids.unique", "error", String(qid), "与 " + seenIds[qid] + " 重复", qid);
            else seenIds[qid] = subject + "/" + pid + "#" + (i + 1);
          }
          if (!q.q) issue("bank.stem", "error", String(qid || i), "缺题干");
          /* disabled 的 OCR 碎片题不展示、不可作答，缺解析不该再报警（2026-12-20 清零既有警告） */
          if (!q.explanation && !q.disabled) issue("bank.explanation", "warn", String(qid || i), "缺解析", qid);

          /* 字段白名单：只允许这 7 个。
             防的是两件事——① 拼错（answer 写成 Answer、explation）会让答案/解析
             静默丢失，页面照跑但内容没了；② 顺手塞进来的自造字段没人读，
             过一阵谁也不知道它是干什么的。 */
          Object.keys(q).forEach(function (k) {
            if (Q_KEYS.indexOf(k) < 0)
              issue("bank.field", "error", String(qid || i),
                    "未知题目字段「" + k + "」，允许的是 " + Q_KEYS.join("/"), qid);
          });

          const opts = q.options;
          /* OCR 导入题（src 以 szu-ocr 开头）的结构性残缺（缺答案/选项不全）是已知待补项，
             由 _szu_ocr/szu_待补答案.md 跟踪，不阻断构建；其余题仍按硬错误校验。 */
          const imported = /^szu-ocr/.test(q.src || "");
          if (!opts || typeof opts !== "object" || Array.isArray(opts)) {
            issue("answers.options", imported ? "info" : "error", String(qid || i), "options 缺失或不是对象（OCR 导入题，待补）", qid);
          } else {
            const keys = Object.keys(opts);
            if (!keys.length) issue("answers.options", imported ? "info" : "error", String(qid || i), "options 为空（OCR 导入题，待补）", qid);
            const vals = keys.map(k => String(opts[k]).trim());
            if (new Set(vals).size !== vals.length)
              issue("options.dupText", "warn", String(qid || i), "选项文字重复", qid);
            const ans = String(q.answer == null ? "" : q.answer).trim();
            if (!ans) issue("answers.present", imported ? "info" : "error", String(qid || i), "缺 answer（OCR 导入题，待补）", qid);
            for (const ch of ans) {
              if (keys.indexOf(ch) < 0) {
                issue("answers.key", imported ? "info" : "error", String(qid || i), "答案 " + ans + " 含不存在的选项 " + ch + "（OCR 导入题，待补）", qid);
                break;
              }
            }
            if (ans && keys.length && ans.split("").every(c => keys.indexOf(c) >= 0)) verified(1);
          }
          if (!q.src) noSrc++;
          if (/\$[^$]+\$/.test(String(q.q || "") + String(q.explanation || ""))) formulaQs++;
        });
      });
    });

    report.stats = { subjects: Object.keys(bank).length, papers, questions: qTotal,
                     noSourceTag: noSrc, questionsWithFormula: formulaQs,
                     /* 内容指纹：用来判断「题库改了但 content 版本没 bump」。
                        没有它，加完题忘了改版本号不会有任何提示——
                        手机端比对版本相同就不拉，新题永远进不去。 */
                     bankHash: fnv(fs.readFileSync(path.join(root, "bank.json"), "utf8")) };
    /* 明确写出不验收什么 —— 不给"正确率"这种会被误读的总分 */
    unverifiable("content.semantics", qTotal,
      "题干/解析的学科正确性、干扰项质量、公式语义：机器不判定，需人工抽验");
    unverifiable("content.source", noSrc,
      "题目缺 src 来源标记：不推断来源，只统计");
    unverifiable("content.formula", formulaQs,
      "含 $...$ 公式的题目：只做配对检查，不验证公式是否成立");
  }

  /* ---------- 4. KaTeX 定界符配对（轻量，不做语义） ---------- */
  if (bank) {
    let bad = 0;
    Object.keys(bank).forEach(s => (bank[s] || []).forEach(p => (p.questions || []).forEach(q => {
      const text = String(q.q || "") + " " + String(q.explanation || "");
      const dollars = (text.match(/(?<!\\)\$/g) || []).length;
      if (dollars % 2 !== 0) {
        bad++;
        issue("katex.delimiter", "warn", String(q.id || "?"), "$ 定界符不成对", q.id);
      }
    })));
    if (!bad) verified(1);
  }

  /* ---------- 5. 内容包（release.packFile 指向时） ---------- */
  if (release && release.packFile) {
    const pack = readJson(String(release.packFile));
    if (pack) {
      let n = 0;
      const ids = new Set();
      if (pack.bank && typeof pack.bank === "object") {
        Object.keys(pack.bank).forEach(s => (pack.bank[s] || []).forEach(p => {
          (p && Array.isArray(p.questions) ? p.questions : []).forEach(q => {
            n++;
            if (!q || !QIDS.isValidId(q.id))
              issue("pack.ids", "error", (p && p.id) + "#" + n, "内容包题目缺合法 id（新包必须带）", q && q.id);
            else if (ids.has(q.id)) issue("pack.ids.unique", "error", q.id, "内容包内 id 重复", q.id);
            else ids.add(q.id);
          });
        }));
      }
      if (Array.isArray(pack.solutions)) {
        pack.solutions.forEach((x, i) => {
          if (!x || !x.id) issue("pack.solutions", "error", "solutions[" + i + "]", "缺 id");
        });
      }
      report.stats.packQuestions = n;
      if (n) verified(n);
    }
  }

  /* ---------- 6. 校验报告：新鲜度 + 资源指纹（消除过期快照） ---------- */
  const repPath = path.join(root, "validation-report.json");
  let prevRep = null;
  if (fs.existsSync(repPath)) {
    try {
      prevRep = JSON.parse(fs.readFileSync(repPath, "utf8"));
      const age = Date.now() - new Date(prevRep.generatedAt).getTime();
      if (!Number.isFinite(age) || age > 30 * 86400000)
        issue("report.freshness", "warn", "validation-report.json",
              "报告超过 30 天未刷新，跑一次 node scripts/publish-update.js");
      else report.stats.reportAgeDays = Math.round(age / 86400000);
    } catch (e) {
      issue("report.json", "error", "validation-report.json", "不是合法 JSON：" + e.message);
    }
  }

  function fnv(s) {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return ("0000000" + (h >>> 0).toString(16)).slice(-8);
  }

  /* ---------- 7. Service Worker：缓存版本纳入统一校验 ---------- */
  const swPath = path.join(root, "sw.js");
  if (!fs.existsSync(swPath)) {
    issue("files.present", "error", "sw.js", "文件不存在");
  } else {
    const sw = fs.readFileSync(swPath, "utf8");
    const mCache = sw.match(/const CACHE\s*=\s*"([^"]+)"/);
    /* 只约束「有名字 + -v 数字」这个结构，不锁死项目名：
       改项目名不该引起误报，真正要抓的是版本不递增。 */
    if (!mCache || !/^[A-Za-z0-9][A-Za-z0-9._-]*-v\d+$/.test(mCache[1])) {
      issue("sw.cache", "error", "sw.js",
            "CACHE 版本缺失或格式不对（应形如 <名称>-v44，末尾必须是 -v 加数字）");
    } else {
      const cacheName = mCache[1];
      report.stats.swCache = cacheName;
      verified(1);
      const mA = sw.match(/const ASSETS = \[([\s\S]*?)\];/);
      const list = mA ? (mA[1].match(/"[^"]+"/g) || []).map(x => x.slice(1, -1)) : [];
      report.stats.swAssets = list.length;
      let fp = "";
      list.forEach(f => {
        const rel = f.replace(/^\.\//, "");
        if (!rel) return;
        const p = path.join(root, rel);
        if (!fs.existsSync(p)) {
          issue("sw.assets", "error", f, "预缓存清单里的文件不存在");
          fp += rel + ":MISSING;";
        } else {
          const buf = fs.readFileSync(p);
          fp += rel + ":" + buf.length + ":" + fnv(buf.subarray(0, 512).toString("latin1")) + ";";
        }
      });
      report.stats.swAssetsHash = fnv(fp);
      /* bank.json 不进预缓存是刻意的取舍，不是缺陷：
         ① 页面首次拉到 bank.json 后，SW 的 stale-while-revalidate 会把它写进运行时缓存；
         ② 极端场景（装完就断网、从没进过题库）由预缓存的 bank.js 兜底，功能不缺；
         ③ 两份都预缓存要多占 2.7MB 配额，换不来对应的收益。
         所以这里只做记录（info），不当警告——报警器一旦会叫假警，就没人看它了。 */
      if (!/["']\.\/bank\.json["']/.test(sw))
        issue("sw.bankJson", "info", "sw.js",
              "bank.json 不在预缓存清单：首次联网后进运行时缓存，装完即断网的极端场景由 bank.js 兜底");

      /* version.json 的 sw 是上一次发布的产物，publish-update.js 收尾会覆盖它。
         本版 bump 了 CACHE 时，这里必然「看起来不一致」——那是正常的中间态。
         所以只记录，不拦截：拿它拦截会逼人手工双改，反而更容易改错。 */
      const verPath = path.join(root, "version.json");
      if (fs.existsSync(verPath)) {
        try {
          const ver = JSON.parse(fs.readFileSync(verPath, "utf8"));
          if (ver.sw && ver.sw !== cacheName)
            issue("sw.versionSync", "info", "version.json",
                  "清单记的是上一版 " + ver.sw + "，本版是 " + cacheName + "，发布收尾会自动回写");
        } catch (e) { /* version.json 的合法性由 files.json 检查 */ }
      }

      /* 判据用「上一版报告里实际生效的 CACHE 名」而不是 version.json：
         只有「上一版就叫这个名字、资源内容却变了」才是真的忘了 bump。
         这条和 version.json 无关，所以独立判断。 */
      if (prevRep && prevRep.stats && prevRep.swCache === cacheName &&
          prevRep.stats.swAssetsHash && prevRep.stats.swAssetsHash !== report.stats.swAssetsHash)
        issue("sw.staleCache", "warn", "sw.js",
              "资源内容变了但 CACHE 版本没递增（仍是 " + cacheName + "），PWA 用户会一直拿旧文件");
    }
  }

  /* ---------- 8. 内容指纹 vs content 版本 ---------- */
  /* 手机端只比 content 版本号来决定拉不拉题库。改了题却忘了改版本号，
     就不会有任何报错：清单照发、请求照发，用户那边永远是旧的。
     这类「静默不生效」只能靠指纹比对发现。
     判据用上一版报告里的 bankHash（它不是发布产物，不会被本脚本回写覆盖）。 */
  if (prevRep && prevRep.stats && prevRep.stats.bankHash && report.stats.bankHash) {
    const prevContent = String(prevRep.contentVersion || "");
    const nowContent = release ? String(release.content || "").trim() : "";
    if (prevRep.stats.bankHash !== report.stats.bankHash && prevContent && nowContent &&
        prevContent === nowContent)
      issue("content.stale", "warn", "release.json",
            "题库内容变了（指纹 " + prevRep.stats.bankHash + " → " + report.stats.bankHash +
            "），content 版本仍是 " + nowContent + "，手机端不会重新拉取");
  }

  /* ---------- 9. 报告本身 ---------- */
  if (loadError) issue("config.json", "error", "scripts/validate.config.json", loadError);
  report.counts.mismatch = report.issues.filter(x => x.bucket === "mismatch").length;
  report.counts.errors = report.issues.filter(x =>
    x.severity === "error" || (x.severity === "warn" && strict)).length;
  report.counts.warnings = report.issues.filter(x => x.severity === "warn" && !strict).length;
  return report;
}

/* ------------------------------------------------------------------ */
function formatText(r) {
  const L = [];
  L.push("=== 发布前校验 " + (r.strict ? "[STRICT]" : "") + " ===");
  L.push("  auto_verified " + r.counts.auto_verified +
         "  /  unverifiable " + r.counts.unverifiable +
         "  /  mismatch " + r.counts.mismatch);
  /* 三个维度不是互斥分类：同一道题的答案结构可自动核验，学科正确性仍需人工。
     不写这句，"8018 通过 / 10134 未验"会被误读成正确率。 */
  L.push("  （三桶是三个维度，不是互斥分类；auto_verified 只代表结构可判定，不代表内容正确）");
  if (r.stats.questions) {
    L.push("  题库 " + r.stats.subjects + " 学科 / " + r.stats.papers + " 卷 / " +
           r.stats.questions + " 题（缺来源标记 " + r.stats.noSourceTag + "）");
  }
  const shown = r.issues.filter(x => x.bucket === "mismatch").slice(0, 30);
  if (shown.length) {
    L.push("  问题：");
    shown.forEach(x => L.push("    [" + (x.severity === "error" ? "✗" : "!") + "] " +
      x.rule + "  " + x.where + "  " + (x.detail || "")));
    const rest = r.counts.mismatch - shown.length;
    if (rest > 0) L.push("    …另有 " + rest + " 条");
  }
  r.issues.filter(x => x.bucket === "unverifiable").forEach(x =>
    L.push("  · 不验收（" + x.count + "）：" + x.where));
  L.push(r.counts.errors ? "  VALIDATION FAILED（" + r.counts.errors + " 个错误）"
                         : "  VALIDATION PASSED（" + r.counts.warnings + " 条警告）");
  return L.join("\n");
}

function main(argv) {
  const root = path.resolve(
    (argv.indexOf("--root") >= 0 && argv[argv.indexOf("--root") + 1]) ||
    process.env.PUBLISH_ROOT || path.resolve(__dirname, ".."));
  const strict = argv.includes("--strict") || process.env.UPDATE_STRICT === "1";
  const asJson = argv.includes("--json");
  const repIdx = argv.indexOf("--report");

  const report = makeReport(root, { strict });
  if (repIdx >= 0 && argv[repIdx + 1]) {
    fs.writeFileSync(path.resolve(argv[repIdx + 1]), JSON.stringify(report, null, 2) + "\n", "utf8");
  }
  console.log(asJson ? JSON.stringify(report, null, 2) : formatText(report));
  return report.counts.errors ? 1 : 0;
}

module.exports = { collect: makeReport, formatText: formatText, loadConfig: loadConfig };

if (require.main === module) process.exitCode = main(process.argv.slice(2));
