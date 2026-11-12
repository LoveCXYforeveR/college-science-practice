/* 把新版本上传到对象存储，让手机像普通 APP 一样自动更新
 *
 * 用法：
 *   node scripts/publish-cloud.js              # 上传（含 APK）
 *   node scripts/publish-cloud.js --no-apk     # 只上传内容
 *   node scripts/publish-cloud.js --check      # 只检查云端现状，不上传
 *   node scripts/publish-cloud.js --write-source  # 只把云端地址写进 _ota_source.txt
 *
 * 依赖：cloud.json（含密钥，已在 .gitignore 里）+ cos-nodejs-sdk-v5（npm i -D）
 *   不再依赖 Python 的 coscmd —— 它在这台 Windows 上被 app-control 拦了，跑不起来。
 *
 * 它做的事：
 *   1. 读 cloud.json 拿到桶信息和公网地址
 *   2. 让 serve-update.js 按这个公网地址准备 _ota/
 *   3. 用 COS Node SDK 把 _ota/ 里的文件传到桶根（并顺手把桶 CORS 设为 *）
 *   4. 回头请求一次公网 version.json，确认真的能访问、且 CORS 放开了
 */
'use strict';
const fs = require("fs");
const path = require("path");
const https = require("https");
const http = require("http");
const COS = require("cos-nodejs-sdk-v5");

const ROOT = path.resolve(__dirname, "..");          // 作品/
const CFG_FILE = path.join(ROOT, "cloud.json");
const OTA = path.join(ROOT, "_ota");

const NO_APK = process.argv.includes("--no-apk");
const CHECK_ONLY = process.argv.includes("--check");
/* 构建 APK 之前先把公网地址写进待注入文件，否则打出来的包不带更新源，
   装上去还得手填一次。 */
const WRITE_SOURCE = process.argv.includes("--write-source");

function die(msg, hint) {
  console.error("\n  ✗ " + msg);
  if (hint) console.error("    " + hint);
  console.error("");
  process.exit(1);
}
function ok(msg) { console.log("  ✓ " + msg); }
function info(msg) { console.log("  · " + msg); }

/* ---------- 配置 ---------- */
if (!fs.existsSync(CFG_FILE)) {
  die("找不到 cloud.json",
      "复制 cloud.example.json 为 cloud.json，把桶名、地域、密钥、公网地址填进去。\n" +
      "    具体怎么申请见 docs/发布到云.md");
}

let cfg;
try {
  cfg = JSON.parse(fs.readFileSync(CFG_FILE, "utf8"));
} catch (e) {
  die("cloud.json 不是合法 JSON：" + e.message);
}

["bucket", "region", "secretId", "secretKey", "publicBase"].forEach((k) => {
  if (!cfg[k] || String(cfg[k]).indexOf("填") >= 0 || String(cfg[k]).indexOf("xxx") >= 0) {
    die("cloud.json 里的 " + k + " 还没填",
        "打开 cloud.json 把 " + k + " 换成你自己的值");
  }
});

const PUBLIC = String(cfg.publicBase).replace(/\/+$/, "") + "/";
const cos = new COS({ SecretId: cfg.secretId, SecretKey: cfg.secretKey });

if (WRITE_SOURCE) {
  const f = path.join(ROOT, "_ota_source.txt");
  fs.writeFileSync(f, PUBLIC + "\n", "utf8");
  ok("更新源已写入 作品/_ota_source.txt");
  info(PUBLIC + "  ← 下次构建 APK 会带进包里");
  console.log("");
  process.exit(0);
}

/* ---------- 上传前先看云端现状 ---------- */
function httpGet(url) {
  return new Promise((resolve) => {
    const lib = url.startsWith("https:") ? https : http;
    const req = lib.get(url, { timeout: 12000 }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (d) => { body += d; });
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });
    req.on("timeout", () => { req.destroy(); resolve({ status: 0, headers: {}, body: "timeout" }); });
    req.on("error", (e) => resolve({ status: 0, headers: {}, body: e.message }));
  });
}

async function reportCloud(prefix) {
  const r = await httpGet(PUBLIC + "version.json?t=" + Date.now());
  if (r.status !== 200) {
    info(prefix + "云端还没有 version.json（HTTP " + r.status + "）—— 第一次上传后就会有");
    return null;
  }
  let v = null;
  try { v = JSON.parse(r.body); } catch (e) {}
  if (!v) { info(prefix + "云端 version.json 不是合法 JSON"); return null; }

  const cors = r.headers["access-control-allow-origin"];
  info(prefix + "云端当前：app " + v.app + "，content " + v.content +
       (v.apk ? "，APK " + Math.round(v.apk.bytes / 1048576 * 10) / 10 + " MB" : "，无 APK"));
  if (cors === "*" || (cors && cors.indexOf("*") >= 0)) {
    info(prefix + "CORS 正常（Access-Control-Allow-Origin: " + cors + "）");
  } else {
    console.log("  ! " + prefix + "CORS 没放开 —— 手机上是 file:// 页面，");
    console.log("    拿不到 Access-Control-Allow-Origin 就会「连不上内容源」。");
    console.log("    脚本已尝试自动设置，若仍不行去控制台把这个桶的 CORS 设为 来源 *、方法 GET/HEAD。");
  }
  return v;
}

/* 递归列出 _ota 下的文件，key 用桶根相对路径（正斜杠） */
function walk(dir, base, out) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p, path.join(base, name), out);
    else out.push({ abs: p, key: path.join(base, name).split(path.sep).join("/") });
  }
  return out;
}

function putFile(abs, key) {
  return new Promise((resolve, reject) => {
    cos.putObject({
      Bucket: cfg.bucket, Region: cfg.region, Key: key,
      Body: fs.createReadStream(abs)
    }, (err) => err ? reject(err) : resolve());
  });
}

/* 顺手把桶 CORS 设成 *（GET/HEAD），避免手机端 file:// 拿不到跨域头。
   失败不致命 —— 可能是密钥没有 PutBucketCors 权限，去控制台手动设也行。 */
function ensureCors() {
  return new Promise((resolve) => {
    cos.putBucketCors({
      Bucket: cfg.bucket, Region: cfg.region,
      CORSRules: [{
        ID: "zuopin-public-get",
        AllowedOrigins: ["*"],
        AllowedMethods: ["GET", "HEAD"],
        AllowedHeaders: ["*"],
        MaxAgeSeconds: 86400,
        ExposeHeaders: ["ETag", "Content-Length"]
      }]
    }, (err) => {
      if (err) info("自动设 CORS 失败（可忽略，去控制台手动设 GET/HEAD 来源 *）：" + err.message);
      resolve();
    });
  });
}

/* ---------- 主流程 ---------- */
(async function main() {
  console.log("\n  更新源：" + PUBLIC);

  if (CHECK_ONLY) {
    await reportCloud("");
    console.log("");
    process.exit(0);
  }

  /* 1. 按公网地址准备上传目录 */
  console.log("\n  [1/3] 准备上传内容…");
  const { spawnSync } = require("child_process");
  const prepArgs = [path.join(__dirname, "serve-update.js"), "--base", PUBLIC, "--no-serve"];
  if (NO_APK) prepArgs.push("--no-apk");
  const prep = spawnSync(process.execPath, prepArgs, { cwd: ROOT, stdio: "inherit" });
  if (prep.status !== 0) die("准备上传内容失败");

  if (!fs.existsSync(OTA)) die("没有生成 _ota 目录");

  /* 2. 上传到桶根 */
  console.log("\n  [2/3] 上传到对象存储…");
  const files = walk(OTA, "", []);
  if (!files.length) die("_ota 目录是空的，没有可上传的文件");
  await ensureCors();
  let done = 0;
  for (const f of files) {
    try {
      await putFile(f.abs, f.key);
      done++;
      ok("已传 " + f.key);
    } catch (e) {
      die("上传失败：" + f.key + " —— " + (e && e.message ? e.message : e),
          "常见原因：密钥错、桶名少写 -APPID 后缀、桶不在这个地域、账号没实名");
    }
  }
  ok("共上传 " + done + " 个文件到 " + cfg.bucket);

  /* 3. 回头验证真的能访问 */
  console.log("\n  [3/3] 验证云端…");
  const v = await reportCloud("");
  if (!v) {
    die("上传完了但公网还是读不到 version.json",
        "检查两件事：\n" +
        "    1. 桶的访问权限是不是「公有读私有写」\n" +
        "    2. publicBase 是不是桶访问域名（末尾不要带路径）");
  }

  console.log("\n" + "=".repeat(54));
  console.log("  好了。手机端不用做任何操作，下次打开就会自己检查。");
  console.log("  更新源：" + PUBLIC);
  console.log("=".repeat(54) + "\n");
})();
