/* 题库计数：唯一实现。
 *
 * 为什么需要这个文件：
 *   页面首页显示「N 道题」，脚本（stats.js / validate.js）报「M 题」。
 *   两个数字不一致时，报告就在撒谎——用户看到 8065，报告说 8012。
 *   根因是页面在 buildBankPapers() 里对题干做了全局去重，脚本没做。
 *   与其让两边各算一次，不如把算法放在这里，两边都调它。
 *
 * 页面侧无法 require（浏览器），所以在 index.html 里保留一份逐字副本，
 * 由 tests/test-bank-count.js 做文本比对锁住漂移，和 question-ids.js 同一套做法。
 *
 * 复刻的是 index.html 里 buildBankPapers() 的三段逻辑：
 *   1. BANK_EXTRA 按「学科 + 大类名」并入 BANK
 *   2. 题干规范化后全局去重（长度 ≤ 8 的跳过，避免误杀短题）
 *   3. papers 里 hidden 的卷不计
 */
"use strict";

/* 题干规范化：去掉空白与中英文标点，转小写。
   必须和 index.html 里的 qkey 完全一致，否则两边算出的去重数不同。 */
function qkey(s) {
  return String(s || "").replace(/[\s，,。．.？?！!（）()【】\[\]、:：;；]/g, "").toLowerCase();
}

/* 合并 BANK_EXTRA：同科同名的大类追加题目，没有同名就新增一类。
   返回新对象，不改动入参（调用方可能还要用原始数据做别的统计）。 */
function mergeExtra(bank, extra) {
  const out = {};
  Object.keys(bank || {}).forEach(k => { out[k] = (bank[k] || []).map(c => Object.assign({}, c)); });
  if (!extra) return out;
  Object.keys(extra).forEach(sub => {
    if (!out[sub]) out[sub] = [];
    (extra[sub] || []).forEach(e => {
      const hit = out[sub].filter(c => c.name === e.name)[0];
      if (hit) hit.questions = (hit.questions || []).concat(e.questions || []);
      else out[sub].push(Object.assign({}, e));
    });
  });
  return out;
}

/* 主入口。
   bank      : { 学科: [{ id, name, questions: [...] }] }   —— bank.json
   bankExtra : 同上结构                                     —— bank_extra.js
   papers    : { code: { questions, hidden, bank } }         —— PAPERS
   返回的 total 就是页面首页应该显示的数字。 */
function countBank(bank, bankExtra, papers) {
  const merged = mergeExtra(bank, bankExtra);

  let bankRaw = 0;
  let bankDedup = 0;
  const seen = {};
  Object.keys(merged).forEach(subject => {
    (merged[subject] || []).forEach(cat => {
      (cat.questions || []).forEach(q => {
        /* disabled 题（OCR 碎片，题干是解析/答案键）只标记不删除：
           题号是作答记录的锚，物理删题会让历史记录串题。两侧同规则过滤。 */
        if (q && q.disabled) return;
        bankRaw++;
        const k = qkey(q && q.q);
        if (k.length <= 8) { bankDedup++; return; }   /* 题干过短不做去重 */
        if (seen[k]) return;
        seen[k] = true;
        bankDedup++;
      });
    });
  });

  let paperCount = 0;
  let paperQ = 0;
  Object.keys(papers || {}).forEach(code => {
    const p = papers[code];
    if (!p || p.hidden) return;
    paperCount++;
    paperQ += (p.questions || []).length;
  });

  return {
    bankRaw,
    bankDedup,
    bankDropped: bankRaw - bankDedup,
    paperCount,
    paperQ,
    total: bankDedup + paperQ,
  };
}

module.exports = { qkey, mergeExtra, countBank };
