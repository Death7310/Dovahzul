// SPDX-License-Identifier: GPL-3.0-or-later
// The Android program: the app's own files, packed inside the program, shown in a WebView at
// https://appassets.androidplatform.net/ (a name reserved for apps; nothing is fetched from it, every request is
// answered from the packed files here, and any other address is refused). The page fetches nothing from the network.
// The one use of the internet is "Check for updates" in Settings, and only when the person presses it (Updater.java).
package io.github.death7310.zuutinvaakdovah;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.res.Configuration;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Collections;
import java.util.Date;
import java.util.Locale;
import java.util.regex.Pattern;
import org.json.JSONObject;

public class MainActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
    static final String START = "https://" + HOST + "/index.html";
    /** A route the program may be opened at ("#/runes"): letters, digits and the marks a route uses, nothing else. */
    static final Pattern ROUTE = Pattern.compile("^#/[A-Za-z0-9/?=&%'._-]{0,200}$");
    static final int PICK_FILE = 1;
    static final int SAVE_FILE = 2;

    private WebView web;
    private ValueCallback<Uri[]> fileCallback;
    private String pendingSave;
    private Updater updater;
    /** Android's installer reporting on an update; only an app signed with this app's key can send it (Updater.PERMISSION). */
    private final BroadcastReceiver updateStatus = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (updater != null) updater.onStatus(intent);
        }
    };

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root = new FrameLayout(this);
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        paint(root);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setGeolocationEnabled(false);
        s.setSupportMultipleWindows(false);
        // With the internet permission (for updates only), the page still reaches nothing: no Safe Browsing lookups either.
        if (Build.VERSION.SDK_INT >= 26) s.setSafeBrowsingEnabled(false);

        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());
        web.addJavascriptInterface(new Bridge(), "ZtdAndroid");
        updater = new Updater(this, json -> {
            // One line per state (stage, versions, sizes, messages; nothing about the person), for bug reports and the CI check.
            Log.i("ZtdUpdate", json.toString());
            runOnUiThread(() -> {
                if (web != null) web.evaluateJavascript("window.dispatchEvent(new CustomEvent('ztd-update',{detail:" + json + "}));", null);
            });
        });
        IntentFilter statusFilter = new IntentFilter(Updater.STATUS);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(updateStatus, statusFilter, Updater.PERMISSION, null, Context.RECEIVER_NOT_EXPORTED);
        else registerReceiver(updateStatus, statusFilter, Updater.PERMISSION, null);
        web.setDownloadListener((url, userAgent, disposition, mime, length) -> saveDownload(url));

        // From Android 11 the page is drawn edge to edge and kept clear of the system bars and the keyboard here.
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                Insets ime = insets.getInsets(WindowInsets.Type.ime());
                v.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, ime.bottom));
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(root);

        if (state != null && web.restoreState(state) != null) return;
        String route = getIntent().getStringExtra("route");
        web.loadUrl(route != null && ROUTE.matcher(route).matches() ? START + route : START);
    }

    private boolean night() {
        return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    }

    /** The app's background colour behind the page and the system bars, and bar icons that can be seen on it. */
    @SuppressWarnings("deprecation")
    private void paint(View root) {
        boolean dark = night();
        int bg = dark ? 0xFF16181D : 0xFFF6F4EF;
        root.setBackgroundColor(bg);
        web.setBackgroundColor(bg);
        Window w = getWindow();
        if (Build.VERSION.SDK_INT < 35) {
            w.setStatusBarColor(bg);
            w.setNavigationBarColor(bg);
        }
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = w.getInsetsController();
            if (c != null) {
                int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                c.setSystemBarsAppearance(dark ? 0 : light, light);
            }
        } else {
            int flags = w.getDecorView().getSystemUiVisibility();
            int light = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | (Build.VERSION.SDK_INT >= 26 ? View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0);
            w.getDecorView().setSystemUiVisibility(dark ? flags & ~light : flags | light);
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        unregisterReceiver(updateStatus);
        if (updater != null) updater.close();
        if (web != null) web.destroy();
        super.onDestroy();
    }

    /** Answers every request for the app's address from the packed files; anything else is not loaded. */
    private class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri u = request.getUrl();
            if (!"https".equals(u.getScheme()) || !HOST.equals(u.getHost())) return notFound();
            String path = u.getPath();
            if (path == null || path.isEmpty() || path.equals("/")) path = "/index.html";
            if (path.contains("..")) return notFound();
            try {
                InputStream in = getAssets().open("web" + path);
                String mime = mimeOf(path);
                boolean text = mime.startsWith("text/") || mime.endsWith("json") || mime.endsWith("javascript") || mime.endsWith("svg+xml");
                return new WebResourceResponse(mime, text ? "utf-8" : null, in);
            } catch (IOException e) {
                return notFound();
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri u = request.getUrl();
            if ("https".equals(u.getScheme()) && HOST.equals(u.getHost())) return false;
            // A link to another site opens in the browser.
            if ("https".equals(u.getScheme())) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (ActivityNotFoundException e) {
                    Toast.makeText(MainActivity.this, "No browser to open the link.", Toast.LENGTH_SHORT).show();
                }
            }
            return true;
        }
    }

    private static WebResourceResponse notFound() {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    private static String mimeOf(String path) {
        String p = path.toLowerCase(Locale.ROOT);
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js") || p.endsWith(".mjs")) return "text/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".webmanifest")) return "application/manifest+json";
        return "application/octet-stream";
    }

    /** Restoring a backup: the page's file field opens the system's file picker. */
    private class Chrome extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (fileCallback != null) fileCallback.onReceiveValue(null);
            fileCallback = callback;
            Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            pick.addCategory(Intent.CATEGORY_OPENABLE);
            pick.setType("*/*");
            try {
                startActivityForResult(pick, PICK_FILE);
                return true;
            } catch (ActivityNotFoundException e) {
                fileCallback = null;
                return false;
            }
        }
    }

    /** Saving a backup: the page makes the file in memory; it is read here and saved where the person chooses. */
    private void saveDownload(String url) {
        if (!url.startsWith("blob:")) return;
        String name = "zuu-tinvaak-dovah-backup-" + new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).format(new Date()) + ".json";
        web.evaluateJavascript(
                "fetch(" + JSONObject.quote(url) + ").then(function (r) { return r.text(); })"
                        + ".then(function (t) { ZtdAndroid.saveText(" + JSONObject.quote(name) + ", t); });",
                null);
    }

    private class Bridge {
        /** "Check for updates": the answer comes back as a 'ztd-update' event. */
        @JavascriptInterface
        public void checkUpdate() {
            updater.check();
        }

        /** Installs the release the last check found; the page cannot name another. */
        @JavascriptInterface
        public void installUpdate() {
            updater.install();
        }

        @JavascriptInterface
        public void saveText(String name, String text) {
            runOnUiThread(() -> {
                pendingSave = text;
                Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                save.addCategory(Intent.CATEGORY_OPENABLE);
                save.setType("application/json");
                save.putExtra(Intent.EXTRA_TITLE, name);
                try {
                    startActivityForResult(save, SAVE_FILE);
                } catch (ActivityNotFoundException e) {
                    pendingSave = null;
                    Toast.makeText(MainActivity.this, "No app to save the file with.", Toast.LENGTH_LONG).show();
                }
            });
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == PICK_FILE && fileCallback != null) {
            fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
            fileCallback = null;
        } else if (request == SAVE_FILE) {
            String text = pendingSave;
            pendingSave = null;
            if (result != RESULT_OK || data == null || data.getData() == null || text == null) return;
            try (OutputStream out = getContentResolver().openOutputStream(data.getData())) {
                if (out == null) throw new IOException("no stream");
                out.write(text.getBytes(StandardCharsets.UTF_8));
                Toast.makeText(this, "Backup saved.", Toast.LENGTH_SHORT).show();
            } catch (IOException e) {
                Toast.makeText(this, "The backup could not be saved.", Toast.LENGTH_LONG).show();
            }
        }
    }
}
