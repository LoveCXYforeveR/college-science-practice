/* 题目稳定 ID 的唯一实现。
 *
 * 规则：id = <卷id>_q<N>，N 是题目在卷内的下标 + 1。
 * 内容包里的新题可以自带任意后缀（如 gs_limit_q_new1），只要全局唯一。
 *
 * 为什么单独一个模块：题库有四个消费入口（两个 bank.json 生成器、
 * 运行时 buildBankPapers、热更 mergeBank），规则若各写一份必然漂移。
 * 参考项目 cn-math-taxonomy 的做法是「校验器与核验器共享同一份规则」，
 * 这里同理。
 *
 * 关键约束（改这里前先读）：
 *   - id 只是附加身份字段，绝不参与排序、替换、插入；
 *   - 数组下标 num = i+1 仍是全部做题状态和 knowledge.js 静态标注表的锚点；
 *   - 合并只往数组末尾 push，否则历史作答记录会整体错位。
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.QIDS = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  /* _q 之后允许下划线，内容包才能用有语义的后缀（gs_limit_q_new1 / _q_fix2）。
     三处实现（本模块、index.html 的 buildBankPapers、update.js 的 validQid）
     必须逐字一致，由 scripts/validate.js 断言。 */
  var ID_RE = /^[A-Za-z0-9_]+_q[A-Za-z0-9_]+$/;

  function isValidId(s) {
    return typeof s === "string" && ID_RE.test(s);
  }

  /* 生成卷内第 i 题（0 基）的确定性 id */
  function makeId(paperId, i) {
    return String(paperId) + "_q" + (i + 1);
  }

  /* 归一化一张卷：缺 id 的按卷 id + 下标补；已有合法 id 原样保留。
   * 返回 { added, conflicts, renamed }；conflicts 是同一卷内 id 撞车的下标列表。
   * 幂等：跑两次 added 应为 0。 */
  function normalizePaper(paper) {
    var res = { added: 0, conflicts: [], renamed: 0 };
    if (!paper || !Array.isArray(paper.questions)) return res;
    var paperId = String(paper.id || "");
    if (!paperId) return res;

    var seen = Object.create(null);
    paper.questions.forEach(function (q, i) {
      if (!q || typeof q !== "object") return;
      if (!isValidId(q.id)) {
        /* 已有但不合法（例如旧包写了 "1"）：保留到 legacyId 便于追溯，再覆盖 */
        if (q.id != null && q.id !== "") {
          q.legacyId = String(q.id);
          res.renamed++;
        }
        q.id = makeId(paperId, i);
        res.added++;
      }
      if (seen[q.id]) res.conflicts.push({ id: q.id, at: [seen[q.id], i + 1] });
      else seen[q.id] = i + 1;
    });
    return res;
  }

  function normalizeBank(BANK) {
    var out = { papers: 0, added: 0, conflicts: [], renamed: 0 };
    if (!BANK || typeof BANK !== "object") return out;
    Object.keys(BANK).forEach(function (subj) {
      (BANK[subj] || []).forEach(function (paper) {
        if (!paper) return;
        out.papers++;
        var r = normalizePaper(paper);
        out.added += r.added;
        out.renamed += r.renamed;
        r.conflicts.forEach(function (c) {
          out.conflicts.push({ subject: subj, paper: paper.id, id: c.id, at: c.at });
        });
      });
    });
    return out;
  }

  /* 合并去重键：id 优先，题干兜底（兼容没有 id 的旧内容包 / 旧 IndexedDB 覆盖层）。
   * 两侧都用同一个函数取键，才能保证「有 id 的新包」与「无 id 的旧数据」互相判重。 */
  function questionKey(q) {
    if (!q) return null;
    if (isValidId(q.id)) return "id:" + q.id;
    if (typeof q.q === "string" && q.q) return "q:" + q.q;
    return null;
  }

  /* 生成一批去重键：同一道题可能既有 id 又带题干，两个键都要占住，
   * 否则「旧题无 id、新题有 id 但题干相同」会被当成两道题重复追加。 */
  function keysFor(q, paperId, index) {
    var keys = [];
    if (isValidId(q.id)) keys.push("id:" + q.id);
    if (typeof q.q === "string" && q.q) keys.push("q:" + q.q);
    if (!isValidId(q.id) && paperId != null && index != null) {
      keys.push("id:" + makeId(paperId, index));
    }
    return keys;
  }

  return {
    ID_RE: ID_RE,
    isValidId: isValidId,
    makeId: makeId,
    normalizePaper: normalizePaper,
    normalizeBank: normalizeBank,
    questionKey: questionKey,
    keysFor: keysFor
  };
});
