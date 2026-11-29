# -*- coding: utf-8 -*-
"""读电脑端的 AI 配置（ai_config.json + ai_key.bin），生成 APK 用的 ai_default.js。

这样手机装上就能直接用，不用再手填 Key。
注意：Key 会被打进 APK，请勿把 APK 发给别人。

云端分发（公有读）时用 PUBLIC_BUILD=1 生成「空 Key」版：
桶里的 APK 任何人都能下载，内嵌真 Key 等于公开凭证。
手机端仍可在「我的 → AI 设置」里手填 Key，功能不缺，只是不预置。
"""
import io
import json
import os
import sys

PUBLIC = os.environ.get("PUBLIC_BUILD") == "1"

ROOT = os.path.dirname(os.path.abspath(__file__))
DESKTOP = os.path.join(os.path.dirname(ROOT), "作品-桌面版")
OUT = os.path.join(ROOT, "ai_default.js")

sys.path.insert(0, DESKTOP)
os.chdir(DESKTOP)
try:
    import app  # noqa: E402
    cfg = app.read_ai_config() or {}
    key = app.read_ai_key() or ""
except Exception as e:            # 换台机器构建时 DPAPI 解不开，不该让打包失败
    print("⚠ 读取电脑端 AI 配置失败：%s" % e)
    print("  仍然继续打包，手机端需要手动填 Key")
    cfg, key = {}, ""

payload = {
    "mode": cfg.get("mode") or "cloud",
    "baseUrl": cfg.get("baseUrl") or "https://api.deepseek.com/v1",
    "model": cfg.get("model") or "deepseek-v4-pro",
    "visionModel": cfg.get("visionModel") or "deepseek-flash",
    "key": "" if PUBLIC else key,
}

if PUBLIC:
    js = (
        "/* 云端公开发布版：不内嵌 API Key。\n"
        "   手机端「我的 → AI 设置」可自行填写。 */\n"
        "window.__AI_DEFAULT__ = %s;\n"
    ) % json.dumps(payload, ensure_ascii=False)
else:
    js = (
        "/* 构建时自动生成（%s）——与电脑端同一套 AI 配置。\n"
        "   含 API Key，不要把 APK 转发给别人。 */\n"
        "window.__AI_DEFAULT__ = %s;\n"
    ) % (os.path.basename(OUT), json.dumps(payload, ensure_ascii=False))

io.open(OUT, "w", encoding="utf-8").write(js)

print("ai_default.js 已生成")
print("  baseUrl:", payload["baseUrl"])
print("  model:", payload["model"], "| vision:", payload["visionModel"])
print("  key:", "公开发布版：已置空" if PUBLIC else (("已读取，长度 %d" % len(key)) if key else "⚠ 没读到 Key（手机需手动填）"))
