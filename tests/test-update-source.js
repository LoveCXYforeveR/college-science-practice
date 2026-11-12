/* 更新源多源兜底回归：不依赖浏览器，纯 Node 把 update.js 跑起来，
 * 用桩 XMLHttpRequest 喂不同源的 version.json，验证候选源按顺序尝试。
 * 覆盖四种情况：主源 OK / 主源挂退兜底 / 主源坏 JSON 退兜底 / 全挂拒绝。
 *
 * 设计上刻意不引入 jsdom：check() 路径只碰 localStorage / window / document.getElementById(null)，
 * 这些是可控的全局桩，跑得快、不挑环境。
 */
"use strict";
const fs = require("fs");
const path = require("path");
const assert = require("assert");

const SRC = fs.readFileSync(path.resolve(__dirname, "..", "update.js"), "utf8");

let pass = 0, fail = 0;
function ok(c, label, extra) {
  if (c) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra !== undefined ? "  →  " + extra : "")); }
}

/* 给一次 check() 准备隔离的运行环境，返回 window.UPDATE 与一次 check 的 Promise。
 * hosts: { primary, fallback } 都带 sharecode；router 决定每个 host 返回什么。 */
function runWith(opts) {
  const store = Object.create(null);
  const localStorage = {
    getItem: k => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: k => { delete store[k]; }
  };
  const document = { getElementById: () => null, addEventListener: () => {} };
  const navigator = { onLine: true };
  const window = { __UPDATE_SOURCE__: opts.primary || "", __UPDATE_FALLBACK__: opts.fallback || [] };

  /* router(url) -> { status, body }；url 形如 https://h/version.json?t=...&sharecode=X */
  function XHR() {
    this.open = (m, url) => { this._url = url; };
    this.send = () => {
      const self = this;
      const res = (opts.router && opts.router(self._url)) || { status: 404, body: "" };
      setTimeout(() => {
        self.status = res.status;
        self.responseText = res.body;
        self.readyState = 4;
        if (typeof self.onreadystatechange === "function") self.onreadystatechange();
      }, 1);
    };
    this.abort = () => {};
  }

  // 把需要的全局桩挂到 global，再执行 update.js（其内部用裸 window/localStorage 等）
  // 注意：不挂 navigator——update.js 只在 boot() 里读它，本测试直接调 check()，用不到。
  global.window = window;
  global.localStorage = localStorage;
  global.document = document;
  global.XMLHttpRequest = XHR;

  // 重新执行一次 IIFE，得到全新的闭包 / state
  /* eslint-disable no-new-func */
  new Function(SRC)();

  const UPDATE = global.window.UPDATE;
  return UPDATE.check()
    .then(state => ({ state, err: null }))
    .catch(e => ({ state: global.window.UPDATE.state, err: e }));
}

/* 干净合法的 version.json */
const GOOD = JSON.stringify({ app: "2099.01.01-0000", content: "2099.01.01-0000" });
const BAD_JSON = "{ not json";
function routerFor(map) {
  /* map: 带 query 的源地址 -> {status, body}；按 origin（去掉 query）前缀匹配，
     因为真正请求的 URL 是 origin + "/version.json?t=…&sharecode=…"，不能整串比对。 */
  const origins = Object.keys(map).map(h => ({ origin: h.split("?")[0], res: map[h] }));
  return url => {
    for (const o of origins) {
      if (url.indexOf(o.origin) === 0) return o.res;
    }
    return { status: 404, body: "" };
  };
}

console.log("=== 更新源多源兜底 ===");

(async () => {
  // 1. 主源 OK
  {
    const P = "https://primary.example/?sharecode=P";
    const r = await runWith({ primary: P, fallback: ["https://fb.example/?sharecode=F"],
      router: routerFor({ [P]: { status: 200, body: GOOD } }) });
    ok(!r.err && r.state.usedSource === P && r.state.lastError === "",
       "主源 OK 时直接用它（不碰兜底）", r.err && r.err.message);
  }

  // 2. 主源挂（超时/非200），兜底 OK
  {
    const P = "https://primary2.example/?sharecode=P";
    const F = "https://fb2.example/?sharecode=F";
    const r = await runWith({ primary: P, fallback: [F],
      router: routerFor({
        [P]: { status: 0, body: "" },          // 模拟连不上（status 0 且无内容）
        [F]: { status: 200, body: GOOD }
      }) });
    ok(!r.err && r.state.usedSource === F,
       "主源连不上时退到兜底源并成功", r.err && r.err.message);
  }

  // 3. 主源返回坏 JSON，兜底 OK
  {
    const P = "https://primary3.example/?sharecode=P";
    const F = "https://fb3.example/?sharecode=F";
    const r = await runWith({ primary: P, fallback: [F],
      router: routerFor({
        [P]: { status: 200, body: BAD_JSON },
        [F]: { status: 200, body: GOOD }
      }) });
    ok(!r.err && r.state.usedSource === F,
       "主源 JSON 损坏时仍退到兜底源", r.err && r.err.message);
  }

  // 4. 全挂 → 拒绝，且 lastError 为人话
  {
    const P = "https://primary4.example/?sharecode=P";
    const F = "https://fb4.example/?sharecode=F";
    const r = await runWith({ primary: P, fallback: [F],
      router: routerFor({
        [P]: { status: 0, body: "" },
        [F]: { status: 0, body: "" }
      }) });
    ok(!!r.err && /所有更新源都连不上/.test(r.state.lastError || ""),
       "所有源都失败时明确报错而非静默", r.err && r.err.message);
  }

  // 5. 清单自带 fallback 字段 -> 记进 state.lastFallbacks（内容级迁移主源）
  {
    const P = "https://primary5.example/?sharecode=P";
    const NEXT = "https://next.example/?sharecode=N";
    const body = JSON.stringify({ app: "2099.01.01-0000", content: "2099.01.01-0000",
                                  fallback: [NEXT] });
    const r = await runWith({ primary: P, fallback: [],
      router: routerFor({ [P]: { status: 200, body } }) });
    ok(!r.err && Array.isArray(r.state.lastFallbacks) &&
       r.state.lastFallbacks.indexOf(NEXT) >= 0,
       "清单带的 fallback 字段被记下来", JSON.stringify(r.state.lastFallbacks));
  }

  console.log("\n" + (fail ? "✗ 有 " + fail + " 项失败" : "✓ 全部通过（通过 " + pass + " 项）") + "\n");
  process.exitCode = fail ? 1 : 0;
})();
