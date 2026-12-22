/* Cloudflare Pages Functions · /api/school/* 入口（ESM）
 * 绑定：D1 变量名 DB（见 ../README.md）。
 * 复用 server/school_core.js 全部业务逻辑；courseAtoms 使用 server/data/gs_atoms.json。
 */
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const core = require("../../../../school_core.js");
const { createD1Store } = require("../../../d1_store.js");
const gs = require("../../../../data/gs_atoms.json");

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  let body = {};
  if (request.method !== "GET" && request.method !== "HEAD") {
    try { body = await request.json(); } catch (e) { body = {}; }
  }
  const query = {};
  url.searchParams.forEach(function (v, k) { query[k] = v; });
  const headers = { authorization: request.headers.get("authorization") || "" };
  const out = await core.handle(createD1Store(env), {
    method: request.method, path: url.pathname, query: query, body: body, headers: headers
  }, { now: Date.now, courseAtoms: (gs && gs.atoms) || {} });
  const respHeaders = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
  const origin = request.headers.get("origin");
  if (origin && env && env.ALLOW_ORIGIN && origin === env.ALLOW_ORIGIN) {
    respHeaders["Access-Control-Allow-Origin"] = origin;
    respHeaders["Vary"] = "Origin";
  }
  return new Response(JSON.stringify(out.body), { status: out.status, headers: respHeaders });
}
