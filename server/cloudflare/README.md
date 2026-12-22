# 公网部署：Cloudflare Pages + Functions + D1（M1 上线步骤）

> 状态：**适配代码已写好，但尚未在你的 Cloudflare 账号上实测**（S1/S2 已在本地 `dev_server` + SQLite 与 53 个测试文件上验证）。部署前请先读完全文；如校园网/手机网络访问不稳定，改走腾讯云 CloudBase 或学院内网（API 契约不变）。
> 不要在本仓库提交 `cloud.json`、`ai_key.bin`、`我的记录.json`、记录快照等本地凭据/个人数据。

## 1. 准备 Cloudflare 账号与工具

```powershell
npm install -g wrangler        # 或 npx wrangler
wrangler login
```

## 2. 建 D1 数据库并建表

```powershell
cd 作品
wrangler d1 create school
# 把输出的 database_id 填入下面的 wrangler.toml（不要提交该文件到公开仓库）
wrangler d1 execute school --file server/schema.sql
```

`server/schema.sql` 与本地 SQLite dev_server 共用（含 teachers / teacher_sessions / classes / students / student_sessions / events / student_state / assignments / grants / course_packs / audit_logs）。

## 3. 绑定并部署

1. 新建一个 Pages 项目（Direct Upload 或 Git 连接均可），项目根目录指向包含 `index.html` 的静态目录。
2. 把 `server/cloudflare/functions/` 复制/软链到 Pages 项目根目录的 `functions/`（Cloudflare Pages 约定：`functions/api/school/[[path]].js` 映射 `/api/school/*`）。
   ```powershell
   # 例：在作品目录下（若确认不会被一起上传 node_modules，仅作为本地 wrangler pages dev 用）
   Copy-Item -Recurse server\cloudflare\functions functions
   ```
   注意：`functions/api/school/[[path]].js` 里的相对引用（`../../../../school_core.js` 等）依赖 `server/` 与 `functions/` 在同级；如果部署时只上传静态文件 + 单一边界函数，推荐改用 wrangler 的项目根目录同时包含 `server/` 与 `functions/`，并在 `.assetsignore` 排除 `node_modules/`、`server/`、`tests/`（只让 `functions` 被编译，不当作静态资源公开）。
3. 在 `wrangler.toml` 绑定 D1 与环境变量：
   ```toml
   name = "zuopin-school"
   compatibility_date = "2026-12-01"
   compatibility_flags = ["nodejs_compat"]
   pages_build_output_dir = "./_deploy_static"
   [[d1_databases]]
   binding = "DB"
   database_name = "school"
   database_id = "<你的 database_id>"
   [vars]
   ALLOW_ORIGIN = "https://<你的 pages 域名>"
   ```
   `_deploy_static` 放纯静态文件：`index.html`、`app.css`、`school.js`、`privacy.html`、`teacher.html`、`teacher.js`、`school_stats.js`、`knowledge.js`、`retrieval.js`、`kt_model.js`、`prereq.js`、`teach_refs.js` 以及页面引用的脚本/图标（可先直接复制所需文件；确保不包含 `cloud.json`/`ai_key.bin`/`我的记录.json`/`node_modules`）。
4. 首次部署后，向 D1 写入试点教师 / 管理员 / 班级（示例 SQL，请替换邀请码/班级码/名称）：
   ```sql
   INSERT INTO teachers(id,name,role,status,invite_code,created_at) VALUES('t_demo','林老师','teacher','active','TEACH2026', unixepoch()*1000);
   INSERT INTO teachers(id,name,role,status,invite_code,created_at) VALUES('t_admin','学院管理员','admin','active','ADMIN2026', unixepoch()*1000);
   INSERT INTO classes(id,name,course_id,course_name,term,join_code,teacher_id,active,created_at)
   VALUES('c_gs_demo','高等数学 · 试点班','gs','高等数学','2026 秋','GS2026','t_demo',1, unixepoch()*1000);
   ```
   课程包可暂用本地 dev_server seed 的 `szu.gs.2026` 数据方式，或调用管理员接口 `POST /api/school/admin/course-packs` 创建后 `POST .../approve` 审核。
5. 部署后自检：
   - `GET https://<域名>/api/school/health` 返回 `{ok:true,...}`；
   - 学生端能加入班级、离线后再联网同步；
   - 教师端 `teacher.html` 登录、看板有数据（≥5 人样本才显示）、导出 md/csv 正常；
   - `node scripts/eval/secret_scan.js` 高风险 0（排除 `cloud.json`）；
   - 记录访问入口与日期，用于学院**应用证明**（A6）。

## 4. 备用部署路径

| 方案 | 做法 | 适用 |
|---|---|---|
| 腾讯云 CloudBase / 云函数 + 托管 MySQL | 用同一套 `school_core.js` 包一层 HTTP 函数，替换存储适配为 MySQL | 国内访问更稳；需腾讯云账号 |
| 学院内网服务器 | Node + Postgres/MySQL + Nginx HTTPS | 正式校级试点；数据不出校 |

## 5. 安全提醒

- **不要**把管理员邀请码 `ADMIN2026`/教师邀请码 `TEACH2026` 用于正式公网试点，部署后请改为随机值并妥善分发；
- 不把 `cloud.json`、`ai_key.bin`、`我的记录.json`、`记录快照/`、构建产物 `dev_school.db` 上传到 Pages / Git；
- 不把 AI Key 放进服务端环境变量用于学生端请求（当前服务端不存任何 AI Key）；
- 正式试点前请按《校级试点方案与知情同意》与学生签署/勾选同意，并核对 `privacy.html` 的联系方式。
