# packaging · APK 打包素材（仓库内的唯一源）

这个目录装的是「重建出一个可发布 APK」所需的最小集合。它以前散在工作区根的
`_build_apk_assets.js`、`_gen_bank_json.js` 和 `_android_build/` 里，**两处都不在 git 仓库内**
（仓库是 `作品/.git`），换一台电脑就等于发不出包。

## 目录

| 路径 | 作用 |
|---|---|
| `android/app/AndroidManifest.xml` | 安卓清单（包名 `com.zuopin.app`，minSdk 24 / target 34） |
| `android/app/java/com/zuopin/app/MainActivity.java` | WebView 壳 + 原生桥（保存文件、下载 APK、Toast） |
| `android/app/res/mipmap-xxxhdpi/ic_launcher.png` | 启动图标 |
| `android/build.sh` | 打包主流程：assets → aapt2 → javac → d8 → zipalign → apksigner |
| `android/gen_ai_default.py` | 从电脑端 `ai_config.json` + `ai_key.bin` 生成 `ai_default.js` |
| `android/keystore.jks` | **签名密钥**，密码 `android`（见下方警告） |
| `_build_apk_assets.js` | 生成 `_android_build/app/assets/`（分包、注入更新源、剔 Key、硬校验） |
| `_gen_bank_json.js` | 由 `bank.js` 等合并出 `bank.json` |
| `restore.js` | 把上面这些还原到 `_android_build/` 与工作区根 |

## 用法

```bash
node packaging/restore.js           # 还原（keystore 只在目标缺失时补，绝不覆盖）
node packaging/restore.js --check   # 只报告工作副本与仓库副本是否漂移
bash _android_build/build.sh        # 真正构建（用 C:/Program Files/Git/bin/bash.exe）
```

改了打包脚本，**改这个目录里的**，再跑一次 `restore.js` 同步过去。
`restore.js --check` 可以查「工作区里那份是不是已经和仓库不一致」。

## 不在这个目录里（体积大 / 每台机器不同 / 属凭据）

- `_android_build/sdk`、`_android_build/jdk`、`_android_build/build`、`_android_build/app/assets`
  —— 分别是 Android SDK 34、JDK、编译中间产物、构建出来的 assets，都不该进版本控制。
  换机器时需要自备 JDK + `build-tools 34.0.0` + `platforms/android-34`（`build.sh` 顶部有路径）。
- `_android_build/ai_default.js` —— 由 `gen_ai_default.py` 现生成，里面有本机 API Key，
  `.gitignore` 故意忽略它。
- `作品/cloud.json` —— COS 密钥，同样只在本地。

## ⚠️ keystore 警告

- 安卓只允许**同签名**覆盖安装。这个 key 一旦丢失或不一致，所有已安装的用户
  只能卸载重装，而**练习记录、生词、错题标记全在应用数据里，卸载即清空**。
- 所以它被收进了仓库（本仓库没有远端，只在本机）。**别把它换掉**。
  真换了，`restore.js` 也不会覆盖 `_android_build/keystore.jks`，并且会报漂移。
- 建议额外离线备份一次（U 盘 / 密码管理器），这是那种「丢了就再也补不回来」的文件。

## AI Key 安全（2026-11-29）

11/14 与 11/16 两版 APK 都把本机 DeepSeek Key 打进了 `assets/ai_default.js`，而 APK 放在
公有读的对象存储上 —— 解 zip 就能看到明文，等于公开泄露。现在：

1. `_build_apk_assets.js` 只把**服务地址与模型名**写进包，`key` 字段一律剔除；
2. 构建末尾新增硬校验：assets 里出现 `sk-` 明文就**直接构建失败**；
3. 用户首次使用时在「个人设置 → AI 生成详解」里填一次，存在本机 localStorage。

改这一段时别图省事把 Key 塞回去：既过不了构建，也不该过。
