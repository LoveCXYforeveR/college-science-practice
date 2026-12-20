# 作品 · 项目说明

完整交接文档见上一级目录 `../HANDOFF.md`（工作区根）。接手前先读它，尤其是：

- 上传边界：只有用户明确说「上传」才执行；git push 从不擅自做。
- 云端 APK 必须用 GET 验证（HEAD 会假报成功），发布脚本已内置。
- 当前 `npm test` 有 1 项既有失败，与近期改动无关，详见交接文档 §5。
- 数字口径统一走 `scripts/lib/bank-count.js`，改题库后跑 `stats.js --write-docs`。
- 工作区根 `_build_apk_assets.js`、`_szu_ocr/`、`_android_build/` 不在任何 git 仓库内。

仓库在 `作品/.git`（不是工作区根）。
