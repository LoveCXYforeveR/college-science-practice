#!/usr/bin/env bash
# 作品 · 安卓壳打包（WebView + 本地 assets）
set -e

ROOT="C:/Users/L/WorkBuddy/2026-11-04-15-01-13/_android_build"
JAVA_HOME="$ROOT/jdk"
BT="$ROOT/sdk/build-tools/34.0.0"
AJAR="$ROOT/sdk/platforms/android-34/android.jar"
APP="$ROOT/app"
BUILD="$ROOT/build"
OUT="$ROOT/作品.apk"

export JAVA_HOME
export PATH="$JAVA_HOME/bin:$PATH"

rm -rf "$BUILD"
mkdir -p "$BUILD/classes" "$BUILD/dex"

if [ "${SKIP_ASSETS:-0}" = "1" ]; then
  echo "== 0/7 跳过 assets 生成（SKIP_ASSETS=1，用于调试注入）=="
else
  echo "== 0/7 生成 assets（分包 + 内嵌电脑端 AI 配置）=="
  node "$ROOT/../_gen_bank_json.js"
  python "$ROOT/gen_ai_default.py"
  node "C:/Users/L/WorkBuddy/2026-11-04-15-01-13/_build_apk_assets.js"
fi

echo "== 1/7 编译资源 =="
"$BT/aapt2.exe" compile --dir "$APP/res" -o "$BUILD/res.zip"

echo "== 2/7 链接（含 assets）=="
"$BT/aapt2.exe" link -o "$BUILD/base.apk" \
  -I "$AJAR" \
  --manifest "$APP/AndroidManifest.xml" \
  -A "$APP/assets" \
  --min-sdk-version 24 --target-sdk-version 34 \
  --auto-add-overlay \
  "$BUILD/res.zip"
echo "   base.apk: $(stat -c%s "$BUILD/base.apk" | awk '{printf "%.2f MB", $1/1048576}')"

echo "== 3/7 编译 Java =="
"$JAVA_HOME/bin/javac.exe" -encoding UTF-8 -source 8 -target 8 -nowarn \
  -classpath "$AJAR" -d "$BUILD/classes" \
  "$APP/java/com/zuopin/app/MainActivity.java" 2>&1 | grep -v "^警告\|^warning\|bootstrap class path" || true

echo "== 4/7 转 dex =="
# 必须把所有 class 都交给 d8（包括 MainActivity$1 这类匿名内部类），
# 只传主类会导致运行时 NoClassDefFoundError。用 jar 打包可避开 $ 的 shell 转义。
( cd "$BUILD/classes" && "$JAVA_HOME/bin/jar.exe" cf "$BUILD/classes.jar" . )
"$BT/d8.bat" --lib "$AJAR" --min-api 24 --output "$BUILD/dex" "$BUILD/classes.jar"
ls -la "$BUILD/dex"

echo "== 5/7 打进 APK =="
python - "$BUILD" <<'PY'
import sys, os, zipfile, shutil
b = sys.argv[1]
src = os.path.join(b, "base.apk")
dst = os.path.join(b, "unsigned.apk")
shutil.copy(src, dst)
with zipfile.ZipFile(dst, "a", zipfile.ZIP_DEFLATED) as z:
    z.write(os.path.join(b, "dex", "classes.dex"), "classes.dex")
print("   已写入 classes.dex，共 %.2f MB" % (os.path.getsize(dst)/1048576))
PY

echo "== 6/7 对齐 =="
"$BT/zipalign.exe" -f 4 "$BUILD/unsigned.apk" "$BUILD/aligned.apk"

echo "== 7/7 签名 =="
# 签名密钥必须固定放在 build 目录之外（上面 rm -rf "$BUILD" 会连它一起删掉，
# 之前就因为每次重新生成，导致每个 APK 签名都不同、无法覆盖安装）。
KS="$ROOT/keystore.jks"
if [ ! -f "$KS" ]; then
  echo "  ⚠ 首次生成签名密钥，之后会一直复用；一旦丢失就无法覆盖安装"
  "$JAVA_HOME/bin/keytool.exe" -genkeypair -keystore "$KS" \
    -alias androiddebugkey -storepass android -keypass android \
    -dname "CN=Android Debug,O=Android,C=CN" -keyalg RSA -keysize 2048 \
    -validity 10000 -noprompt
fi
"$BT/apksigner.bat" sign \
  --ks "$KS" --ks-pass pass:android --key-pass pass:android \
  --out "$OUT" "$BUILD/aligned.apk"

echo
echo "== 验证 =="
"$BT/apksigner.bat" verify --verbose "$OUT" | head -6
echo "--- badging ---"
"$BT/aapt2.exe" dump badging "$OUT" | head -6
echo
echo "产物: $OUT  $(stat -c%s "$OUT" | awk '{printf "%.2f MB", $1/1048576}')"
