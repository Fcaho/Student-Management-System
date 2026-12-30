package com.jawad.studentmanagement;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.ProgressBar;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;

public class MainActivity extends Activity {
    // A virtual HTTPS origin for bundled pages: no Internet is needed to open these.
    private static final String HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + HOST + "/assets/index.html";
    private static final String API = "https://jsonplaceholder.typicode.com/users";
    private WebView webView;
    private ProgressBar progress;
    private SharedPreferences preferences;
    private final ExecutorService network = Executors.newSingleThreadExecutor();

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        webView = findViewById(R.id.studentWebView);
        progress = findViewById(R.id.progress);
        preferences = getSharedPreferences("student_records", MODE_PRIVATE);

        // Enable JavaScript and DOM storage for the local web application.
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportMultipleWindows(false);

        // Bind only this trusted local WebView to the Java object "Android".
        webView.addJavascriptInterface(new AndroidBridge(), "Android");
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                // Serving local files through a virtual HTTPS origin gives every page
                // the same origin, without enabling unrestricted file access.
                if (isLocal(uri)) return serveAsset(uri);
                return errorResponse(403, "Forbidden", "External resources are blocked in the local app.");
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (!request.isForMainFrame()) return true;
                return handleNavigation(request.getUrl());
            }

            @SuppressWarnings("deprecation")
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return handleNavigation(Uri.parse(url));
            }
        });
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int value) {
                progress.setProgress(value);
                progress.setVisibility(value < 100 ? View.VISIBLE : View.GONE);
            }
        });

        // loadUrl opens the first local HTML page.
        if (savedInstanceState == null || webView.restoreState(savedInstanceState) == null) {
            webView.loadUrl(HOME);
        }
    }

    private boolean isLocal(Uri uri) {
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getHost())
                && (uri.getPort() == -1 || uri.getPort() == 443)
                && uri.getPath() != null && uri.getPath().startsWith("/assets/");
    }

    private boolean handleNavigation(Uri uri) {
        if (isLocal(uri)) return false; // Normal local page navigation stays in this WebView.
        if ("https".equals(uri.getScheme()) && "example.com".equals(uri.getHost())
                && (uri.getPort() == -1 || uri.getPort() == 443)) {
            // External page opens in a separate WebView with NO JavaScript bridge.
            startActivity(new Intent(this, OnlineActivity.class));
        } else {
            Toast.makeText(this, "This link is not part of the demo.", Toast.LENGTH_SHORT).show();
        }
        return true;
    }

    private WebResourceResponse serveAsset(Uri uri) {
        String name = uri.getPath().substring("/assets/".length());
        // Only packaged, public application files; no arbitrary file paths.
        if (!name.matches("[a-zA-Z0-9_-]+\\.(html|css|js)"))
            return errorResponse(404, "Not Found", "Page not found.");
        String mime = name.endsWith(".html") ? "text/html" :
                name.endsWith(".css") ? "text/css" : "application/javascript";
        try {
            Map<String,String> headers = new HashMap<>();
            headers.put("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'");
            headers.put("Cache-Control", "no-store");
            headers.put("X-Content-Type-Options", "nosniff");
            return new WebResourceResponse(mime, "UTF-8", 200, "OK", headers, getAssets().open(name));
        } catch (Exception e) {
            return errorResponse(404, "Not Found", "Page not found.");
        }
    }

    private WebResourceResponse errorResponse(int status, String reason, String message) {
        return new WebResourceResponse("text/plain", "UTF-8", status, reason,
                new HashMap<>(), new ByteArrayInputStream(message.getBytes(StandardCharsets.UTF_8)));
    }

    public final class AndroidBridge {
        @JavascriptInterface
        public String loadData() {
            return preferences.getString("records_json", "");
        }

        @JavascriptInterface
        public boolean saveData(String json) {
            if (json == null || json.length() > 1000000) return false;
            try {
                new JSONObject(json); // Valid JSON only.
                return preferences.edit().putString("records_json", json).commit();
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void showToast(String message) {
            runOnUiThread(() -> Toast.makeText(MainActivity.this, message, Toast.LENGTH_SHORT).show());
        }

        // A fixed public demo REST GET. Student records are never uploaded.
        @JavascriptInterface
        public void fetchDemoApi() {
            network.execute(() -> {
                HttpURLConnection connection = null;
                String response;
                boolean ok = false;
                try {
                    connection = (HttpURLConnection) new URL(API).openConnection();
                    connection.setRequestMethod("GET");
                    connection.setInstanceFollowRedirects(false);
                    connection.setConnectTimeout(8000);
                    connection.setReadTimeout(8000);
                    connection.setRequestProperty("Accept", "application/json");
                    if (connection.getResponseCode() != 200) throw new Exception("HTTP " + connection.getResponseCode());
                    try (InputStream input = connection.getInputStream();
                         ByteArrayOutputStream output = new ByteArrayOutputStream()) {
                        byte[] buffer = new byte[4096];
                        int count;
                        while ((count = input.read(buffer)) != -1) {
                            if (output.size() + count > 200000) throw new Exception("Response too large");
                            output.write(buffer, 0, count);
                        }
                        response = new String(output.toByteArray(), StandardCharsets.UTF_8);
                    }
                    ok = true;
                } catch (Exception e) {
                    response = "Online request unavailable. Use the offline JSON/XML preview.";
                } finally {
                    if (connection != null) connection.disconnect();
                }
                final String result = response;
                final boolean success = ok;
                runOnUiThread(() -> {
                    if (!isFinishing() && !isDestroyed()) {
                        webView.evaluateJavascript("if(window.onNativeApiResult){window.onNativeApiResult("
                                + success + "," + JSONObject.quote(result) + ");}", null);
                    }
                });
            });
        }
    }

    // Android hardware/gesture back first returns to the previous HTML page.
    @Override
    public void onBackPressed() {
        webView.evaluateJavascript("window.closeAppModal ? window.closeAppModal() : false", result -> {
            if ("true".equals(result)) return;
            if (webView.canGoBack()) webView.goBack();
            else MainActivity.super.onBackPressed();
        });
    }

    @Override
    protected void onSaveInstanceState(Bundle state) {
        webView.saveState(state);
        super.onSaveInstanceState(state);
    }

    @Override
    protected void onDestroy() {
        network.shutdownNow();
        webView.removeJavascriptInterface("Android");
        webView.destroy();
        super.onDestroy();
    }
}
