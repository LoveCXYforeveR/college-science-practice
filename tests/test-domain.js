/* 作品 · 领域模型试验（manim 借鉴路线图 ② 知识点/题型对象化建模）
 *
 * 验收线（用户纪律：每项需试验到 90% 才进下一项）：
 *   1. DOMAIN 随真实 index.html 加载，暴露完整 API
 *   2. Atom 从 ATOM_KB 加载，数量与数据源一致，字段完整
 *   3. PREREQ 先修边进入知识点的 prereqs / dependsOn
 *   4. 至少一类代表性题型（内置 3 类）能 instantiate 出合法题
 *      —— stem/options/answer/explanation 齐全、选项 4 个、answer 合法、含 LaTeX、带对象化元数据
 *   5. 参数化：同题型不同参数产出不同题（母题+参数变换的地基）
 *   6. 按 subject 可查询题型
 *   7. 接入 index.html 不破坏现有渲染（无 JS 运行时报错）
 *
 * 用法：node tests/test-domain.js
 */
const path = require("path");
const { JSDOM } = require("jsdom");
const ROOT = path.resolve(__dirname, "..");

const dom = JSDOM.fromFile(path.join(ROOT, "index.html"), {
  runScripts: "dangerously", resources: "usable", pretendToBeVisual: true
});

let pass = 0, fail = 0;
function ok(n, c) { if (c) { pass++; console.log("  \u2713 " + n); } else { fail++; console.log("  \u2717 " + n); } }

dom.then((d) => {
  const win = d.window;
  const errors = [];
  win.console.error = (...a) => errors.push(a.map(String).join(" "));
  return new Promise((res) => {
    if (win.document.readyState === "complete") res();
    else win.addEventListener("load", () => setTimeout(res, 300));
  }).then(() => {
    const doc = win.document;

    // 1. DOMAIN 存在 + 数据源已就绪
    ok("window.DOMAIN 已暴露", typeof win.DOMAIN === "object" && !!win.DOMAIN);
    ok("ATOM_KB 与 PREREQ 随页面加载", typeof win.ATOM_KB === "object" && typeof win.PREREQ === "object");

    // 2. Atom 加载
    const kbKeys = Object.keys(win.ATOM_KB || {});
    const atoms = win.DOMAIN.atoms();
    ok("Atoms 数量 == ATOM_KB 条目数", Object.keys(atoms).length === kbKeys.length);
    ok("知识点非空（>=100，代表完整的知识图谱）", kbKeys.length >= 100);
    const sample = win.DOMAIN.atom("domain");
    ok("可按 id 取知识点（domain）", !!sample);
    ok("知识点字段完整（name/subject/chapter）", !!(sample && sample.name && sample.subject && sample.chapter));

    // 3. 先修边进入 prereqs / dependsOn
    const edges = (win.PREREQ.edges || []);
    ok("PREREQ 边已进入领域模型", edges.length > 0);
    let linked = 0;
    edges.forEach((e) => { if (atoms[e.target] && atoms[e.target].prereqs.indexOf(e.source) >= 0) linked++; });
    ok("至少一条先修边写入知识点的 prereqs", linked > 0);
    let dlinked = 0;
    edges.forEach((e) => { if (atoms[e.source] && atoms[e.source].dependsOn.indexOf(e.target) >= 0) dlinked++; });
    ok("后继边写入 dependsOn", dlinked > 0);

    // 4. 题型 instantiate 出合法题
    const ids = win.DOMAIN.typeIds();
    ok("内置 3 类题型已注册", ids.length >= 3);
    ["deriv_poly", "deriv_chain", "deriv_implicit"].forEach((tid) => {
      const q = win.DOMAIN.instantiate(tid);
      ok("instantiate(" + tid + ") 产出对象", !!q);
      ok("  \u2514 stem/options/answer/explanation 齐全",
        q && !!q.stem && Array.isArray(q.options) && typeof q.answer === "number" && !!q.explanation);
      ok("  \u2514 选项恰好 4 个", q && q.options.length === 4);
      ok("  \u2514 answer 落在 [0,3]", q && q.answer >= 0 && q.answer <= 3);
      ok("  \u2514 stem 含 LaTeX（可被 KaTeX 渲染）",
        q && /[$]|\^|\{|}|\\dfrac|\\sin|\\cos/.test(q.stem));
      ok("  \u2514 type 为 single（与题库题型一致）", q && q.type === "single");
      ok("  \u2514 携带 atom/subject 对象化元数据", q && !!q.atom && !!q.subject);
    });

    // 5. 参数化（母题 + 参数变换的地基）
    const a = win.DOMAIN.instantiate("deriv_poly", { deg: 2 });
    const b = win.DOMAIN.instantiate("deriv_poly", { deg: 5 });
    ok("参数化：deg 不同 → 题不同（支持变式生成）", a && b && a.stem !== b.stem);

    // 6. 按 subject 查询
    const hs = win.DOMAIN.typesBySubject("高等数学");
    ok("typesBySubject('高等数学') 覆盖全部母题（含新增积分/行列式/向量）",
      hs.length >= 6 && ["deriv_poly", "integral_poly", "det_2x2", "vec_dot"].every((id) => !!win.DOMAIN.getType(id)));

    // 7. 不破坏现有渲染
    ok("全程无 JS 运行时报错", errors.length === 0);
    if (errors.length) console.log("  报错：" + errors.join(" | "));

    console.log("\n领域模型试验：" + pass + " 通过 / " + fail + " 失败");
    process.exitCode = fail ? 1 : 0;
  });
}).catch((e) => { console.log("加载失败：" + e.message); process.exitCode = 1; });
