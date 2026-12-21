# 评测复现指南（E5）

> 本目录是「方向 01 · AI 前沿技术与创新应用」的四项技术补全（RAG / Agent 决策轨迹 / 知识追踪 / 量化评测）的评测脚本与实测数据。
> 原则：**只读真实记录与真实测量文件；样本不足一律写「样本不足」，不编数字、不伪造链接。**

## 一、一键复现（离线，不联网、不需要 Key）

```powershell
cd 作品
node scripts/eval/run_all.js
```

依次运行：

| 脚本 | 对应任务 | 说明 | 输出 |
|---|---|---|---|
| `rag_eval.js` | R5 | 13 条固定检索查询（4 学科正例 12 + 负例 1），检查考点解析、六类证据、≤8 条 / ≤1200 字、确定性 | 终端表格；`--out` 可存 JSON |
| `kt_calibrate.js` | K4 | 读 `作品-桌面版/我的记录.json` + 最近快照，去重后跑 BKT + 遗忘模型校准与规则基线对比；<20 条只写样本不足 | 终端 / `--json` |
| `quality_sample.js` | E2 | 对 `data/quality_samples.json` 的 40 条真实 Key 抽样做规则 5 维 rubric，生成 CSV | `quality_rubric.csv` |
| `stability.js` | E1 | 汇总真实 Key 端到端耗时、流式/停止、40 条成功率、低端性能 | 终端 / `--json` |
| `secret_scan.js` | E5 | 提交前脱敏扫描（Key / 手机号 / 身份证 / 凭据文件 / 本机路径） | 退出码 0/1 |

单独跑某一个：`node scripts/eval/rag_eval.js`、`node scripts/eval/kt_calibrate.js` 等。

## 二、数据文件（`scripts/eval/data/`）

| 文件 | 来源 | 说明 |
|---|---|---|
| `ai_e2e_result.json` | 12-20 真实 Key 端到端（桌面服务 `/api/ai/*`） | 9 个端点返回与耗时；不含 Key |
| `ai_stream_result.json` | 12-21 重跑真实 Key 流式端到端 | 桌面进度 / 手机直连 SSE / 停止中断 |
| `quality_samples.json` | 12-21 真实 Key 抽样 40 条（check / remedy / similar / ask × 10 考点） | 抽样脚本见评测报告「复现」节；不含 Key |
| `bench_lowend_result.json` | 12-20 低端基准（桌面 Edge / 模拟器 WebView / CPU 4× 降速） | 见 `性能基准.md` |
| `rag_eval_result.json` | `rag_eval.js --out` 生成 | 13 条抽查结果 |

## 三、需要真实 Key 的测量怎么复现（不落盘 Key）

1. 桌面版首次运行后在设置里填入自己的模型 Key（保存在本机 `作品-桌面版/ai_key.bin`，DPAPI 加密；**不要提交、不要外传**）。
2. 端到端：用桌面版内置服务（`作品-桌面版/作品.exe` 或 `python 作品-桌面版/app.py`），逐端点调用 `/api/ai/check|remedy|code-review|ask|solution|similar|generate|solve|wrong`，记录返回与耗时，写成 `data/ai_e2e_result.json` 同结构。
3. 质量抽样：以 10 个考点 × 4 个端点（check / remedy / similar / ask）调用后端同名函数，保存每次的输入摘要 / 耗时 / 是否成功 / 原始返回，写成 `data/quality_samples.json`（示例条目字段：`id, api, subject, kp, input, ok, ms, data, error`）。
4. 流式：在请求进行中轮询 `/api/ai/progress`（桌面）或注入内存配置走 `aiDirect`（手机直连 SSE），记录首片 / 增量次数 / 总耗时 / 点「停止」后的返回；写成 `data/ai_stream_result.json`（`{at, pass, result:{desktop,direct}}`）。
5. 跑 `node scripts/eval/stability.js` 与 `node scripts/eval/quality_sample.js` 汇总。

> 真实 Key 只在本机内存 / DPAPI 文件中使用；本仓库源码与数据文件不含任何 Key。

## 四、质量 rubric 口径（E2）

- 每条样本 5 个**规则可客观判定**的维度：结构合规、公式规范（`$` 成对 / `\frac` 必在数学环境 / `\left\right` 配对 / 无 HTML 标签）、内容完整（why/解析/诊断+补讲+合法变式）、不照抄原题、长度适中。
- **学科准确性需要人工复核**：`quality_rubric.csv` 末列留空待填；未复核前不宣称准确率。
- 样本数 <30 时汇总只作参考，不报「通过率达标」。

## 五、脱敏与提交

- `node scripts/eval/secret_scan.js` 为 0 高风险才适合打包提交（`cloud.json` 等本地凭据文件必须排除；当前 `cloud.json` 已在 `.gitignore`，但工作区仍在，扫描会提醒）。
- 桌面版 `作品-桌面版/` 里的 `ai_key.bin`、`ai_config.json`、`我的记录.json`、`记录快照/` 属个人数据，打包比赛材料时不要带上。
- 公开分发/提交用的手机版或 APK 需用**空 Key 构建**（`packaging/` 构建链会剔除 `ai_default.js` 里的 Key）。
