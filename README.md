# 作品 · 大学理科练习

一个**不注册账号、不上传学习数据**的大学理科刷题工具。

题库 → 智能组卷 → 判分 → 错题诊断 → AI 讲解，全流程闭环，可完全离线运行。
网页 PWA、安卓 APK、单文件 HTML、Windows 桌面版 —— 同一份代码，四种形态。
界面有四套皮肤（新用户默认「雾白」）；另有可选的**班级模式**（自建服务端，学生自愿加入、教师端只看聚合）。

<p align="center">
  <img src="docs/screenshots/redesign/01-wubai-home-light.png" width="47%" alt="首页 · 雾白（默认皮肤）">
  <img src="docs/screenshots/redesign/03-ketang-home-light.png" width="47%" alt="首页 · 课堂蓝">
</p>
<p align="center">
  <img src="docs/screenshots/redesign/07-onboarding-skin-picker.png" width="30%" alt="新手教程第一步：挑皮肤">
  <img src="docs/screenshots/redesign/10-wubai-mastery.png" width="30%" alt="掌握度">
  <img src="docs/screenshots/redesign/11-wubai-concept.png" width="30%" alt="概念动画">
  <br>
  <sub>新用户默认雾白，教程第一步可实时切换四套皮肤；知识点按薄弱优先排序</sub>
</p>

---

## 为什么做这个

大学理科有个很具体的困境：

- 作业交上去没人批，错在哪不知道
- 课后习题卡住了，晚上十点找不到人问
- 期末突击刷题，但**刷过的题不记得为什么错**，下次还是错

市面上的工具解决不了这三点：K12 产品不覆盖大学内容；通用 AI 能解题但不管理你的错题和薄弱点；而在意的另一点是——**没人愿意为了刷个题把手机号、学校、学习记录全交出去**。

所以这个项目的取舍从一开始就很明确：**本地优先，数据不出设备**。没有账号系统，没有云端同步，没有埋点。学习记录存在你自己设备的 localStorage 里，AI Key 由你自己填（或者构建时内嵌到只有你能拿到的安装包里）。

## 它是什么，不是什么

| 是 | 不是 |
|---|---|
| 一个完整的学习闭环（组卷 → 判分 → 诊断 → 复习） | 不是题库规模战 —— 规模见下方自动生成的统计 |
| 一个本地优先的工具 | 不是云平台 —— 默认无账号、无同步、无排行榜；班级模式需学生自愿加入并阅读隐私说明 |
| 一份可以读、可以改、可以自己加题库的代码 | 不是商业产品 —— 没有会员、没有广告位 |

## 当前规模

<!-- STATS:BEGIN -->
<!-- 本块由 `node scripts/stats.js --write-docs` 生成，不要手改；`--check` 会卡住漂移 -->

| 指标 | 数值 |
| --- | --- |
| 学科 | 4 |
| 卷（知识点分类） | 49 |
| 题库题目（`bank.json` 原始） | 9069 |
| **首页显示的题数** | **9071** |
| 带稳定 ID 的题目 | 9069 |
| 带来源标记的题目 | 6926 |
| 解答题 | 2045 |
| 先修关系（hard / soft） | 296 条（216 / 80） |
| 已接入先修图的考点 | 201 个 |
| 可机器验证的题（verify） | 87 / 9159（其中 2 条算出来与答案不符） |
| 知识域 / 已归属章节 | 29 个 / 49 个 |
| 单选题 / 多选题 / 判断题 | 7293 / 533 / 1195 |
| `bank.json` 体积 | 3.12 MB |

> 两个题数为什么不同：「首页显示的题数」= 去重后的知识点题（8981）+ 内置卷题（90）。
> `buildBankPapers()` 会跨分类按题干去掉 39 道重复题，同时并入 5 个内置卷。
> 两个数都由 `scripts/lib/bank-count.js` 现算，算法与页面逐字一致，不手写。

<!-- STATS:END -->

## 先修关系图

201 个原子考点之间有 296 条带理由的先修边（216 条 hard / 80 条 soft），回答的是「这个考点卡住，是不是因为前面的没会」。

数据在 `prereq.json`（人工维护），`prereq.js` 是它的运行时形态，由
`node scripts/validate-prereq.js --emit` 生成——**校验不过不会生成**。

每条边三个字段：

```json
{ "source": "int_basic", "target": "int_sub", "type": "hard",
  "reason": "凑微分换元最后仍要落回基本积分公式，表不熟换完元照样积不出来" }
```

- `source` 是先修，`target` 是后继
- `type`：`hard` = 不会 source 就做不对 target；`soft` = 有帮助但不是必需
- `reason` 必须写清「为什么必须先会」，校验器会拒绝过短的敷衍文字

**刻意不做的两件事**：

1. **不建跨学科边**。物理确实要用微积分，但那属于工具熟练度，不是知识点缺失。练物理时被推去补高数，体验是割裂的。
2. **不递归回溯**。最长先修链有 9 层（`domain → limit_concept → deriv_def → deriv_basic → int_concept → int_basic → def_nl → app_area → app_volume`），一次推到定义域对用户毫无意义。答错只退**一步**到直接前置，而且：
   - 错 1 次不提示（可能是手滑），连错 2 次才提示
   - 中间答对一次就把计数清零
   - 前置掌握度已经 ≥ 80% 就不往回推（问题不在这儿）
   - 根考点（没有前置）不提示
   - **不自动跳转**，只给一个按钮，练不练由用户决定

校验器抓的东西：端点不存在、自环、成环（三色 DFS 打印完整环路）、跨学科、重复边、reason 过短、
兜底考点混入、以及 `prereq.json` 与 `prereq.js` 不同步。201 个考点里没有任何一个游离在图外。

### 答错之后发生什么

不是一上来就判定「你前置没学好」，而是分两层：

1. **换一道同考点的题再确认**（答错 1 次就出现，语气是中性的）
   —— 一道题错，可能是这道题不会，也可能是这个考点不会。先做同考点的另一道题，
   确认题也错，才说明是这个考点本身的问题。确认题会跳过刚做错的那道，优先挑没做过的。
2. **连错 2 次才提「可能卡在前置 X」**，并给出可点的按钮

两块同时存在时都显示，**不替用户做决定**。

### 每个考点一道诊断题

`diagnostic.json` 里，201 个考点各有一道「代表题」——从该考点的题里按
「题干 24–220 字 + 有解析 + 优先单选 + 长度接近 70 字」挑出来。
第一次点某个从没做过的考点时，这道题会排到练习队列最前面：
对了说明基础还在，不必刷十道；错了才值得认真练。

由 `node scripts/build-diagnostic.js` 生成，`--check` 卡住与题库的漂移。

### 考点 ID 跳转表

知识点一旦删除、改名或拆分，旧 ID 就不再是节点。但历史存档、旧分享链接、
从别的设备导入的记录里可能还带着它——直接当「不存在」处理，用户看到的是
「你的记录坏了」，而实际上只是 id 换了名字。

`id-aliases.json` 就是留这张表：旧 ID → 现有的代表考点。页面里
`resolveAtomId()` 会在入口处解析，`atomLabel()` 显示时会带「已迁移」标注。

**当前是空表**——还没有删除或改名的考点。机制和校验先就位，
真到要动 ID 的那天，改这张表，而不是去改历史数据。

校验器卡四条：旧 ID 不能同时还是现存考点、targets 必须都存在、
不能含自己、不能指向另一个别名（要求直接指最终考点，避免链式跳转成环）。

### verify：换一条路把答案再算一遍

题库的答案是人工/模型给的，从来没用第二种方法核过。抄错一个数字、写反一个符号，
页面照跑、用户照错，**没有任何现象**。verify 就是同一道题换个方式再算一次。

做法不是给 8033 道题硬写表达式（写不完），而是**认出题型 → 用规则算 → 和答案比对**：

```json
{ "id": "la_det_q1", "rule": "det3x3",
  "expr": "(1)*((1)*(0)-(4)*(6))-...", "note": "3×3 行列式按第一行展开",
  "value": 1, "expect": 1 }
```

目前覆盖两个题型族：**行列式**（给出矩阵就能精确算）和**极限**（等价无穷小的常见闭式），
共 87 题。覆盖率只有 1.1%，这是诚实的数字——我们 100% 是选择题、以概念判断为主，
能独立复算的天然就少。参考项目 96% 有 verify，是因为它的题**都是程序生成的数值题**。

**规则宁窄勿宽。** 第一版跑出 39 条「答案不一致」，逐条核完全是误报：
题干里有矩阵字面量，但问的是代数余子式、迹、秩、AB 的某个元素。规则收窄后只剩 2 条，
而那 2 条是**题目真的错了**。一个会叫假警报的检查，用不了三天就会被无视。

这两条真错题记在 `verify.json` 的 `mismatches` 里，默认只报警、不阻塞发布
（`npm run check:verify` 才硬失败）。**机器负责发现，改不改由人定。**

### 知识域：按模块看，而不是按章节看

44 个章节归入 24 个知识域（如「一元函数微分学」包含「导数与微分」和「中值定理与导数应用」）。
校验器要求**每个考点的章节都必须有归属**，缺一个就报错——否则按模块统计时会少一块，
而「少了哪一块」不会有人发现。

⚠️ **这不是官方课标编号对齐。** 参考项目能说「考点对应课标 cms-2022:1.NA.01」，
因为它手里有 791 条课标原文。我们没有大学层面的官方标准文件，所以只做内部整理，
归属判断可以讨论。要真做外部对齐，把官方文件放进仓库，填 `standards.json` 的
`external.atoms` —— 结构已经留好。在那之前，宁可叫它「知识域」，
也不要编一个看起来像课标号的字符串。

## 功能

**今日十题**：按「遗忘曲线到期」+「薄弱知识点权重」+「冷门度」三者加权抽题。支持按学科筛选（比如只刷高数和线代）。中途退出再进来会接着上次做，队列和进度一起持久化。

**答题与详解**：即时判分、逐步解析、考点剖析、变式题。公式全部走 KaTeX 排版，长公式在窄屏可横向滑动。

**错题本**：默认折叠以便一屏看多题；可按知识点/搜索筛选；支持多选精练；能拍照上传纸质错题。

**解答题**：与选择题分开，不进判分链路——先给题干，点「展开解法」看分步推导，再按「不熟练 / 完全掌握」自评。内置精选 20 道 + 四套模拟卷的解答题（A/B/C/D 各 5 道）+ 题库 1255 道，任一步都可以点「问这一步」让 AI 换种讲法。

**拍照解题**：WebView `getUserMedia` 取景 → 点按对焦 / 双指缩放 → 框选题目区域 → AI 识别并生成详解。相机走的是静态照片通道（`ImageCapture`），不是视频帧截图，清晰度接近系统相机。

**掌握度与周报**：按知识点统计正确率、生成学习画像。

**全自动保存**：答一题存一次，杀进程、换设备都不会丢进度。

**概念动画与知识关系图**：6 个可拖动的演示把公式变图形；关系图支持空态入口 → 局部 → 多层 → 全图，点节点直接开练。

**班级模式（可选，默认关闭）**：学生用班级码 + 同意隐私说明后加入，事件增量同步、离线补传、退出可一键删云端；教师端（`teacher.html`）凭邀请码登录，只看班级聚合学情（样本少于 5 人自动隐藏）、布置小练、导出报告；查看个人报告必须由学生授权并留审计记录。本地演示与接口清单见 [server/README.md](server/README.md)，隐私说明见 [privacy.html](privacy.html)。

## 界面与四套皮肤

同一份 DOM 与数据，只切 `<html data-skin="…">`；四套皮肤都支持浅色 / 深色。

| 皮肤 | 取值 | 默认 | 参照与特征 |
|---|---|---|---|
| 纸墨 2.0 | `ink` | | 暖纸底 + 砖红；左侧导航、纸墨气质，最早的一套 |
| 现代极简 | `modern` | | 白底 + 青蓝；干净的功能主义 |
| **雾白** | `press` | **新用户默认** | 雾灰白 `#F5F3F1` + 单一绿 `#29CC57 / #0F7A33` + 衬线标题；参照 Brilliant / Duolingo / Quizlet / Photomath 的取色与字号阶梯 |
| 课堂蓝 | `blueprint` | | 离白 `#F7F8FA` + 蓝 `#1865F2` / 金 `#FFB100` + 六边形记号；参照 Khan Academy / Coursera / Desmos / Quizlet |

- 切换入口：新手教程第一步（四张迷你色卡，点一下实时预览并记住）→ 个人设置 →「外观 → 界面主题」→ 右上角主题按钮循环（纸墨 → 现代极简 → 雾白 → 课堂蓝）→ URL 参数 `?skin=press|blueprint`。
- 首次打开、教师端（`teacher.html`）、隐私页（`privacy.html`）与 PWA 启动底色都跟随默认雾白；已经把皮肤存进本地的老用户保持自己的选择，不会被默认值覆盖。
- 两套新皮肤采用「横栏导航 + 账页卡片 + 目录行 + 发丝线 + 柔影 + 单处可按压按钮」的版式骨架，覆盖首页、练习、错题、学习报告、掌握度、解答题、概念动画、关系图、导入题目、个人设置、班级弹窗、教师端与隐私页；选中态统一为「浅底细彩边」，不再出现实心色块堆叠。
- 触屏与键盘：手机上所有可点区域统一 ≥ 44×44；新手教程支持 `Esc` 退出、方向键在四张皮肤色卡间移动、`Enter` 选中，提示带对话框语义与焦点环。教师端任一接口返回 401/403 会自动回登录页、记住当前班级，重新登录后自动恢复看板并提示。

<p align="center">
  <img src="docs/screenshots/redesign/05-ink-home-light.png" width="47%" alt="纸墨 2.0">
  <img src="docs/screenshots/redesign/06-modern-home-light.png" width="47%" alt="现代极简">
  <br>
  <sub>纸墨 2.0（左）与现代极简（右）继续保留，可在个人设置里切换</sub>
</p>

> 完整的逐页截图、自查清单与验收步骤见 **[docs/验收说明.md](docs/验收说明.md)**。

## 快速开始

### 方式零：在线直接试

**<https://lovecxyforever.github.io/college-science-practice/>**

不用装任何东西，浏览器打开就能做题。学习记录存在你自己的浏览器里，不上传。

### 方式一：本地跑（最简单）

```bash
git clone <this-repo>
cd 作品
# 用任意静态服务器打开（不要直接双击 index.html，file:// 下记录容易丢）
python -m http.server 8080
```

浏览器访问 `http://localhost:8080`。

Windows 用户也可以直接双击 `启动.bat`（会自动检测 Python 并起服务）。

想演示**班级模式 / 教师端**，用自带的服务端（同一端口提供页面与 `/api/school/*`，SQLite 存本地）：

```bash
node server/dev_server.js --fresh      # 需要 Node >= 22.5
# 学生端：http://127.0.0.1:8788/index.html  （演示班级码 GS2026）
# 教师端：http://127.0.0.1:8788/teacher.html（演示邀请码 TEACH2026）
# 隐私说明：http://127.0.0.1:8788/privacy.html
```

演示码只用于本地；对外部署前务必改掉，部署与接口清单见 [server/README.md](server/README.md)。

### 方式二：单文件离线版

```bash
node scripts/build-singlefile.js        # 不依赖本机路径，产出 dist/作品-手机版.html
node packaging/_build_mobile.js         # 本机打包用：产出 ../作品-手机版.html（硬编码工作区路径）
```

所有脚本、样式、KaTeX 的 20 个字体、图标全部内联进一个 HTML（约 8MB），拷到任何设备双击就能用。

### 方式三：安卓 APK

APK 构建需要本地 Android SDK（`aapt2` / `d8` / `apksigner`），不在仓库里。步骤与产物路径见 [docs/BUILD.md](docs/BUILD.md)。

### 方式四：Windows 桌面版（exe）

用 PyInstaller 把 `webroot/` 与本地启动壳打成单个 `作品.exe`，记录存在同目录的本地文件里。步骤见 [docs/BUILD.md](docs/BUILD.md) 第 7 节。

## 配置 AI

拍照解题和详解生成需要一个 OpenAI 兼容的模型服务（默认 DeepSeek）。

两种填法：

1. **运行时填**：「我的 → AI 生成详解」里填 Base URL / 模型名 / API Key。Key 只存在本机 localStorage，只发给你填的服务地址。
2. **构建时内嵌**：

   ```bash
   # 方式一：写进 ai_default.local.json（已 gitignore）
   node scripts/gen-ai-default.js
   # 方式二：临时用环境变量
   AI_KEY=sk-xxx node scripts/gen-ai-default.js
   ```

   生成 `ai_default.js` 后打进安装包，安装即用。

> ⚠️ `ai_default.js` 已在 `.gitignore` 里。**不要把内嵌了 Key 的 APK 分发给别人**。

## 架构

```
作品/
├── index.html            单页骨架（约 15000 行，含 HTML 结构、业务脚本与四套皮肤切换）
├── app.css               全部样式（约 5300 行：基础版式 + 纸墨 / 现代 / 雾白 / 课堂蓝分段）
├── papers_core.js        卷子与题目定义
├── papers_extra.js       补充卷子 + 学科定义
├── bank.json             题库索引（3.12MB，构建产物，优先加载）
├── bank.js / bank_extra*.js  题库原始定义（fallback 与单文件版使用）
├── knowledge.js          知识点库；prereq.js 先修图；kt_model.js 三态 / 掌握 / 遗忘模型
├── solutions*.js         详解与解答题（按题型分片，延后加载）
├── concepts.js / viz.js  概念动画（6 个可拖动演示）
├── practice.js           练习交互
├── school.js             学生端班级模式：同意 / 入班 / 离线补传 / 退出
├── teacher.html / teacher.js  教师端：登录、班级聚合看板、布置、导出、授权报告
├── privacy.html          班级模式隐私说明
├── server/               本地演示服务端（dev_server.js）与 Cloudflare 适配（cloudflare/）
├── tests/                56 个自动化测试（jsdom + Playwright + 契约自检），npm test 全跑
├── packaging/            APK 素材与单文件打包脚本（README.md 里有说明）
├── docs/                 架构 / 构建 / 发布 / 验收说明与界面截图
├── update.js             联网检测更新（清单 / 内容热更 / 主程序提示）
├── release.json          发布源：版本号、更新日志、内容包文件名
├── version.json          构建产物：给客户端读的清单（含 SW 缓存号）
├── sw.js                 Service Worker（PWA 离线，缓存号 sd-math-pwa-v111；/api 接口不缓存）
├── vendor/               KaTeX
├── icons/
└── scripts/              构建与校验脚本（validate / check-artifacts / stats / publish-update …）
```

数据流和关键设计决策见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)；验收清单见 [docs/验收说明.md](docs/验收说明.md)。

## 联网更新

手机打开就自己检查、有新版本提示、点一下装好。两条分发路径，同一份客户端代码：

| | 发布到云（推荐日常用） | 发布到手机（局域网，改一版马上看） |
|---|---|---|
| 电脑要开着吗 | 不要 | 要 |
| 手机要在同一 WiFi 吗 | 不要 | 要 |
| 更新源 | 固定域名，配一次永久用 | 192.168.x.x:8800，可能变 |
| 怎么发 | `上传新版到云.bat` / `上传内容到云.bat` | `发布到手机.bat` / `只推题库内容.bat` |

两条路都只是往 `update.js` 的「更新源」里填一个地址，客户端其余部分完全一样。

```
上传新版到云.bat ──▶ 对象存储（公有读）──▶ 手机自动检查、下载、装
```

四种载体的能力不一样，`update.js` 分开处理：

| 载体 | 代码能不能自己换 | 内容能不能热更 | 做法 |
|---|---|---|---|
| 安卓 APK | **不能**，`assets/` 安装后只读 | **能** | 数据合并进 IndexedDB，加题不用重装 |
| 桌面版（exe） | 不能（重新打包分发） | 能 | 同 APK |
| 在线版 / PWA | 能，Service Worker 负责 | 不需要 | 只做版本提示 |
| 单文件 HTML | 不能（重新拷一份新文件） | 不能 | 不参与联网更新，作为离线兜底 |

### 怎么发一版

| 场景 | 云 | 局域网 |
|---|---|---|
| 加题、补讲解、改答案 | `上传内容到云.bat` | `只推题库内容.bat` |
| 改界面、修 bug | `上传新版到云.bat` | `发布到手机.bat` |

手机端看到的都一样：「内容」更新点一下合并、**不重装**；「主程序」更新下载后自动拉起安装器。

详细步骤见 **[docs/发布到云.md](docs/发布到云.md)** 和 **[docs/发布到手机.md](docs/发布到手机.md)**。

### 几个设计取舍

**内容热更不碰代码，只合并数据。** 套卷解答并进 `solPapersList()`（id 重复以本地为准），
题库按卷 `id` 命中、按题干去重后追加。`mergeBank()` 幂等，重复调用不会长出重复题。
最坏情况退化成「新题没进来」，页面照常可用——不会因为一个坏包白屏。

**不做 APK 静默自更新。** 那需要「安装未知应用」权限、用户手动放行，
体验上是「点了没反应」的重灾区；而且内嵌 Key 的 APK 一旦公开分发就等于泄露 Key。
现在是「下载 → 拉起系统安装器 → 用户点一下更新」，记录不丢。

**不用 DownloadManager。** 它在部分 ROM 上会静默丢任务（请求发了、文件没写）。
改成自己 `HttpURLConnection` 下载 → `MediaStore` 写公共「下载」目录 →
`ACTION_VIEW` 拉起安装器，全程可控。

**清单里的地址是相对的。** `apk.url` / `pack.url` 只写文件名，客户端按清单所在
目录补全成绝对地址。漏补任意一个，原生下载器拿到的就是裸文件名，会静默不干活。

### 内容包格式

```json
{
  "version": "2026.11.12-1000",
  "solutions": [ { "id": "sp_e01", "paper": "E", "stem": "…", "parts": [ … ] } ],
  "bank": { "高等数学": [ { "id": "高数第五章", "name": "…", "questions": [ … ] } ] }
}
```

两个字段都可以省略，但不能都空。客户端下载后校验字符数与 FNV-1a 校验和，
任意一项不符就整包丢弃，本地保持原样。



## 工程笔记：几个真实踩过的坑

**为什么是原生 JS 而不是框架？**

这个项目最终要能塞进一个 6MB 的单文件 HTML 里，还要在 WebView 83（Android 11 时代）上跑起来。引入 React/Vue 意味着多 100KB+ 的运行时和一层构建抽象，而这里的 UI 主要是「状态变了重渲染一段 DOM」——手写 `render*` 函数反而更可控、更容易定位性能问题。

这是个**有意的取舍，不是技术债**。代价是状态管理靠全局变量（144 个），换来的是零依赖、零构建、单文件可分发。

## 工程笔记：几个真实踩过的坑

这部分是这个项目里唯一无法从文档抄到的东西。

### 1. 3MB 题库解析把主线程卡死 → ANR

题库最初是 `bank.js` 里一个 3.08MB 的 JS 对象字面量，用 `<script>` 动态插入加载。在 Android 11 / WebView 83 上，解析这个字面量要好几秒，期间主线程完全冻结，用户点一下就是「应用无响应」。

```
ANR in com.zuopin.app
Waited 5016ms for MotionEvent (540,1580)
```

修法是把题库预生成为 JSON，运行时用 `JSON.parse` 解析——原生实现，实测 **19–55ms**，比解析 JS 字面量快两个数量级。

**但这里有个坑**：APK 里页面是 `file://` 协议，Chromium 的 `fetch()` 走网络栈，**不支持 file:// scheme**。第一次改成 `fetch("bank.json")` 时看起来正常，实际上静默失败了，回落到老路径，等于没修。必须用 `XMLHttpRequest`（`file://` 下 `status === 0`，要按「有 responseText」判断成功）。

### 2. 拍照比系统相机糊很多

诊断下来是三层浪费叠加：

| 环节 | 问题 |
|---|---|
| `getUserMedia` | 写死 `ideal 1920x1440`。ideal 只是「尽量」，设备可能退到 720p |
| 拍照 | `MAX=1600`，把 938×1856 压成 808×1600 |
| 框选确认 | **又一道** `MAX=1600`，同一次拍照被降采样两次 |

修法：约束拉到 `ideal 4096` + 拿到流后按 `getCapabilities()` 的上限 `applyConstraints` 强制提一次；去掉两道 1600 限制；拍照改走 `ImageCapture.takePhoto()` 拿静态照片而不是视频帧。

顺带发现一个隐藏 bug：**数字变焦后画布也跟着缩小**，2.2× 时输出只剩 426×844，4× 时两百多像素，识别基本必挂。改成按「未变焦尺寸」建画布。

### 3. 全宽 `backdrop-filter` 让滑动掉帧

顶部栏、答题吸顶栏、底部标签栏都是全宽 `fixed` 元素，带 `blur(18px)`。滚动时每帧都要重算全屏模糊，中低端机上直接掉帧。手机端改成不透明实色，桌面保留毛玻璃。

### 4. 启动页比首屏多停 2 秒

启动页原本等 `onPageFinished` 才淡出，但它被主线程的启动渲染拖后了。改成**页面画好首屏后主动通知原生撤掉**（`AndroidUI.ready()`），`onPageFinished` 只作兜底。

## 测试

自动化门禁以 `npm test` 为主入口（Node 22+）：

| 命令 | 检查什么 | 通过标准 |
|---|---|---|
| `npm test` | 56 个测试文件：核心链路、教练壳、班级同步与教师端、四套皮肤与对比度、单文件一致性、CI 契约变异自检、Playwright 点击流程（36 项） | 全部退出码 0 |
| `node scripts/validate.js --strict` | 题库 / 考点 / 资源引用 / 版本号等静态校验 | `VALIDATION PASSED`（0 警告） |
| `node scripts/check-artifacts.js --strict` | 单文件版、桌面版 webroot、APK 与仓库是否同版本且不旧于题库 | 四端同版本 |
| `node ../test_exe.js` | 打包后的 `作品.exe`：启动、写本地记录、重启后恢复（Windows 本机） | 13 / 13 |
| `npm run test:ui` | Playwright + Edge：单文件版 36 项真实点击 | 36 / 36 |
| `npm run test:ui:device` | 模拟器 APK WebView 37 项（含 adb 物理点击） | 需模拟器在跑 |

CI（`.github/workflows/ci.yml`）在 ubuntu-latest / Node 22 上跑 `npm install` → `validate --strict` → `npm test`；依赖桌面 Edge 或本机打包产物的用例在 CI 里自动跳过并打印原因，`test-ci-workflow.js` 用变异自检锁住「不许放宽 CI 配置」。

### 真机冷启动压测（Android）

```bash
# 10 轮冷启动压测：每轮 force-stop → 冷启 → 完整走一遍主流程
python soak/soak.py 10
```

每轮验证：冷启动到首屏耗时、题库解析耗时、五个视图切换是否成功、有无 ANR、有无 JS 错误。判定方式是页面自己上报标记（`BOOT_READY` / `VIEW:xxx` / `BANK_JSON_OK`），不靠像素猜。

最近一次全量结果（Android 15 / WebView 124 / 模拟器）：

```
轮数 10 | 通过 10 | 有问题 0
启动到首屏     中位 1040ms（受模拟器负载影响，实测区间 1.0–3.7s）
题库 JSON.parse  中位 9ms
ANR 0 次 / JS 错误 0 个
```

启动耗时的波动主要来自模拟器本身（无 GPU 加速时能到 5 秒以上），不是应用逻辑的开销——同条件下用 `am start -W` 量 Activity 启动只有 519–623ms。

## 交付与验收

- 交付形态与验收清单：[docs/验收说明.md](docs/验收说明.md)（四端产物路径与体积、逐模块可演示步骤、门禁结果、截图索引、已知边界）。
- 实机演练记录：[docs/实机演练记录-20261225.md](docs/实机演练记录-20261225.md)（按 A–E 清单 40 项真实浏览器演练，40/40 通过；记录并修复了 SW 缓存接口、教师端刷新人数两处问题）。
- 现场演示脚本与实况：[docs/验收演示脚本.md](docs/验收演示脚本.md)（7 分钟演示流程）、[docs/演示实况记录-20261226.md](docs/演示实况记录-20261226.md)（预演 28/28 通过，22 张实况截图 + 2 份导出样例在 `docs/screenshots/drill-20261226/`）。
- 答辩演示稿：[docs/思阶-期末答辩演示稿.html](docs/思阶-期末答辩演示稿.html)（单文件离线 10 页，11 张截图内嵌；`←`/`→` 翻页、`F` 或双击全屏）。
- 学院试点说明：[docs/学院试点使用说明.md](docs/学院试点使用说明.md)（学生 5 步上手、老师 5 步使用、试点负责人准备清单、与 privacy.html 逐条对照、知情同意要点与 FAQ）。
- 界面截图索引：[docs/screenshots/redesign/](docs/screenshots/redesign/)（四套皮肤首页、选皮肤引导、掌握度、概念动画、关系图、班级弹窗、教师端、隐私页）。
- 班级模式服务端：本地演示 `server/dev_server.js`，接口契约与 Cloudflare D1 部署步骤见 [server/README.md](server/README.md)。

## 局限

诚实列一下，别指望它做这些：

- **题库规模有限**（准确数字见「当前规模」，由脚本现算）。这是个人项目的上限，不是产品级规模。想加题需要自己写 `papers_*.js`。
- **AI 能力依赖外部模型服务**。没有 Key 就只能做题、看自带详解，用不了拍照识别。
- **默认无账号、无云同步**。换设备要靠「导出记录 → 导入」；班级模式是可选扩展，需要自建服务端并自愿加入，目前只在本地 `dev_server` 上验证过，Cloudflare 实账号部署尚未做。
- **数字变焦必然损失清晰度**。放大是裁切再插值，物理上就是这样，建议走近拍。
- **iPhone 刘海适配只在 CSS 层按标准写了**，没有真机验证过。
- **iOS 上的相机/文件选择行为未测试**。

## License

MIT。题库内容来自公开教辅，仅供个人学习使用。

## UI 回归（手机端点击与跳转）

用 [Playwright](https://github.com/microsoft/playwright) 的 `playwright-core`（不下载浏览器，
用系统 Edge）做真实点击回归，覆盖空态、局部图、深度切换、全图、返回路径、
八个视图切换、开练入练习页，并全程收集 JS 错误。

```bash
npm run test:ui           # 单文件版，桌面 Edge 手机视口，36 项
npm run test:ui:device    # 模拟器 APK WebView，37 项（含 adb 物理点击）
```

`npm test` 已包含 `test:ui`；真机模式需要模拟器在跑，所以单独放。

真机模式的前置：

```bash
# 1) 装 APK 并启动（MainActivity 在 debuggable 包下会开 WebView 调试）
adb install -r 作品.apk
adb shell am start -n com.zuopin.app/.MainActivity
# 2) 找到 webview_devtools_remote_<pid> 并转发
adb shell "cat /proc/net/unix | grep devtools"
adb forward tcp:9222 localabstract:webview_devtools_remote_<pid>
```

Android WebView 的 CDP **不实现 Browser domain 的 context 管理**，
`playwright.connectOverCDP` 会挂在 `Browser.setDownloadBehavior` 上。
所以真机模式走 `tests/lib/cdp-page.js` 这个轻量适配器：直连 page websocket，
用 DOM 事件验证「点击处理器 → 视图跳转」逻辑链；物理触摸层另用 `adb input tap` 验证。

## 云端分发（当前在用）

日常分发走一个固定公网 OTA 源，手机不用连 WiFi、电脑也不用开着：

```
https://zuopin-ota.app.workbuddy.host/?sharecode=ERXA3XSQYM
```

在手机「我的 → 其他 → 更新源」填**完整这一行**（`sharecode` 不能省，平台不带它会 403）。

- 源目录：`../_ota_cloud/`（`version.json` + APK + `server.py` + `index.html`）
- `server.py` 必须给所有响应加 `Access-Control-Allow-Origin: *`：手机页面是 `file://`，跨域不放行会「连不上内容源」
- APK 的 MIME 必须是 `application/vnd.android.package-archive`
- 发布/更新：`workbuddy_sites_deploy` 部署 `_ota_cloud/`，`python + startCmd=python server.py`

**安全约定**：云端 APK 是 `PUBLIC_BUILD=1` 构建的**空 Key 版**（`_android_build/gen_ai_default.py`），
不预置 DeepSeek API Key——公有读的桶/链接等于把 Key 公开。
本地 `手机端/作品.apk` 仍是带 Key 的私人版，功能开箱即用，但不要外传。
手机端需要 AI 功能时在「我的 → AI 设置」自行填 Key。

客户端 `update.js` 的 `sourceUrl()` 会把更新源里的 query 保留到每个请求末尾，
所以带 `sharecode` / token 的源都能用；不带 query 的老源行为不变。

## 排障：手机报「连不上内容源，检查网络」

这句来自 `update.js` 的 XHR `status=0` 且响应为空，意思是请求根本没到云端，
**不是云端挂了**。按这个顺序查：

1. 手机「我的 → 其他 → 更新源」里填的是不是**完整云端地址**（含 `?sharecode=`）。
   老地址 `172.29.42.9:8800` 是电脑以太网口，手机通常不在这个网段。
2. APK 里预置的默认源对不对：`unzip -p 作品.apk assets/index.html | grep __UPDATE_SOURCE__`。
   曾经 `_ota_source.txt` 被 `serve-update.js --prepare` 覆写成局域网地址并烧进 APK，
   导致装上一开机就去连电脑 → 必然失败。现在云端源默认受保护，
   只有显式 `--force-lan` 才会覆盖。
3. 电脑自测（注意不带 sharecode 平台会 403，这是正常的）：
   `curl -I "https://zuopin-ota.app.workbuddy.host/version.json?t=1&sharecode=ERXA3XSQYM"`

客户端要 2026.11.12-1530 及以上才支持带 query 的更新源；更早的版本会把
`sharecode` 拼坏。旧版无法自救，需要手动装一次新 APK。
