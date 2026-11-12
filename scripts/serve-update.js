/* 把新版本发给手机（电脑局域网直发，不经过任何服务器）
 *
 * 用法：
 *   node scripts/serve-update.js              # 准备目录 + 起服务（用现成的 APK）
 *   node scripts/serve-update.js --ip 192.168.1.5
 *   node scripts/serve-update.js --port 8800
 *   node scripts/serve-update.js --prepare    # 只检测 IP、写注入文件，不起服务
 *   node scripts/serve-update.js --no-apk     # 只发内容，不推主程序
 *
 * 它做的事：
 *   1. 找出这台电脑的局域网地址（手机要连的就是它）
 *   2. 把 APK、内容包、版本清单整理到 _ota/
 *   3. 起一个 HTTP 服务，让手机来拉
 *
 * 手机端只需要在「我的 → 其他 → 更新源」里填一次这个地址。
 */
const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");
const dgram = require("dgram");

const ROOT = path.resolve(__dirname, "..");          // 作品/
const REPO_ROOT = path.resolve(ROOT, "..");          // 工作区根
const OTA = path.join(ROOT, "_ota");
const SRC_FILE = path.join(ROOT, "_ota_source.txt"); // 供构建注入到 APK

function arg(name, def) {
  const i = process.argv.indexOf("--" + name);
  if (i < 0) return def;
  const v = process.argv[i + 1];
  return (v && !v.startsWith("--")) ? v : true;
}

const PORT = Number(arg("port", 8800)) || 8800;
const FORCE_IP = (typeof arg("ip", "") === "string") ? arg("ip", "") : "";
const PREPARE_ONLY = !!arg("prepare", false);
const NO_APK = !!arg("no-apk", false);
/* --base：直接用给定的更新源地址（云端分发时由 publish-cloud.js 传公网域名），
   跳过局域网地址探测。 */
const BASE_ARG = (typeof arg("base", "") === "string") ? arg("base", "") : "";
/* --no-serve：只把 _ota/ 准备好就退出，不起 HTTP 服务（打包上传到对象存储时用） */
const NO_SERVE = !!arg("no-serve", false);

function normBase(s) {
  let v = String(s == null ? "" : s).trim();
  if (!v) return "";
  if (!/^https?:\/\//i.test(v)) v = "https://" + v;
  if (v.charAt(v.length - 1) !== "/") v += "/";
  return v;
}

/* ---------------- 找局域网地址 ---------------- */
/* 光看网卡名字猜不准：这台电脑上可能同时有「WLAN 4 192.168.137.1」（Windows 移动热点）、
   「以太网 172.29.x」（虚拟网络）和 vgate0。真正能被手机访问到的，是
   「走默认路由出去的那块网卡」——用 UDP 连一下公网 DNS 就能问出来，
   不会真的发包，开销为零。 */
function outboundIP() {
  return new Promise((resolve) => {
    const s = dgram.createSocket("udp4");
    let done = false;
    const finish = (v) => {
      if (done) return;
      done = true;
      try { s.close(); } catch (e) {}
      resolve(v || "");
    };
    s.on("error", () => finish(""));
    try {
      s.connect(53, "223.5.5.5", () => {
        try { finish(s.address().address); } catch (e) { finish(""); }
      });
    } catch (e) { finish(""); }
    setTimeout(() => finish(""), 1000);   /* 没网也别卡住 */
  });
}

function scoreOf(ip, name) {
  let s = 0;
  if (/^192\.168\./.test(ip)) s += 50;
  else if (/^10\./.test(ip)) s += 40;
  else if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) s += 40;
  /* 虚拟网卡一大堆，最容易选错的就是它们 */
  if (/vmware|virtualbox|vethernet|hyper-?v|docker|wsl|loopback|tap|tun|npcap|tailscale|zerotier|vgate/i.test(name)) s -= 60;
  if (/wlan|wi-?fi|wireless|无线/i.test(name)) s += 12;
  if (/ethernet|以太网|本地连接/i.test(name)) s += 8;
  return s;
}

function lanCandidates(outIp) {
  const out = [];
  const nets = os.networkInterfaces();
  Object.keys(nets).forEach((name) => {
    (nets[name] || []).forEach((n) => {
      const fam = n.family;
      if (fam !== "IPv4" && fam !== 4) return;
      if (n.internal) return;
      if (/^169\.254\./.test(n.address)) return;    /* APIPA：没拿到 DHCP，连不通 */
      const isOut = !!outIp && n.address === outIp;
      out.push({
        name,
        address: n.address,
        score: scoreOf(n.address, name) + (isOut ? 200 : 0),
        outbound: isOut
      });
    });
  });
  out.sort((a, b) => b.score - a.score);
  return out;
}

function rmrf(p) {
  if (!fs.existsSync(p)) return;
  fs.readdirSync(p).forEach((f) => {
    const fp = path.join(p, f);
    if (fs.lstatSync(fp).isDirectory()) rmrf(fp);
    else fs.unlinkSync(fp);
  });
  fs.rmdirSync(p);
}

function findApk() {
  const tries = [
    path.join(ROOT, "作品-安卓版.apk"),
    path.join(REPO_ROOT, "作品-安卓版.apk"),
    path.join(REPO_ROOT, "_android_build", "作品.apk")
  ];
  for (const p of tries) if (fs.existsSync(p)) return p;
  return null;
}

/* ---------------- 主流程 ---------------- */
(async function main() {
  const outIp = await outboundIP();
  const cands = lanCandidates(outIp);

  let BASE = normBase(BASE_ARG);
  let pick = null;

  if (!BASE) {
    if (!cands.length) {
      console.error("\n  ✗ 没找到局域网地址。电脑是不是没连 WiFi / 网线？");
      console.error("    如果是要发到云端，用 --base https://你的域名/ 指定地址。\n");
      process.exit(1);
    }
    pick = FORCE_IP
      ? { address: FORCE_IP, name: "手动指定", score: 999, outbound: false }
      : cands[0];
    BASE = "http://" + pick.address + ":" + PORT + "/";
  } else {
    /* 云端模式：没有「本机地址」这个概念，只用于打印 */
    pick = { address: BASE.replace(/^https?:\/\//i, "").replace(/\/$/, ""), name: "云端", outbound: false };
  }

  /* ---- 版本清单 ---- */
  const VER_FILE = path.join(ROOT, "version.json");
  if (!fs.existsSync(VER_FILE)) {
    console.error("\n  ✗ 找不到 version.json，先跑一次：node scripts/publish-update.js\n");
    process.exit(1);
  }
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(VER_FILE, "utf8"));
  } catch (e) {
    console.error("\n  ✗ version.json 不是合法 JSON：" + e.message + "\n");
    process.exit(1);
  }
  const appVer = String(manifest.app || "");

  /* ---- 只写注入文件（构建前置步骤）---- */
  if (PREPARE_ONLY) {
    /* 云端源优先：已经配好固定公网地址时，别被一次局域网发布悄悄覆写回
       192.168/172.x。曾因此把电脑以太网口烧进 APK，手机装上一开机就
       「连不上内容源，检查网络」。真要用局域网，显式加 --force-lan。 */
    let existing = "";
    try { existing = fs.readFileSync(SRC_FILE, "utf8").trim(); } catch (e) {}
    const forceLan = process.argv.includes("--force-lan");
    if (existing && /^https:\/\//i.test(existing) && !forceLan) {
      console.log("\n  已有云端更新源，保留不改：" + existing);
      console.log("  本次局域网发布仍会起服务；要用局域网地址覆盖 APK 默认源，加 --force-lan。");
    } else {
      fs.writeFileSync(SRC_FILE, BASE + "\n", "utf8");
      console.log("\n  已写入 作品/_ota_source.txt，接下来构建会把地址带进 APK。");
    }
    console.log("\n  电脑局域网地址：" + pick.address + ":" + PORT +
                (pick.outbound ? "（默认路由出口）" : ""));
    if (cands.length > 1) {
      console.log("  其它网卡：" + cands.slice(1, 4)
        .map((c) => c.address + "(" + c.name + ")").join("  "));
    }
    console.log("");
    process.exit(0);
  }

  /* ---- 整理 _ota ---- */
  rmrf(OTA);
  fs.mkdirSync(OTA, { recursive: true });

  const outManifest = JSON.parse(JSON.stringify(manifest));
  const rows = [];

  if (NO_APK) {
    outManifest.apk = null;
    rows.push(["主程序", "不推（只发内容）", ""]);
  } else {
    const apk = findApk();
    if (apk) {
      /* 文件名必须纯 ASCII：公寓里的中文名在 DownloadManager 拼 URL 时不会自动编码，
         结果就是「提示已开始下载」但一条请求都发不出去。 */
      const name = "zuopin-" + (appVer || "new") + ".apk";
      const buf = fs.readFileSync(apk);
      fs.writeFileSync(path.join(OTA, name), buf);
      outManifest.apk = { version: appVer, url: name, bytes: buf.length };
      rows.push(["主程序", name, (buf.length / 1048576).toFixed(2) + " MB"]);
    } else {
      outManifest.apk = null;
      rows.push(["主程序", "没找到 APK，先构建一次", ""]);
    }
  }

  if (outManifest.pack && outManifest.pack.url) {
    const src = path.join(ROOT, outManifest.pack.url);
    if (fs.existsSync(src)) {
      const buf = fs.readFileSync(src);
      fs.writeFileSync(path.join(OTA, path.basename(outManifest.pack.url)), buf);
      rows.push(["内容包", path.basename(outManifest.pack.url), (buf.length / 1024).toFixed(0) + " KB"]);
    } else {
      rows.push(["内容包", "清单里有但文件不存在：" + outManifest.pack.url, ""]);
      outManifest.pack = null;
    }
  } else {
    rows.push(["内容包", "无", ""]);
  }

  fs.writeFileSync(path.join(OTA, "version.json"), JSON.stringify(outManifest, null, 2) + "\n", "utf8");
  rows.push(["清单", "version.json", appVer]);

  /* 把地址也写出去，下次构建 APK 会自带这个源 */
  fs.writeFileSync(SRC_FILE, BASE + "\n", "utf8");

  /* ---- 打印 ---- */
  const W = 54;
  console.log("\n" + "=".repeat(W));
  if (BASE_ARG) {
    console.log("  更新源（云端）：");
    console.log("      " + BASE);
  } else {
    console.log("  手机上填这个地址（和电脑连同一个 WiFi）：");
    console.log("      " + pick.address + ":" + PORT);
  }
  console.log("\n  位置：「我的 → 其他 → 更新源 → 设置」");
  console.log("=".repeat(W));
  rows.forEach((r) => {
    console.log("  " + String(r[0]).padEnd(6) + "  " + String(r[1]).padEnd(34) + " " + r[2]);
  });
  if (!BASE_ARG && cands.length > 1) {
    console.log("\n  这台电脑还有别的网卡。如果手机连不上，换一个再试：");
    cands.slice(0, 5).forEach((c) => {
      console.log("      --ip " + c.address.padEnd(16) + " (" + c.name + ")");
    });
  }
  console.log("");

  if (NO_SERVE) {
    console.log("  上传目录已准备好：" + path.relative(REPO_ROOT, OTA));
    console.log("  这个目录里的文件就是手机需要拉的全部内容。\n");
    process.exit(0);
  }

  /* ---- 起服务 ---- */
  const MIME = {
    ".json": "application/json; charset=utf-8",
    ".apk": "application/vnd.android.package-archive",
    ".html": "text/html; charset=utf-8",
    ".txt": "text/plain; charset=utf-8"
  };

  const server = http.createServer((req, res) => {
    let p = "/";
    try { p = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch (e) {}
    if (p === "/") p = "/version.json";
    /* 只认 _ota 下的平铺文件；basename 顺便挡掉 ../ 穿越 */
    const file = path.join(OTA, path.basename(p));
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("not found: " + p);
      console.log("  404  " + p);
      return;
    }
    const st = fs.statSync(file);
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Content-Length": st.size,
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*"
    });
    fs.createReadStream(file).pipe(res);
    console.log("  200  " + p + "   " + (st.size / 1024).toFixed(0) + " KB   ← 手机来拉了");
  });

  server.on("error", (e) => {
    if (e.code === "EADDRINUSE") {
      console.error("\n  ✗ 端口 " + PORT + " 被占用了，换一个：node scripts/serve-update.js --port 8801\n");
    } else {
      console.error("\n  ✗ 服务起不来：" + e.message + "\n");
    }
    process.exit(1);
  });

  server.listen(PORT, "0.0.0.0", () => {
    console.log("  服务已启动，等手机来连…（按 Ctrl+C 停止）");
    console.log("  自测：浏览器打开 " + BASE + "version.json\n");
  });
})();
