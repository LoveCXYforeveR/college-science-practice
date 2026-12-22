# 校级演示版服务端（S1）

> 对应设计：`D:\WorkBuddy\2026-12-11-19-13-38\校级演示版-技术设计.md`
> 当前实现：**S1 + S2 + S3** ——
> S1：入班 / 会话 / 最小云同步 / 离线补传 / 退出与云端删除 / 导出 / 健康检查；
> S2：学情聚合纯函数 `school_stats.js` + 教师端 `teacher.html/teacher.js`（邀请码登录 / 班级 / 聚合看板 / 讲评建议 / 布置任务 / 导出 / 匿名学生列表 / L2 授权报告与审计）+ 本地开发服务；
> S3：课程包 v1 创建/校验/审核/教师可见列表、学生端授权按钮 UI、教师端授权报告弹窗、Cloudflare Pages Functions + D1 适配（`server/cloudflare/`，**尚未实账号部署**）。
> 仍未做：公网实账号部署与应用证明、AI 讲评草稿（服务端不存 AI Key，暂由规则文本替代）、多课程/SSO（赛后）。

## 本地跑起来（不需要登录任何云账号）

```powershell
cd 作品
node server/dev_server.js --fresh
# 学生端：http://127.0.0.1:8788/index.html
# 首页会出现「班级模式 · 未加入」→ 点「加入班级」
# 演示班级码：GS2026（首次自动 seed 高等数学 · 试点班）

# 教师端：http://127.0.0.1:8788/teacher.html
# 演示教师邀请码：TEACH2026（林老师，已 seed 高数试点班）
```

- 同一端口提供静态页面与 `/api/school/*`（同源，无 CORS 麻烦）；
- SQLite 数据库：`server/dev_school.db`（仅本地开发；`--fresh` 清空重建）；
- 需要 Node >= 22.5（使用内置 `node:sqlite`）；本机 Node 24 已验证；
- 这是**本地演示/联调服务**，绑定 `127.0.0.1`，不要直接暴露公网。

## 接口（S1）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/school/health` | 健康检查 `{ok:true,data:{service:"school"}}` |
| POST | `/api/school/join` | `{joinCode, nickname, consent:true}` → 返回 token / 匿名编号 / 班级信息 |
| GET | `/api/school/session` | 当前学生会话 + 班级 + 已布置任务 `assignments[]` |
| POST | `/api/school/sync` | `{baseRev, deviceId, events[], state?}` → 幂等入账 + 拉取 since 之后事件 + 服务器 rev |
| POST | `/api/school/sync/push` | 同上但只推不拉 |
| GET | `/api/school/sync/pull?since=N` | 只拉增量 |
| GET | `/api/school/export` | 导出自己的云端数据（匿名事件 + 状态文档） |
| POST | `/api/school/leave` | `{deleteCloud?:boolean}` → 退出班级（可选删除云端事件与状态） |

- 鉴权：`Authorization: Bearer <token>`（token 只在学生端本机保存；服务端只存 SHA-256）；
- 事件幂等：`UNIQUE(student_id, eid)`；重复上传返回 `dup` 不重复入账；
- 白名单校验：事件字段/长度/时间/atom/coach；状态文档只允许 `teachingProgress / prefs / summary`，上限 64KB；
- 不保存 AI Key、不保存聊天全文、不保存图片。

### S2 新增接口（教师端 + 授权）

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/api/school/grant` | 学生主动授权本班教师查看个人报告（L2，默认 7 天，可设过期）→ `{grantId}` |
| DELETE | `/api/school/grant/:id` | 学生撤销授权 |
| POST | `/api/school/teacher/login` | `{inviteCode}` → 教师会话 token（邀请制，MVP；后续换邮箱/SSO） |
| GET | `/api/school/teacher/course-atoms` | 当前课程考点列表（高数 110 个，来自 `data/gs_atoms.json`） |
| GET / POST | `/api/school/teacher/classes` | 我的班级（含人数/班级码）/ 新建班级（首版仅 gs） |
| POST | `/api/school/teacher/classes/:id/rotate-code` | 轮换班级码（旧码失效） |
| POST | `/api/school/teacher/classes/:id/assignments` | 布置小练 `{title, atomIds[]}`（≤8 个、必须在课程包内） |
| GET | `/api/school/teacher/classes/:id/dashboard` | **只返回班级聚合**：统计/最可能忘/错因/检验/建议；<5 人隐藏；无姓名/无原始事件 |
| GET | `/api/school/teacher/classes/:id/students` | 学生匿名列表（匿名码/昵称/是否授权），无作答明细 |
| GET | `/api/school/teacher/classes/:id/export?format=md\|csv` | 导出聚合报告（无个人明细），写审计 |
| POST | `/api/school/teacher/classes/:id/suggestions` | 规则讲评建议（不调用 AI；可后续加 AI 草稿） |
| GET | `/api/school/teacher/classes/:id/students/:anonCode/report` | 个人报告（**仅有效授权**；每次查看写审计） |

- 聚合口径在 `school_stats.js`，三态/掌握/遗忘直接复用 `kt_model.js`；`topForgot`/建议只基于 ≥5 人的考点；
- 教师 token 与学生 token 隔离：学生 token 调教师接口返回 401。

### S3 新增（课程包 v1 / 授权 UI / 公网适配）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/school/teacher/course-packs` | 教师看已审核课程包；管理员看全部（草稿+已审核） |
| POST | `/api/school/admin/course-packs` | 管理员创建课程包草稿（schemaVersion=1；校验来源/考点/题-考点映射；服务端算 fnv1a 校验和） |
| POST | `/api/school/admin/course-packs/:id/approve` | 管理员审核通过；教师端才可见 |
| — | 学生会话 `GET /api/school/session` | 新增 `grant` 字段（当前有效授权或 null）；学生端弹窗可一键授权/撤销，教师端学生列表可查看授权报告弹窗 |
| — | `server/cloudflare/` | D1 存储适配 `d1_store.js` + Pages Function 入口 + 部署步骤 `README.md`（**需你的 Cloudflare 账号实测**） |

- 本地 seed 增加管理员邀请码 `ADMIN2026` 与默认已审核高数课程包 `szu.gs.2026`（110 考点，来源/覆盖范围如实标注）；
- `teacher.html` 新增「课程包」列表（名称/版本/考点数/来源）、授权学生「查看报告」按钮与弹窗（调用 L2 接口并写审计）；
- 云部署说明：`server/cloudflare/README.md`；部署前不要使用默认邀请码 `TEACH2026`/`ADMIN2026`。

## 公网部署路径（M1 上线阶段）

当前默认推荐 **Cloudflare Pages + Functions + D1**（设计文档 §0.3）：

1. 把 `作品/` 静态站点（至少 `index.html`、`app.css`、`school.js`、`privacy.html` 及页面引用的脚本）部署到 Cloudflare Pages；
2. 用 `wrangler d1 create school` 建库，`wrangler d1 execute school --file server/schema.sql` 建表；
3. 在 Pages Functions 里包一层 `server/school_core.js`（D1 存储适配与入口文件在 S3 部署切片补齐，需实测校园网/手机网络可达性）；
4. 若 Cloudflare 在国内访问不稳定，再切腾讯云 CloudBase / 学院内网方案（API 契约不变，只需替换 store 适配层与 `dev_server` 部署方式）。

> 注意：部署与 D1 适配需要你的 Cloudflare 账号与实测；在完成之前，以本地 `dev_server.js` 作为可运行演示与联调环境，对外材料不宣称已上线。
