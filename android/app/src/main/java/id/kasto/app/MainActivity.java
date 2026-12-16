package id.kasto.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.MimeTypeMap;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/**
 * Pembungkus KASTO: menampilkan hasil build web (assets/www) di WebView, tanpa internet.
 * File disajikan dari https://appassets.androidplatform.net/ agar modul JavaScript bisa dimuat
 * (file:// tidak mengizinkannya). Tautan ke luar (mis. WhatsApp) dibuka di aplikasi lain.
 * Jembatan `KastoAndroid` dipakai src/lib/native.ts untuk menyimpan dan membagikan file laporan.
 */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + HOST + "/index.html";
    private static final int PICK_FILE = 41;
    private WebView web;
    /** Callback pemilih file yang sedang menunggu (tombol Pilih File Cadangan). */
    private ValueCallback<Uri[]> pendingPick;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        FrameLayout root = new FrameLayout(this);
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
        keepClearOfSystemBars(root);
        registerBack();

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        web.addJavascriptInterface(new Bridge(), "KastoAndroid");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (!HOST.equals(url.getHost())) return null;
                String path = url.getPath() == null || url.getPath().equals("/") ? "/index.html" : url.getPath();
                try {
                    InputStream in = getAssets().open("www" + path);
                    return new WebResourceResponse(mimeOf(path), "UTF-8", in);
                } catch (IOException e) {
                    return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null, null);
                }
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (HOST.equals(url.getHost())) return false;
                openOutside(url);
                return true;
            }
        });
        // <input type="file"> di WebView butuh pemilih file dari aplikasi (dipakai untuk memulihkan cadangan).
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (pendingPick != null) pendingPick.onReceiveValue(null);
                pendingPick = callback;
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try {
                    startActivityForResult(pick, PICK_FILE);
                } catch (ActivityNotFoundException e) {
                    pendingPick = null;
                    return false;
                }
                return true;
            }
        });
        if (savedInstanceState != null) web.restoreState(savedInstanceState);
        else web.loadUrl(START_URL);
    }

    /** Android 15+ menggambar aplikasi sampai ke bawah bilah status/navigasi: beri jarak sebesar bilah dan keyboard. */
    private void keepClearOfSystemBars(View root) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.ime() | WindowInsets.Type.displayCutout());
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsets.CONSUMED;
            });
        } else {
            root.setFitsSystemWindows(true);
        }
    }

    private static String mimeOf(String path) {
        String ext = MimeTypeMap.getFileExtensionFromUrl(path);
        if ("js".equals(ext) || "mjs".equals(ext)) return "text/javascript";
        if ("css".equals(ext)) return "text/css";
        if ("html".equals(ext)) return "text/html";
        if ("svg".equals(ext)) return "image/svg+xml";
        if ("json".equals(ext)) return "application/json";
        if ("woff2".equals(ext)) return "font/woff2";
        String mime = ext == null ? null : MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
        return mime == null ? "application/octet-stream" : mime;
    }

    private void openOutside(Uri url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, url));
        } catch (ActivityNotFoundException ignored) {
            // Tidak ada aplikasi yang bisa membuka tautan ini.
        }
    }

    /** Tombol kembali: diteruskan ke riwayat halaman (aplikasi menutup lembar dulu, lalu ke Beranda), baru keluar. */
    private void handleBack() {
        if (web != null && web.canGoBack()) web.goBack();
        else finish();
    }

    /** Android 13+: onBackPressed tidak lagi dipanggil untuk aplikasi yang menargetkan Android 16, jadi pakai callback. */
    private void registerBack() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        handleBack();
    }

    @Override
    @SuppressWarnings("deprecation")
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != PICK_FILE || pendingPick == null) return;
        Uri uri = resultCode == RESULT_OK && data != null ? data.getData() : null;
        pendingPick.onReceiveValue(uri == null ? null : new Uri[] { uri });
        pendingPick = null;
    }

    @Override
    protected void onPause() {
        // Simpan data seketika sebelum aplikasi bisa dihentikan sistem (lihat kastoFlush di AppContext).
        if (web != null) web.evaluateJavascript("window.kastoFlush && window.kastoFlush()", null);
        super.onPause();
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (web != null) web.saveState(outState);
    }

    @Override
    protected void onDestroy() {
        if (web != null) web.destroy();
        super.onDestroy();
    }

    /** Simpan file ke folder Unduhan. Mengembalikan Uri file, atau null bila gagal. */
    private Uri saveToDownloads(String name, String mime, byte[] bytes) throws IOException {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ContentValues values = new ContentValues();
            values.put(MediaStore.Downloads.DISPLAY_NAME, name);
            values.put(MediaStore.Downloads.MIME_TYPE, mime);
            values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/KASTO");
            Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
            if (uri == null) throw new IOException("Tidak bisa membuat file");
            try (OutputStream out = getContentResolver().openOutputStream(uri)) {
                if (out == null) throw new IOException("Tidak bisa menulis file");
                out.write(bytes);
            }
            return uri;
        }
        // Android 8–9: folder Unduhan milik aplikasi (tanpa izin penyimpanan).
        File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
        if (dir == null) throw new IOException("Penyimpanan tidak tersedia");
        File file = new File(dir, name);
        try (FileOutputStream out = new FileOutputStream(file)) { out.write(bytes); }
        return Uri.fromFile(file);
    }

    private class Bridge {
        /** Menyimpan file dari base64. Mengembalikan pesan untuk pengguna. */
        @JavascriptInterface
        public String saveFile(String name, String mime, String base64) {
            try {
                saveToDownloads(name, mime, Base64.decode(base64, Base64.DEFAULT));
                return name + " tersimpan di folder Download/KASTO.";
            } catch (Exception e) {
                return "";
            }
        }

        /** Bisa membagikan file (Android 10+, lewat folder Unduhan). */
        @JavascriptInterface
        public boolean canShareFiles() {
            return Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q;
        }

        /** Menyimpan lalu membuka lembar Bagikan Android untuk file itu. */
        @JavascriptInterface
        public boolean shareFile(String name, String mime, String base64, String text) {
            try {
                Uri uri = saveToDownloads(name, mime, Base64.decode(base64, Base64.DEFAULT));
                Intent send = new Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, uri).putExtra(Intent.EXTRA_TEXT, text).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                runOnUiThread(() -> startActivity(Intent.createChooser(send, "Bagikan laporan")));
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        /** Membuka lembar Bagikan Android untuk teks (mis. ringkasan ke WhatsApp). */
        @JavascriptInterface
        public void shareText(String title, String text) {
            Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_SUBJECT, title).putExtra(Intent.EXTRA_TEXT, text);
            runOnUiThread(() -> startActivity(Intent.createChooser(send, "Bagikan ringkasan")));
        }
    }
}
