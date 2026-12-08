package app.vedicastro.kundli;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

/**
 * Shows the live website, so every change published there reaches the app too.
 * Links to other places (WhatsApp, GitHub) open in their own apps.
 */
public class MainActivity extends Activity {
    private static final String HOST = "vedic-astro-kundli.vercel.app";
    private static final String HOME = "https://" + HOST + "/";
    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.WHITE);
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);

        // Newer Android draws apps behind the status and navigation bars: keep the page between them.
        if (Build.VERSION.SDK_INT >= 30) {
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsets.CONSUMED;
            });
        }

        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setUserAgentString(settings.getUserAgentString() + " VedicAstroApp/1.0");
        web.addJavascriptInterface(new Bridge(), "VedicAstroAndroid");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new WebChromeClient());

        if (state != null && web.restoreState(state) != null) return;
        web.loadUrl(startAddress(getIntent()));
    }

    /** A shared link to the site opens that page; otherwise the home page. */
    private String startAddress(Intent intent) {
        Uri data = intent == null ? null : intent.getData();
        return data != null && isOurs(data) ? data.toString() : HOME;
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (intent.getData() != null) web.loadUrl(startAddress(intent));
    }

    private static boolean isOurs(Uri uri) {
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getHost());
    }

    private class Client extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (isOurs(uri) && !String.valueOf(uri.getPath()).endsWith(".apk")) return false;
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, uri));
            } catch (ActivityNotFoundException ignored) {
                // Nothing on this phone can open the link.
            }
            return true;
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            // A web page cannot print by itself inside an app.
            view.evaluateJavascript("window.print = function () { VedicAstroAndroid.print(); };", null);
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (!request.isForMainFrame()) return;
            String page = "<meta name='viewport' content='width=device-width'><body style='font-family:sans-serif;text-align:center;padding:64px 24px;color:#6d1f2b'>"
                    + "<h2>No connection</h2><p>Check your internet and try again.</p>"
                    + "<a href='" + HOME + "' style='display:inline-block;margin-top:16px;padding:14px 28px;border-radius:99px;background:#ea580c;color:white;text-decoration:none'>Try again</a>";
            view.loadDataWithBaseURL(null, page, "text/html", "utf-8", null);
        }
    }

    private class Bridge {
        @JavascriptInterface
        public void print() {
            runOnUiThread(() -> {
                PrintManager manager = (PrintManager) getSystemService(PRINT_SERVICE);
                manager.print("Vedic Astro report", web.createPrintDocumentAdapter("Vedic Astro report"), new PrintAttributes.Builder().build());
            });
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        web.saveState(state);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }
}
