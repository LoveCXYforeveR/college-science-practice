package com.zuopin.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ContentValues;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.DownloadListener;
import android.webkit.JavascriptInterface;
import android.webkit.JsResult;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

public class MainActivity extends Activity {

    private WebView web;
    private TextView splash;
    private boolean splashGone = false;
    private ValueCallback<Uri[]> filePathCallback;
    private android.webkit.PermissionRequest pendingCamReq;
    private static final int REQ_FILE = 1001;   // 选择文件（导入记录 / 选图片）
    private static final int REQ_PERM = 1002;   // 旧系统写「下载」目录的存储权限
    private static final int REQ_CAM = 1003;    // 摄像头权限
    private static final int REQ_BOOT = 1004;   // 启动时一次性申请相机/存储

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#F2F2F7"));

        /* 仅 debuggable 包开启 WebView 远程调试：让 Playwright 能通过 CDP
           连进真机里的页面，跑 UI 点击/跳转回归。正式包不会走到这里。 */
        if ((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true);
        }

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#F2F2F7"));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);              // localStorage，记录靠它
        s.setDatabaseEnabled(true);                // IndexedDB 降级后仍走本地存储
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setAllowFileAccessFromFileURLs(true);    // 本地页面读本地资源
        s.setAllowUniversalAccessFromFileURLs(true);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setTextZoom(100);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setLoadWithOverviewMode(false);
        s.setUseWideViewPort(false);

        /* 去「网页感」：网页那套滚动条、长按震动、双指缩放都在这里关掉，
           配合页面里的 viewport（user-scalable=no）与 CSS（去点击蓝框、下拉回弹），
           操作手感才像原生 App。 */
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setHapticFeedbackEnabled(false);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                // 只允许本地文件在壳内打开，其它一律不放行（也没有网络权限）
                return url == null || !url.startsWith("file://");
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                /* 兜底：正常情况页面会通过 AndroidUI.ready() 更早地撤掉启动页，
                   onPageFinished 在重页面里会被主线程拖后，这里只当保险。 */
                hideSplash();
            }
        });

        // 页面里用了 confirm/alert，必须自己实现，否则确认框不出现、操作会被当成取消
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(android.webkit.ConsoleMessage m) {
                if (m != null) {
                    if (m.messageLevel() == android.webkit.ConsoleMessage.MessageLevel.ERROR) {
                        android.util.Log.e("ZPJS", m.message() + " @" + m.lineNumber() + " " + m.sourceId());
                    } else {
                        android.util.Log.i("ZPJS", m.message());
                    }
                }
                return true;
            }

            @Override
            public void onPermissionRequest(final android.webkit.PermissionRequest request) {
                // 拍照解题要开摄像头：WebView 默认一律拒绝，必须在这里显式 grant。
                // 且 App 自身要先拿到 CAMERA 运行时权限，否则 grant 了也用不了。
                runOnUiThread(new Runnable() {
                    public void run() {
                        String[] res = request.getResources();
                        boolean needCam = false;
                        for (String r : res) {
                            if (android.webkit.PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(r)) needCam = true;
                        }
                        if (!needCam) {
                            request.deny();
                            return;
                        }
                        if (hasCameraPermission()) {
                            request.grant(new String[]{ android.webkit.PermissionRequest.RESOURCE_VIDEO_CAPTURE });
                        } else {
                            pendingCamReq = request;
                            requestPermissions(new String[]{ android.Manifest.permission.CAMERA }, REQ_CAM);
                        }
                    }
                });
            }

            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                // 不实现这个，页面里的 <input type=file> 点了没有任何反应
                // （导入记录、导入详解包、选图片全都用得到）
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                try {
                    startActivityForResult(params.createIntent(), REQ_FILE);
                    return true;
                } catch (Exception e) {
                    filePathCallback = null;
                    Toast.makeText(MainActivity.this, "打不开文件选择器", Toast.LENGTH_SHORT).show();
                    return false;
                }
            }

            @Override
            public boolean onJsConfirm(WebView v, String url, String message, final JsResult result) {
                new AlertDialog.Builder(MainActivity.this)
                        .setMessage(message)
                        .setPositiveButton("确定", new DialogInterface.OnClickListener() {
                            public void onClick(DialogInterface d, int w) { result.confirm(); }
                        })
                        .setNegativeButton("取消", new DialogInterface.OnClickListener() {
                            public void onClick(DialogInterface d, int w) { result.cancel(); }
                        })
                        .setOnCancelListener(new DialogInterface.OnCancelListener() {
                            public void onCancel(DialogInterface d) { result.cancel(); }
                        })
                        .show();
                return true;
            }

            @Override
            public boolean onJsAlert(WebView v, String url, String message, final JsResult result) {
                new AlertDialog.Builder(MainActivity.this)
                        .setMessage(message)
                        .setPositiveButton("好", new DialogInterface.OnClickListener() {
                            public void onClick(DialogInterface d, int w) { result.confirm(); }
                        })
                        .setOnCancelListener(new DialogInterface.OnCancelListener() {
                            public void onCancel(DialogInterface d) { result.confirm(); }
                        })
                        .show();
                return true;
            }

            @Override
            public boolean onJsBeforeUnload(WebView v, String url, String message, JsResult result) {
                result.confirm();
                return true;
            }
        });

        // 导出（周报图 / 画像 / 错题本 / 记录备份）走这个桥，真正写进系统「下载」目录。
        // WebView 默认不处理 a[download]，等于点了没反应，所以才需要它。
        web.addJavascriptInterface(new SaveBridge(), "AndroidSave");
        /* 页面首屏真正画好时调 AndroidUI.ready()，由它来撤启动页。
           用 onPageFinished 会晚 1~2 秒（主线程在跑启动渲染），用户会干等。 */
        web.addJavascriptInterface(new UiBridge(), "AndroidUI");
        /* 万一页面出错没回调，最多等 6 秒也要把启动页撤掉 */
        root.postDelayed(new Runnable() {
            public void run() { hideSplash(); }
        }, 6000);

        root.addView(web, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        web.setDownloadListener(new DownloadListener() {
            @Override
            public void onDownloadStart(String url, String userAgent, String contentDisposition,
                                        String mimetype, long contentLength) {
                /* 更新包走系统下载器；其它文件仍然提醒用页面里的「导出」按钮 */
                if (url != null
                        && (url.toLowerCase().endsWith(".apk")
                            || "application/vnd.android.package-archive".equals(mimetype))) {
                    new UiBridge().download(url, "作品-新版本.apk");
                    return;
                }
                Toast.makeText(MainActivity.this,
                        "请用页面里的「导出」按钮保存文件", Toast.LENGTH_LONG).show();
            }
        });

        // 5.7MB 页面首次解析需要一两秒，先给个启动提示，避免白屏
        splash = new TextView(this);
        splash.setText("作品");
        splash.setTextColor(Color.parseColor("#0B0B10"));
        splash.setTextSize(TypedValue.COMPLEX_UNIT_SP, 22);
        splash.setGravity(Gravity.CENTER);
        splash.setBackgroundColor(Color.parseColor("#F2F2F7"));
        root.addView(splash, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        setContentView(root);
        web.loadUrl("file:///android_asset/index.html");

        /* 装上就把相机 / 存储权限问一遍：之前是等用户点了导出或拍照才失败，
           表现成「点了没反应」，很难判断是权限问题 */
        ensurePermissions();
    }

    /** 页面 window.AndroidUI.ready() → 撤掉启动页（首屏已经画好） */
    public class UiBridge {
        @JavascriptInterface
        public void ready() {
            runOnUiThread(new Runnable() {
                public void run() { hideSplash(); }
            });
        }

        /** 页面 window.AndroidUI.download(url, name) → 下载新版 APK 并拉起安装器
         *
         *  为什么不在页面里下：APK 有两兆多，走 JS 桥要把二进制转成 base64
         *  再跨语言传一次（体积 +33%，老设备容易 OOM）。所以整个下载在原生侧做完。
         *
         *  为什么不交给 DownloadManager：它在部分 ROM / 模拟器上会静默丢任务
         *  （请求发了、文件一个字节没写），而且失败原因完全不可见。
         *  自己下能明确说出是 HTTP 码、保存失败还是权限没开。 */
        @JavascriptInterface
        public void download(final String url, final String name) {
            if (url == null || !url.startsWith("http")) return;

            /* 文件名只用 ASCII：中文名会被拼进 URL，很多环节不会自动转义，
               结果就是「提示已开始下载」但一条请求都发不出去。 */
            String raw = (name == null || name.trim().length() == 0) ? "zuopin-new.apk" : name.trim();
            final String fileName = raw.replaceAll("[^A-Za-z0-9._-]", "_");

            Toast.makeText(MainActivity.this, "开始下载新版…", Toast.LENGTH_SHORT).show();

            new Thread(new Runnable() {
                public void run() {
                    try {
                        byte[] data = httpGetBytes(url);
                        if (data.length < 1024) throw new Exception("下载到的文件不完整");

                        Uri uri = writeToDownloads(fileName,
                                "application/vnd.android.package-archive", data);
                        if (uri == null) {
                            final String err = (lastSaveError == null) ? "保存失败" : lastSaveError;
                            toastOnUi("下载好了但保存失败：" + err);
                            return;
                        }
                        toastOnUi("下载完成（" + (data.length / 1048576) + " MB），正在打开安装器");
                        installFromUri(uri, fileName);
                    } catch (final Exception ex) {
                        toastOnUi("下载失败：" + ex.getMessage());
                    }
                }
            }).start();
        }
    }

    private void toastOnUi(final String msg) {
        runOnUiThread(new Runnable() {
            public void run() {
                Toast.makeText(MainActivity.this, msg, Toast.LENGTH_LONG).show();
            }
        });
    }

    /** 自己下载而不是交给 DownloadManager：后者在部分 ROM / 模拟器上会静默丢任务
     *  （请求发了、文件一个字节没写），排查成本极高。这里全程可控。 */
    private byte[] httpGetBytes(String url) throws Exception {
        java.net.HttpURLConnection c = null;
        try {
            c = (java.net.HttpURLConnection) new java.net.URL(url).openConnection();
            c.setConnectTimeout(15000);
            c.setReadTimeout(60000);
            c.setInstanceFollowRedirects(true);
            c.connect();
            int code = c.getResponseCode();
            if (code < 200 || code >= 300) throw new Exception("HTTP " + code);

            int len = c.getContentLength();
            java.io.ByteArrayOutputStream bos =
                    new java.io.ByteArrayOutputStream(len > 0 ? len : 8192);
            java.io.InputStream in = c.getInputStream();
            byte[] buf = new byte[16384];
            int n, total = 0;
            while ((n = in.read(buf)) > 0) {
                total += n;
                if (total > 60 * 1024 * 1024) throw new Exception("文件太大，超过 60MB");
                bos.write(buf, 0, n);
            }
            in.close();
            return bos.toByteArray();
        } finally {
            if (c != null) { try { c.disconnect(); } catch (Exception ignored) {} }
        }
    }

    /** 写进公共「下载」目录，返回 content:// URI（API 29+）；
     *  老系统只能拿到路径，由调用方降级成「让用户手动点开」。 */
    private Uri writeToDownloads(String name, String mime, byte[] data) {
        if (Build.VERSION.SDK_INT >= 29) {
            Uri uri = null;
            try {
                ContentValues cv = new ContentValues();
                cv.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                cv.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                cv.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                if (uri == null) { lastSaveError = "系统拒绝了写入下载目录"; return null; }
                OutputStream os = getContentResolver().openOutputStream(uri);
                if (os == null) {
                    try { getContentResolver().delete(uri, null, null); } catch (Exception ignored) {}
                    lastSaveError = "打不开下载目录的输出流";
                    return null;
                }
                try { os.write(data); os.flush(); } finally { os.close(); }
                return uri;
            } catch (Exception e) {
                if (uri != null) { try { getContentResolver().delete(uri, null, null); } catch (Exception ignored) {} }
                lastSaveError = "写入下载目录失败：" + e.getClass().getSimpleName();
                return null;
            }
        }
        /* API 24–28：先确认存储权限，再落到公共下载目录 */
        if (!hasStoragePermission()) {
            requestPermissions(new String[]{ android.Manifest.permission.WRITE_EXTERNAL_STORAGE }, REQ_PERM);
            lastSaveError = "还没有存储权限，请在弹窗里点「允许」后重试";
            return null;
        }
        String e2 = tryPublicDownloads(name, data);
        if (e2 == null) return null;   /* 文件已落盘，但没有 content URI 可用 */
        lastSaveError = e2;
        return null;
    }

    /** 拉起系统安装器；没有「安装未知应用」权限时先去要 */
    private void installFromUri(Uri uri, String fileName) {
        try {
            if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
                toastOnUi("请允许「作品」安装应用，然后回来再点一次");
                Intent s = new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + getPackageName()));
                s.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(s);
                return;
            }
            if (uri == null) {
                /* 老系统拿不到 content URI：文件已经在「下载」里，让用户自己点 */
                toastOnUi("已保存到「下载」目录，点开 " + fileName + " 安装");
                return;
            }
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(uri, "application/vnd.android.package-archive");
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (Exception e) {
            toastOnUi("已下载，请到「下载」目录点开安装（" + e.getMessage() + "）");
        }
    }

    private void hideSplash() {
        if (splashGone || splash == null) return;
        splashGone = true;
        splash.animate().alpha(0f).setDuration(180).withEndAction(new Runnable() {
            public void run() {
                if (splash != null) splash.setVisibility(View.GONE);
            }
        });
    }

    /** 页面 window.AndroidSave.save(name, mime, base64)
     *  返回 "OK:文件名|位置" 或 "ERR:具体原因" —— 页面会把原因显示出来，便于定位问题 */
    public class SaveBridge {
        @JavascriptInterface
        public String save(String name, String mime, String base64) {
            if (name == null || name.length() == 0) return "ERR:文件名为空";
            if (base64 == null || base64.length() == 0) return "ERR:没有收到文件内容";
            byte[] data;
            try {
                data = Base64.decode(base64, Base64.DEFAULT);
            } catch (Exception e) {
                return "ERR:数据解码失败（" + e.getClass().getSimpleName() + "）";
            }
            if (data.length == 0) return "ERR:文件内容是空的";
            String got = saveToDownloads(name, mime, data);
            return (got == null) ? ("ERR:" + lastSaveError) : got;
        }

        /** 页面用它显示「导出通道」，也能判断桥到底有没有注入成功 */
        @JavascriptInterface
        public String probe() {
            return "ok|sdk=" + Build.VERSION.SDK_INT;
        }
    }

    private String lastSaveError = "未知错误";

    /** 三级兜底：MediaStore 下载 → 公共下载目录 → App 自己的目录（后者永不失败） */
    private String saveToDownloads(String name, String mime, byte[] data) {
        String m = (mime == null || mime.length() == 0) ? "application/octet-stream" : mime;

        if (Build.VERSION.SDK_INT >= 29) {
            String e1 = tryMediaStore(name, m, data);
            if (e1 == null) return "OK:" + name + "|下载";
            lastSaveError = e1;
        } else {
            if (!hasStoragePermission()) {
                requestPermissions(new String[]{ android.Manifest.permission.WRITE_EXTERNAL_STORAGE }, REQ_PERM);
                lastSaveError = "还没有存储权限，请在弹窗里点「允许」后再导出一次";
                return null;
            }
            String e2 = tryPublicDownloads(name, data);
            if (e2 == null) return "OK:" + name + "|下载";
            lastSaveError = e2;
        }

        String e3 = tryAppDir(name, data);
        if (e3 == null) return "OK:" + name + "|应用存储目录";
        lastSaveError = e3;
        return null;
    }

    private String tryMediaStore(String name, String mime, byte[] data) {
        Uri uri = null;
        try {
            ContentValues cv = new ContentValues();
            cv.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
            cv.put(MediaStore.MediaColumns.MIME_TYPE, mime);
            cv.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
            uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
            if (uri == null) return "系统拒绝了写入下载目录";
            OutputStream os = getContentResolver().openOutputStream(uri);
            if (os == null) {
                try { getContentResolver().delete(uri, null, null); } catch (Exception ignored) {}
                return "打不开下载目录的输出流";
            }
            try { os.write(data); os.flush(); } finally { os.close(); }
            return null;
        } catch (Exception e) {
            if (uri != null) { try { getContentResolver().delete(uri, null, null); } catch (Exception ignored) {} }
            return "写入下载目录失败：" + e.getClass().getSimpleName();
        }
    }

    private String tryPublicDownloads(String name, byte[] data) {
        try {
            File dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
            if (!dir.exists() && !dir.mkdirs()) return "下载目录不存在且无法创建";
            FileOutputStream fos = new FileOutputStream(new File(dir, name));
            try { fos.write(data); fos.flush(); } finally { fos.close(); }
            return null;
        } catch (Exception e) {
            return "写入下载目录失败：" + e.getClass().getSimpleName();
        }
    }

    private String tryAppDir(String name, byte[] data) {
        try {
            File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
            if (dir == null) return "拿不到 App 存储目录";
            if (!dir.exists() && !dir.mkdirs()) return "App 存储目录无法创建";
            FileOutputStream fos = new FileOutputStream(new File(dir, name));
            try { fos.write(data); fos.flush(); } finally { fos.close(); }
            return null;
        } catch (Exception e) {
            return "写 App 目录失败：" + e.getClass().getSimpleName();
        }
    }

    private boolean hasStoragePermission() {
        if (Build.VERSION.SDK_INT < 23) return true;
        return checkSelfPermission(android.Manifest.permission.WRITE_EXTERNAL_STORAGE)
                == PackageManager.PERMISSION_GRANTED;
    }

    private boolean hasCameraPermission() {
        if (Build.VERSION.SDK_INT < 23) return true;
        return checkSelfPermission(android.Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED;
    }

    /** 装上就先把要用的权限问一遍，别等用户点了才失败 */
    private void ensurePermissions() {
        if (Build.VERSION.SDK_INT < 23) return;
        java.util.ArrayList<String> need = new java.util.ArrayList<>();
        if (!hasCameraPermission()) need.add(android.Manifest.permission.CAMERA);
        if (Build.VERSION.SDK_INT >= 33) {
            if (checkSelfPermission("android.permission.READ_MEDIA_IMAGES")
                    != PackageManager.PERMISSION_GRANTED) {
                need.add("android.permission.READ_MEDIA_IMAGES");
            }
        } else if (checkSelfPermission(android.Manifest.permission.READ_EXTERNAL_STORAGE)
                != PackageManager.PERMISSION_GRANTED) {
            need.add(android.Manifest.permission.READ_EXTERNAL_STORAGE);
        }
        if (Build.VERSION.SDK_INT < 29 && !hasStoragePermission()) {
            need.add(android.Manifest.permission.WRITE_EXTERNAL_STORAGE);
        }
        if (need.isEmpty()) return;
        try {
            requestPermissions(need.toArray(new String[0]), REQ_BOOT);
        } catch (Exception ignored) {}
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
        if (requestCode == REQ_CAM && pendingCamReq != null) {
            android.webkit.PermissionRequest req = pendingCamReq;
            pendingCamReq = null;
            if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) {
                req.grant(new String[]{ android.webkit.PermissionRequest.RESOURCE_VIDEO_CAPTURE });
            } else {
                req.deny();
                Toast.makeText(this, "没有摄像头权限，已改为选择图片文件", Toast.LENGTH_LONG).show();
            }
            return;
        }
        super.onRequestPermissionsResult(requestCode, permissions, results);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == REQ_FILE && filePathCallback != null) {
            Uri[] results = null;
            if (resultCode == RESULT_OK && data != null) {
                if (data.getClipData() != null) {
                    int n = data.getClipData().getItemCount();
                    results = new Uri[n];
                    for (int i = 0; i < n; i++) {
                        results[i] = data.getClipData().getItemAt(i).getUri();
                    }
                } else if (data.getData() != null) {
                    results = new Uri[]{ data.getData() };
                }
            }
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK && web != null) {
            // 返回键：不在首页就先回首页，已经在首页就退回桌面（不销毁，回来还在原处）
            web.evaluateJavascript(
                    "(function(){try{return String(currentView||'home');}catch(e){return 'home';}})()",
                    new ValueCallback<String>() {
                        @Override
                        public void onReceiveValue(String value) {
                            boolean atHome = value == null || value.indexOf("home") >= 0;
                            if (atHome) {
                                moveTaskToBack(true);
                            } else {
                                web.evaluateJavascript("try{showView('home');}catch(e){}", null);
                            }
                        }
                    });
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.setWebChromeClient(null);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
