/* 题库三处「同源」锁：构建端、页面兜底端、单文件打包端必须用同一份文件清单，
   且顺序一致。2026-11-29 修过一次漂移——兜底路径只加载 bank.js + bank_extra.js，
   单文件版因此少 710 道 pack/SZU 题，而页面显示的数字比实际能做的少。
   跑法：node tests/test-singlefile-parity.js
*/
"use strict";
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "..");

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + JSON.stringify(extra) : "")); }
}
function read(rel) {
  const p = path.resolve(ROOT, rel);
  if (!fs.existsSync(p)) throw new Error("找不到 " + rel);
  return fs.readFileSync(p, "utf8");
}
function names(list) { return list.map(s => s.trim()).filter(Boolean); }

/* 1) 构建端：scripts/build-bank-json.js 的 sources */
const buildJs = read("scripts/build-bank-json.js");
const mBuild = buildJs.match(/const sources\s*=\s*\[([^\]]+)\]/);
ok(!!mBuild, "能找到 build-bank-json.js 的 sources");
const buildList = names(mBuild[1].split(",").map(s => s.replace(/["']/g, "")));
ok(buildList.length >= 2, "sources 非空", buildList);

/* 2) 页面兜底端：index.html 的 byScript() 文件清单 */
const html = read("index.html");
const mBy = html.match(/var files = \[([\s\S]*?)\], i = 0, failed = 0;/);
ok(!!mBy, "能找到 index.html 里 byScript 的 files 清单");
const byList = names(mBy[1].split(",").map(s => s.replace(/["'\s]/g, "")));

/* 3) 单文件打包端：packaging/_build_mobile.js 的内联清单 */
let mobList = [];
try {
  const mob = read("packaging/_build_mobile.js");
  const mMob = mob.match(/\["bank\.js"[^\]]*\]/);
  ok(!!mMob, "能找到 _build_mobile.js 的内联清单");
  if (mMob) mobList = names(mMob[0].replace(/[\[\]]/g, "").split(",").map(s => s.replace(/["'\s]/g, "")));
} catch (e) {
  ok(false, "读不到 packaging/_build_mobile.js", e.message);
}

/* 4) 期望清单 = 构建 sources + 修正包。
   bank_fixes.js 在构建端是单独一步（fixesPath），但兜底路径必须自己也应用一次，
   否则单文件版看到的还是没修过的选项 —— 所以它必须排在最后。 */
const expectList = buildList.concat(
  fs.existsSync(path.join(ROOT, "bank_fixes.js")) ? ["bank_fixes.js"] : [],
  fs.existsSync(path.join(ROOT, "bank_disabled.js")) ? ["bank_disabled.js"] : []
);
ok(JSON.stringify(byList) === JSON.stringify(expectList),
   "页面兜底清单 == 构建 sources + fixes（顺序也一致）", { byList, expectList });
ok(JSON.stringify(mobList) === JSON.stringify(expectList),
   "单文件内联清单 == 构建 sources + fixes", { mobList, expectList });

/* 5) 清单里的文件都得真实存在 */
const missing = buildList.filter(f => !fs.existsSync(path.join(ROOT, f)));
ok(missing.length === 0, "清单里的文件都存在", missing);

/* 6) 兜底路径不允许多余的 bank_*.js（漏一个就是少题，多一个就是重复合并） */
const bankFiles = fs.readdirSync(ROOT).filter(f => /^bank_extra.*\.js$/.test(f)).sort();
const declared = buildList.filter(f => /^bank_extra.*\.js$/.test(f)).sort();
ok(JSON.stringify(bankFiles) === JSON.stringify(declared),
   "目录里的 bank_extra* 全部在清单里，没有漏网", { bankFiles, declared });

console.log("\n" + (fail ? "✗ 有 " + fail + " 项失败" : "✓ 全部通过（通过 " + pass + " 项）"));
process.exitCode = fail ? 1 : 0;
