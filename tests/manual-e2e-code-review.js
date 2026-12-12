/* 真实 Key 端到端：单文件版 → 填 Key → 点「帮我看看」→ 读结果卡 */
"use strict";
const path = require("path"), fs = require("fs");
const { chromium } = require("playwright-core");
const FILE_URL = "file:///" + path.resolve(__dirname, "../作品-手机版.html").replace(/\\/g, "/");
const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const KEY = process.env.DS_KEY || "";

(async () => {
  if (!KEY) { console.error("缺少 DS_KEY"); process.exit(1); }
  const browser = await chromium.launch({ executablePath: fs.existsSync(EDGE) ? EDGE : undefined, headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 900 } });
  const errs = [];
  page.on("pageerror", e => errs.push(e.message));
  page.on("console", m => { if (m.type() === "error") errs.push("console:" + m.text().slice(0, 120)); });
  /* 自动接受确认框 */
  page.on("dialog", d => d.accept());

  await page.goto(FILE_URL);
  await page.waitForFunction(() => typeof showView === "function", null, { timeout: 30000 });

  /* 写入 Key（只存在浏览器 localStorage，不落盘） */
  await page.evaluate(({ key }) => {
    localStorage.setItem("sd_ai_direct_v1", JSON.stringify({
      baseUrl: "https://api.deepseek.com/v1", model: "deepseek-chat",
      visionModel: "deepseek-chat", key
    }));
  }, { key: KEY });
  await page.reload();
  await page.waitForFunction(() => typeof showView === "function", null, { timeout: 30000 });
  await page.waitForTimeout(900);

  await page.evaluate(() => {
    const m = document.getElementById("profileModal");
    if (m) { m.classList.remove("show"); m.style.display = "none"; }
  });

  const aiOk = await page.evaluate(() => aiAvailable());
  console.log("AI 可用:", aiOk);

  await page.click("#codeEntry");
  await page.waitForTimeout(300);
  await page.fill("#codeIdea", "两层循环，外层从2到n，内层判断能不能整除");
  await page.fill("#codeSrc", [
    "#include <stdio.h>",
    "int main(){",
    "  int n,i,j,flag;",
    "  scanf(\"%d\",&n);",
    "  for(i=2;i<=n;i++){",
    "    flag=1;",
    "    for(j=2;j<n;j++){",
    "      if(i%j==0){ flag=0; break; }",
    "    }",
    "    if(flag) printf(\"%d\\n\",i);",
    "  }",
    "  return 0;",
    "}"
  ].join("\n"));
  await page.fill("#codeSymptom", "输出不对，4 之后都错了");

  console.log("点击「帮我看看」，等待模型…");
  await page.click("#codeGo");

  /* 等结果卡出现（最多 90 秒） */
  let text = "";
  for (let i = 0; i < 90; i++) {
    await page.waitForTimeout(1000);
    text = await page.evaluate(() => {
      const el = document.getElementById("codeResult");
      return el ? el.textContent.trim() : "";
    });
    if (text && !/正在看你的代码/.test(text)) break;
  }

  console.log("\n--- 结果卡内容 ---");
  console.log(text || "(空)");

  await page.screenshot({ path: path.join(__dirname, "_shot_real.png"), fullPage: true });

  const hasLine = /第 \d+ 行/.test(text);
  const hasAsk = /？/.test(text);
  const hasUnderstood = /我理解你要做的是/.test(text);
  const leaked = /#include|int main/.test(text);   /* 结果里不该出现完整代码 */
  const isErr = /网络错误|Key 无效|失败|超时/.test(text);

  console.log("\n--- 判定 ---");
  console.log("复述理解:", hasUnderstood, " 行号:", hasLine, " 反问:", hasAsk, " 疑似泄露代码:", leaked, " 是错误:", isErr);
  console.log("JS 错误:", errs.length ? errs.slice(0, 2) : "无");

  await browser.close();
  const bad = [];
  if (!aiOk) bad.push("AI 不可用");
  if (!text) bad.push("结果为空");
  if (isErr) bad.push("调用失败");
  if (leaked) bad.push("结果里出现完整代码（违反铁律）");
  console.log(bad.length ? "✗ " + bad.join("; ") : "✓ 端到端通过");
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error("异常:", e.message); process.exit(1); });
