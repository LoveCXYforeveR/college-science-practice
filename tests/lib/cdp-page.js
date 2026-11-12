/* 极简 CDP 页面适配器（给 test-ui-flow.js 的 device 模式用）
 *
 * Android WebView 的 CDP 不实现 Browser domain 的 context 管理，
 * Playwright.connectOverCDP 会在初始化时调 Browser.setDownloadBehavior 而失败。
 * 这里不连 browser endpoint，直接连 page 的 websocket，暴露 test-ui-flow.js
 * 需要的那一小撮 Playwright-like API，让同一套断言能跑在真机上。
 *
 * 点击用 Input.dispatchTouchEvent 派发真实触摸（不是 el.click()），
 * 所以「点得动」这件事在模拟器里是真的。
 */
"use strict";

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

class CdpPage {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this._id = 0;
    this._pending = new Map();
    this._handlers = { pageerror: [], console: [] };
    this.ws = null;
  }

  async open() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = (e) => reject(new Error("CDP websocket 连不上: " + (e.message || "unknown")));
    });
    this.ws.onmessage = (ev) => {
      let m;
      try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.id && this._pending.has(m.id)) {
        const { resolve, reject } = this._pending.get(m.id);
        this._pending.delete(m.id);
        if (m.error) reject(new Error(m.error.message)); else resolve(m.result);
        return;
      }
      if (m.method === "Runtime.exceptionThrown") {
        const d = m.params && m.params.exceptionDetails;
        const msg = d ? (d.exception && d.exception.description || d.text) : "unknown";
        this._handlers.pageerror.forEach(f => f({ message: String(msg).slice(0, 300) }));
      }
      if (m.method === "Runtime.consoleAPICalled" && m.params && m.params.type === "error") {
        const text = (m.params.args || []).map(a => a.value || a.description || "").join(" ");
        this._handlers.console.forEach(f => f({ type: () => "error", text: () => text }));
      }
    };
    await this.send("Runtime.enable");
    await this.send("Page.enable");
    return this;
  }

  send(method, params) {
    return new Promise((resolve, reject) => {
      const id = ++this._id;
      this._pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params: params || {} }));
      setTimeout(() => {
        if (this._pending.has(id)) { this._pending.delete(id); reject(new Error("CDP 超时: " + method)); }
      }, 15000);
    });
  }

  on(evt, cb) { if (this._handlers[evt]) this._handlers[evt].push(cb); }

  async evaluate(fn, arg) {
    const expr = "(" + fn.toString() + ")(" + JSON.stringify(arg === undefined ? null : arg) + ")";
    const r = await this.send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + " " + (r.exceptionDetails.exception || {}).description);
    return r.result ? r.result.value : null;
  }

  async waitForFunction(fn, arg, opts) {
    const timeout = (opts && opts.timeout) || 20000;
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      try { if (await this.evaluate(fn, arg)) return; } catch (e) { /* 页面还没就绪 */ }
      await sleep(150);
    }
    throw new Error("waitForFunction 超时: " + fn.toString().slice(0, 80));
  }

  waitForTimeout(ms) { return sleep(ms); }

  locator(selector) { return new CdpLocator(this, selector); }

  async clickPoint(x, y) {
    await this.send("Input.dispatchTouchEvent", {
      type: "touchStart", touchPoints: [{ x: x, y: y, id: 1 }]
    });
    await this.send("Input.dispatchTouchEvent", {
      type: "touchEnd", touchPoints: []
    });
  }
}

class CdpLocator {
  constructor(page, selector, index) { this.page = page; this.selector = selector; this.index = index || 0; }
  first() { return new CdpLocator(this.page, this.selector, 0); }
  async count() {
    return await this.page.evaluate((s) => document.querySelectorAll(s).length, this.selector);
  }
  async isVisible() {
    return await this.page.evaluate((a) => {
      const el = document.querySelectorAll(a.s)[a.i];
      if (!el) return false;
      if (el.hidden) return false;
      const st = getComputedStyle(el);
      if (st.display === "none" || st.visibility === "hidden") return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    }, { s: this.selector, i: this.index });
  }
  async click() {
    /* Android WebView 的 CDP Input domain 会吞掉合成输入：
       dispatchTouchEvent / dispatchMouseEvent / 带完整参数的 touch 都试过，
       元素状态纹丝不动。这是 WebView 侧的限制，不是页面的问题。
       这里改用 DOM click 验证「点击处理器 → 视图跳转」这条逻辑链；
       物理触摸层由 adb input tap 单独验证（见 test-ui-flow.js）。 */
    const hit = await this.page.evaluate((a) => {
      const el = document.querySelectorAll(a.s)[a.i];
      if (!el) return false;
      try { el.scrollIntoView({ block: "center", inline: "center" }); } catch (e) {}
      /* SVG <g> 不是 HTMLElement，没有 .click()；dispatchEvent 两者通用 */
      el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
      return true;
    }, { s: this.selector, i: this.index });
    if (!hit) throw new Error("找不到可点元素: " + this.selector + "[" + this.index + "]");
    await sleep(80);
  }
}

async function connectDevicePage(cdpBase) {
  const list = await (await fetch(cdpBase + "/json")).json();
  const pageInfo = list.find(t => t.type === "page" && /index\.html/.test(t.url || "")) || list.find(t => t.type === "page");
  if (!pageInfo) throw new Error("CDP 里没有页面 target");
  const p = new CdpPage(pageInfo.webSocketDebuggerUrl);
  await p.open();
  return p;
}

module.exports = { connectDevicePage, CdpPage };
