/* 公式书写规范回归（用户长期记忆 2026-12-16 定稿）。
 * 加载真实 index.html（含 vendor/katex.min.js 与 viz.js），验证：
 *   1. MATH_TEX_SPEC 四项约束齐全（行内 $...$ / $$...$$、\frac 禁斜杠、积分限/根号/乘号、JSON 双反斜杠）
 *   2. 四个高数相关 prompt（GENERATE / SOLVE / ASK / SOLUTION）都拼上了规范，
 *      且旧的「数学式用普通文本，不要用 LaTeX」冲突语句已清除
 *   3. solMath 渲染 \frac 与 $$ 不被破坏：生成 katex/mfrac/display，原文与 $ 不残留
 *   4. 拍照详解 photoSteps 走 solMath（不再是 escS 露出源码）
 *   5. 旧纯文本题库题仍走 mathHtml 正常渲染（不破坏历史数据）
 *   6. JSON 双反斜杠解析后得到干净 LaTeX（无 form feed 等控制字符）
 * 跑法：node tests/test-math-spec.js
 */
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.resolve(__dirname, "..");
let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
/* 注意：替换值用函数返回，避免 katex.min.js 里的 $& / $$ 被 String.replace 当特殊模式吞掉 */
[
  "papers_core.js", "papers_extra.js", "knowledge.js", "prereq.js",
  "practice.js", "solutions.js", "hints_by_atom.js", "c_atoms.js",
  "vendor/katex.min.js", "viz.js"
].forEach(f => {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) return;
  const tag = '<script src="' + f + '"></script>';
  const code = "<script>" + fs.readFileSync(p, "utf8") + "</script>";
  html = html.replace(tag, function () { return code; });
});

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); }
}

const dom = new JSDOM(html, {
  runScripts: "dangerously", url: "http://localhost:8080/", pretendToBeVisual: true,
  beforeParse(w) {
    w.scrollTo = () => {};
    w.requestAnimationFrame = cb => { cb(0); return 0; };
    if (!w.matchMedia) w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  }
});
const w = dom.window;

setTimeout(() => {
  try {
    console.log("\n=== 1. 共享规范常量 ===");
    {
      const spec = w.eval("MATH_TEX_SPEC");
      ok(typeof spec === "string" && spec.length > 60, "MATH_TEX_SPEC 存在", spec && spec.length);
      ok(spec.indexOf("$...$") >= 0 && spec.indexOf("$$...$$") >= 0, "含行内 $...$ 与独立 $$...$$");
      ok(spec.indexOf("\\frac{分子}{分母}") >= 0, "含 \\frac{分子}{分母}");
      ok(spec.indexOf("禁止写斜杠") >= 0, "明确禁止斜杠 a/b");
      ok(spec.indexOf("\\frac{\\pi}{2}") >= 0, "积分上限示例写成 \\frac{\\pi}{2}");
      ok(spec.indexOf("\\int_{下限}^{上限}") >= 0, "含积分限 \\int_{下限}^{上限}");
      ok(spec.indexOf("\\sqrt{...}") >= 0 && spec.indexOf("\\cdot") >= 0, "含 \\sqrt 与 \\cdot");
      ok(spec.indexOf("一行只写一条等式") >= 0, "含一行一条等式");
      ok(spec.indexOf("反斜杠必须双写") >= 0, "提示 JSON 反斜杠必须双写");
    }

    console.log("\n=== 2. 四个高数 prompt 都接入规范 ===");
    {
      const prompts = {
        AI_P_GENERATE: w.eval("AI_P_GENERATE"),
        AI_P_SOLVE: w.eval("AI_P_SOLVE"),
        AI_P_ASK: w.eval("AI_P_ASK"),
        AI_P_SOLUTION: w.eval("AI_P_SOLUTION")
      };
      Object.keys(prompts).forEach(function (k) {
        const s = prompts[k];
        ok(s.indexOf("\\frac{分子}{分母}") >= 0, k + " 含 \\frac 规范", s.length);
        ok(s.indexOf("禁止写斜杠") >= 0, k + " 含禁斜杠约束");
        ok(s.indexOf("$$...$$") >= 0, k + " 含 $$...$$");
        ok(s.indexOf("反斜杠必须双写") >= 0, k + " 含 JSON 双反斜杠约束");
        ok(s.indexOf("不要用 LaTeX") < 0 && s.indexOf("不要用 LaTeX") < 0 && s.indexOf("普通文本") < 0,
          k + " 旧的「用普通文本/不要用 LaTeX」冲突语已清除");
      });
    }

    console.log("\n=== 3. solMath 渲染 \\frac 与 $$ 不被破坏 ===");
    {
      ok(typeof w.katex === "object" && w.katex, "KaTeX 已加载");
      ok(typeof w.VIZ === "object" && w.VIZ, "VIZ 已加载");

      const h1 = w.eval('solMath("$\\\\frac{\\\\pi}{2}$")');
      ok(/class="katex"/.test(h1), "行内 $\\frac{\\pi}{2}$ 渲染成 KaTeX", h1.slice(0, 90));
      ok(/mfrac/.test(h1), "\\frac 渲染出分式结构（mfrac）");
      ok(h1.indexOf("\\frac") < 0, "不残留 \\frac 原文");
      ok(h1.indexOf("$") < 0, "不残留 $ 标记");

      const h2 = w.eval('solMath("$$\\\\int_{0}^{\\\\frac{\\\\pi}{2}} \\\\sin x\\\\,dx$$")');
      ok(h2.indexOf("mth-block") >= 0, "$$ 独立公式带 mth-block");
      ok(h2.indexOf("katex-display") >= 0, "$$ 走 displayMode（katex-display）");
      ok(h2.indexOf("\\int") < 0 && h2.indexOf("\\frac") < 0, "$$ 内 \\int / \\frac 原文不残留");
      ok(h2.indexOf("$") < 0, "$$ 标记不残留");

      const h3 = w.eval('solMath("先看 $x^{2}$ 再看 $$\\\\frac{1}{2}$$ 结束")');
      ok(/先看/.test(h3) && /再看/.test(h3) && /结束/.test(h3), "混合文本的普通文字保留");
      ok((h3.match(/class="katex"/g) || []).length === 2, "混合文本两处公式都渲染成 KaTeX",
        (h3.match(/class="katex"/g) || []).length);
      ok(h3.indexOf("$") < 0, "混合文本不残留 $");

      /* 多个 \frac 连续出现、带 \\sqrt 的真实写法 */
      const h4 = w.eval('solMath("$\\\\sqrt{\\\\frac{1+x}{1-x}}\\\\cdot \\\\frac{1}{2}$")');
      ok(/katex/.test(h4) && h4.indexOf("\\sqrt") < 0 && h4.indexOf("\\frac") < 0, "嵌套 \\sqrt{\\frac{..}} 正常渲染");
      ok(/sqrt/.test(h4) && /mfrac/.test(h4), "sqrt 与分式结构都在");
    }

    console.log("\n=== 4. 拍照详解 photoSteps 走 solMath ===");
    {
      const hs = w.eval('photoSteps(["先化简 $\\\\frac{1}{2}$，再看 $$\\\\int_{0}^{1} x\\\\,dx$$"])');
      ok(/class="katex"/.test(hs), "photoSteps 内公式被 KaTeX 渲染");
      ok(hs.indexOf("$") < 0 && hs.indexOf("\\frac") < 0, "photoSteps 不露出 LaTeX 源码");
    }

    console.log("\n=== 5. 旧纯文本题库题仍走 mathHtml（零回归） ===");
    {
      const old = w.eval('solMath("求极限 lim(x→0) sin3x/sin5x")');
      ok(/katex/.test(old) && /求极限/.test(old), "旧纯文本题正常渲染（texify 路径）");
      ok(w.eval('solMath("")') === "", "空串不报错");
    }

    console.log("\n=== 6. JSON 双反斜杠解析后干净（无控制字符损坏） ===");
    {
      const p1 = w.eval('aiParseJson("{\\"answer\\":\\"$\\\\\\\\frac{1}{2}$\\"}")');
      ok(p1 && p1.answer === "$\\frac{1}{2}$", "双反斜杠 JSON → 干净的 \\frac", p1 && p1.answer);
      ok(p1 && p1.answer.indexOf("\f") < 0, "解析结果无换页符 \\f（被 JSON 吞掉的标志）");
      const p2 = w.eval('aiParseJson("{\\"answer\\":\\"$\\\\\\\\sqrt{2}\\\\\\\\cdot\\\\\\\\frac{\\\\\\\\pi}{2}$\\"}")');
      ok(p2 && p2.answer.indexOf("\\sqrt{2}") >= 0 && p2.answer.indexOf("\\cdot") >= 0, "多命令双反斜杠解析正常", p2 && p2.answer);
    }

    console.log("\n" + (fail === 0 ? "✓ 全部通过（" + pass + " 项）" : "✗ 有 " + fail + " 项失败（通过 " + pass + "）"));
    process.exit(fail === 0 ? 0 : 1);
  } catch (e) {
    console.log("异常: " + e.message + "\n" + (e.stack || "").split("\n").slice(0, 4).join("\n"));
    process.exit(1);
  }
}, 2200);
