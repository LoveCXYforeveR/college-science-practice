/* 作品 · 母题+参数变换变式生成试验（manim 借鉴路线图 ④）
 *
 * 验收线（用户纪律：每项需试验到 90% 才进下一项）：
 *   1. VARIANT / DOMAIN 母题模板加载（含新增积分/行列式/向量，证明模式可泛化）
 *   2. generate 产出 n 道合法题：4 选项 A–D、答案字母合法、解析齐全
 *   3. 互异性：批量生成互不相同（参数变换确实产生不同题）
 *   4. 答案正确（独立复算）：det_2x2=ad-bc、deriv_poly 求导、integral_poly 反导、vec_dot 点积
 *   5. 练习卡作答逻辑：点正确项 → correct-answer + 解析出现 + 计分；点错误项 → wrong-answer 且标出正确项
 *   6. 面板可打开、母题下拉按学科分组
 *   7. 不破坏现有渲染（无 JS 运行时报错）
 *
 * 用法：node tests/test-variant.js
 */
const path = require("path");
const { JSDOM } = require("jsdom");
const ROOT = path.resolve(__dirname, "..");

const dom = JSDOM.fromFile(path.join(ROOT, "index.html"), {
  runScripts: "dangerously", resources: "usable", pretendToBeVisual: true
});

let pass = 0, fail = 0;
function ok(n, c) { if (c) { pass++; console.log("  \u2713 " + n); } else { fail++; console.log("  \u2717 " + n); } }

/* ---- 测试用的多项式/解析小工具（独立复算答案正确性） ----
   注意：按符号切分，避免「全可选正则」在句尾无限匹配空串的典型死循环 */
function parsePoly(s) {
  s = String(s).replace(/\s+/g, "");
  const map = {};
  const parts = s.split(/(?=[+-])/).filter((t) => t.length);
  parts.forEach((t) => {
    let sign = 1;
    if (t[0] === "-") { sign = -1; t = t.slice(1); }
    else if (t[0] === "+") { t = t.slice(1); }
    const mm = t.match(/^(\d*\.?\d*)(x(?:\^\{(\d+)\})?)?$/);
    if (!mm) return;
    const coeffStr = mm[1] || "";
    const hasX = !!mm[2];
    const exp = hasX ? (mm[3] != null ? parseInt(mm[3], 10) : 1) : 0;
    const c = coeffStr === "" ? (1 * sign) : (parseFloat(coeffStr) * sign);
    if (c === 0) return;
    map[exp] = (map[exp] || 0) + c;
  });
  return map;
}
function deriv(map) {
  const d = {};
  Object.keys(map).forEach((e) => { e = +e; const c = map[e]; if (e === 0) return; d[e - 1] = (d[e - 1] || 0) + c * e; });
  return d;
}
function sameMap(a, b) {
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => Math.abs((a[k] || 0) - (b[k] || 0)) < 1e-9);
}
function stripC(s) { return String(s).replace(/\+?\s*C\s*$/, "").trim(); }

dom.then((d) => {
  const win = d.window;
  const errors = [];
  win.console.error = (...a) => errors.push(a.map(String).join(" "));
  return new Promise((res) => {
    if (win.document.readyState === "complete") res();
    else win.addEventListener("load", () => setTimeout(res, 300));
  }).then(() => {
    const doc = win.document;

    ok("VARIANT 编排器已加载", typeof win.VARIANT === "object" && typeof win.VARIANT.generate === "function");
    ok("DOMAIN 新增积分/行列式/向量母题（模式可泛化）",
      ["integral_poly", "det_2x2", "vec_dot"].every((id) => !!win.DOMAIN.getType(id)));

    /* ---- 2/3. generate 结构与互异（generate 上限 20 道） ---- */
    const qs = win.VARIANT.generate("deriv_poly", 25);
    ok("generate 产出 20 道（上限）", qs.length === 20);
    ok("每道 4 个选项且答案字母合法(A–D)",
      qs.every((q) => q.options.length === 4 && /^[A-D]$/.test(q.answerLetter) && !!q.explanation));
    const stems = qs.map((q) => q.stem);
    const uniq = new Set(stems).size;
    ok("批量生成互不相同（参数变换确实产生不同题，20 道中 ≥ 15 道独特）", uniq >= 15);

    /* ---- 4. 答案正确性（独立复算） ---- */
    // det_2x2
    let detOK = 0, detN = 0;
    for (let i = 0; i < 15; i++) {
      const q = win.DOMAIN.instantiate("det_2x2");
      const mm = q.stem.match(/\\begin\{vmatrix\}(\d+)&(\d+)\\\\(\d+)&(\d+)\\end\{vmatrix\}/);
      if (!mm) continue;
      const a = +mm[1], b = +mm[2], c = +mm[3], dd = +mm[4];
      const want = String(a * dd - b * c);
      const got = q.options[q.answer];
      detN++; if (got === want) detOK++;
    }
    ok("det_2x2 答案 = ad-bc（15 次复算全对）", detN === 15 && detOK === 15);

    // deriv_poly：答案应是题干多项式的导数
    let dpOK = 0, dpN = 0;
    for (let i = 0; i < 15; i++) {
      const q = win.DOMAIN.instantiate("deriv_poly");
      const pm = q.stem.match(/f\(x\)=([^$]+?)\$/);
      if (!pm) continue;
      const integ = parsePoly(pm[1]);
      const ans = parsePoly(stripC(q.options[q.answer]));
      dpN++; if (sameMap(deriv(integ), ans)) dpOK++;
    }
    ok("deriv_poly 答案 = 题干多项式导数（15 次复算全对）", dpN === 15 && dpOK === 15);

    // integral_poly：题干被积函数的积分 = 答案（去掉 +C）
    let ipOK = 0, ipN = 0;
    for (let i = 0; i < 15; i++) {
      const q = win.DOMAIN.instantiate("integral_poly");
      const im = q.stem.match(/\\int \(([^)]+)\)\\,dx/);
      if (!im) continue;
      const integ = parsePoly(im[1]);
      const ans = parsePoly(stripC(q.options[q.answer]));
      ipN++; if (sameMap(deriv(ans), integ)) ipOK++;
    }
    ok("integral_poly 答案 = 题干被积函数的积分（15 次复算全对）", ipN === 15 && ipOK === 15);

    // vec_dot：答案 = 点积
    let vOK = 0, vN = 0;
    for (let i = 0; i < 15; i++) {
      const q = win.DOMAIN.instantiate("vec_dot");
      const mm = q.stem.match(/\\vec a=\((-?\d+),(-?\d+),(-?\d+)\),\\ \\vec b=\((-?\d+),(-?\d+),(-?\d+)\)/);
      if (!mm) continue;
      const u = [+mm[1], +mm[2], +mm[3]], v = [+mm[4], +mm[5], +mm[6]];
      const want = String(u[0] * v[0] + u[1] * v[1] + u[2] * v[2]);
      vN++; if (q.options[q.answer] === want) vOK++;
    }
    ok("vec_dot 答案 = 点积（15 次复算全对）", vN === 15 && vOK === 15);

    /* ---- 5. 练习卡作答逻辑 ---- */
    const qs2 = win.VARIANT.generate("deriv_poly", 4);
    const box = doc.createElement("div");
    doc.body.appendChild(box);
    const score = doc.createElement("div");
    win.VARIANT.renderInto(box, qs2, score);
    const cards = box.querySelectorAll(".vcard");
    ok("renderInto 渲染出 4 张练习卡", cards.length === 4);

    // 第一卡点正确项
    const c0 = cards[0];
    const correctLetter = qs2[0].answerLetter;
    const correctOpt = Array.prototype.find.call(c0.querySelectorAll(".option"),
      (o) => o.querySelector(".opt-letter").textContent === correctLetter);
    correctOpt.dispatchEvent(new win.Event("click"));
    ok("点正确项 → 标记 correct-answer", correctOpt.classList.contains("correct-answer"));
    ok("点正确项 → 解析出现", !!c0.querySelector(".explanation") && c0.querySelector(".explanation").style.display === "block");
    ok("计分更新为已答对 1", /已答对\s*1\s*\//.test(score.textContent));

    // 第二卡点错误项
    const c1 = cards[1];
    const wrongLetter = ["A", "B", "C", "D"].find((L) => L !== qs2[1].answerLetter);
    const wrongOpt = Array.prototype.find.call(c1.querySelectorAll(".option"),
      (o) => o.querySelector(".opt-letter").textContent === wrongLetter);
    wrongOpt.dispatchEvent(new win.Event("click"));
    ok("点错误项 → 标记 wrong-answer", wrongOpt.classList.contains("wrong-answer"));
    const rightOpt1 = Array.prototype.find.call(c1.querySelectorAll(".option"),
      (o) => o.querySelector(".opt-letter").textContent === qs2[1].answerLetter);
    ok("点错误项 → 同时标出正确项", rightOpt1.classList.contains("correct-answer"));

    /* ---- 6. 面板可打开、母题下拉分组 ---- */
    win.VARIANT.open();
    const mask = doc.querySelector(".vpanel-mask");
    ok("VARIANT.open 显示面板", mask && mask.hidden === false);
    ok("VARIANT.open 面板实际可见（computed display=flex）",
       win.getComputedStyle(mask).display !== "none");
    const sel = doc.querySelector("#variantType");
    ok("母题下拉已按学科分组（含 optgroup）", sel && sel.querySelectorAll("optgroup").length >= 1);
    win.VARIANT.close();
    ok("VARIANT.close 收起面板", mask.hidden === true);
    /* 2026-11-16 真机 bug：.vpanel-mask{display:flex} 盖过 UA 的 [hidden]，
       close() 虽设了 hidden 但遮罩还在，× 和底下的按钮全点不动。
       只查 hidden 属性测不出来，必须查实际渲染。 */
    ok("VARIANT.close 后遮罩真的不渲染（computed display=none）",
       win.getComputedStyle(mask).display === "none");

    /* ---- 6b. 页面引用的本地脚本文件必须都存在 ----
       2026-11-16：domain.js 在 scripts/lib/ 子目录，APK 打包只扫根目录漏掉它，
       手机上 DOMAIN 不存在 → 母题空、生成按钮静默失效。这条锁住源码侧不变量，
       APK 侧由 _build_apk_assets.js 的构建期硬校验兜底。 */
    const fs = require("fs");
    const htmlSrc = fs.readFileSync(require("path").join(ROOT, "index.html"), "utf8");
    const refs = [];
    htmlSrc.replace(/<script\s+src="([^"]+)"[^>]*>/g, function (m, s) {
      if (!/^https?:/i.test(s) && /\.js$/i.test(s)) refs.push(s.replace(/^\.\//, ""));
      return m;
    });
    const missing = refs.filter(function (s) {
      return !fs.existsSync(require("path").join(ROOT, s));
    });
    ok("index.html 引用的 " + refs.length + " 个本地脚本全部存在", missing.length === 0);

    /* ---- 7. 无运行时报错 ---- */
    ok("全程无 JS 运行时报错", errors.length === 0);
    if (errors.length) console.log("  报错：" + errors.join(" | "));

    console.log("\n变式生成试验：" + pass + " 通过 / " + fail + " 失败");
    process.exitCode = fail ? 1 : 0;
    process.exit(process.exitCode || 0);
  });
}).catch((e) => { console.log("加载失败：" + e.message); process.exit(1); });
