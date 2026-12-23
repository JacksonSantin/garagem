package com.garagemup.app;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.content.pm.SigningInfo;
import android.net.Uri;
import android.os.Build;
import android.os.SystemClock;
import android.provider.Settings;

import androidx.core.content.FileProvider;
import androidx.core.content.pm.PackageInfoCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

/**
 * Atualização dentro do app: baixa o APK de uma release do GitHub, confere a
 * assinatura (precisa ser a mesma do app instalado) e abre o instalador do Android.
 */
@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {

    private static final long MAX_BYTES = 120L * 1024L * 1024L;
    private static final String APK_NAME = "GaragemUp-update.apk";

    private File updateDir() {
        return new File(getContext().getCacheDir(), "updates");
    }

    private File apkFile() {
        return new File(updateDir(), APK_NAME);
    }

    private boolean canInstall() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            return getContext().getPackageManager().canRequestPackageInstalls();
        }
        return true;
    }

    private int apkFlags() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            return PackageManager.GET_SIGNING_CERTIFICATES;
        }
        return PackageManager.GET_SIGNATURES;
    }

    private byte[] signerSha256(PackageInfo info) throws Exception {
        Signature[] sigs = null;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            SigningInfo si = info.signingInfo;
            if (si != null) {
                sigs = si.hasMultipleSigners() ? si.getApkContentsSigners() : si.getSigningCertificateHistory();
            }
        } else if (info.signatures != null) {
            sigs = info.signatures;
        }
        if (sigs == null || sigs.length == 0) return null;
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        return md.digest(sigs[0].toByteArray());
    }

    private boolean sameBytes(byte[] a, byte[] b) {
        if (a == null || b == null || a.length != b.length) return false;
        for (int i = 0; i < a.length; i++) {
            if (a[i] != b[i]) return false;
        }
        return true;
    }

    /** Confere se o arquivo é um APK nosso, assinado com a mesma chave e mais novo que o instalado. */
    private String validateApk(File file) {
        try {
            Context ctx = getContext();
            PackageManager pm = ctx.getPackageManager();
            PackageInfo archive = pm.getPackageArchiveInfo(file.getAbsolutePath(), apkFlags());
            if (archive == null) return "invalid";
            if (!ctx.getPackageName().equals(archive.packageName)) return "invalid";
            PackageInfo current = pm.getPackageInfo(ctx.getPackageName(), apkFlags());
            if (PackageInfoCompat.getLongVersionCode(archive) <= PackageInfoCompat.getLongVersionCode(current)) {
                return "not_newer";
            }
            if (!sameBytes(signerSha256(archive), signerSha256(current))) return "signature_mismatch";
            return null;
        } catch (Exception e) {
            return "invalid";
        }
    }

    @PluginMethod
    public void getInfo(PluginCall call) {
        try {
            Context ctx = getContext();
            PackageManager pm = ctx.getPackageManager();
            PackageInfo info = pm.getPackageInfo(ctx.getPackageName(), 0);
            JSObject res = new JSObject();
            res.put("versionName", info.versionName == null ? "" : info.versionName);
            res.put("versionCode", PackageInfoCompat.getLongVersionCode(info));
            res.put("canInstall", canInstall());
            res.put("packageName", ctx.getPackageName());
            call.resolve(res);
        } catch (Exception e) {
            call.reject(e.getMessage() == null ? "Falha ao ler as informações do app." : e.getMessage(), "info_failed");
        }
    }

    @PluginMethod
    public void openInstallPermission(PluginCall call) {
        try {
            Context ctx = getContext();
            Intent intent = new Intent(
                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:" + ctx.getPackageName())
            );
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            try {
                Intent fallback = new Intent(Settings.ACTION_SECURITY_SETTINGS);
                fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(fallback);
                call.resolve();
            } catch (Exception e2) {
                call.reject(e2.getMessage() == null ? "Falha ao abrir as configurações." : e2.getMessage(), "settings_failed");
            }
        }
    }

    @PluginMethod
    public void installUpdate(PluginCall call) {
        final String url = call.getString("url");
        if (url == null || !url.startsWith("https://")) {
            call.reject("Endereço de download inválido.", "invalid_url");
            return;
        }
        new Thread(() -> {
            try {
                File dir = updateDir();
                if (!dir.exists() && !dir.mkdirs()) {
                    call.reject("Não foi possível preparar o armazenamento.", "storage_failed");
                    return;
                }
                File out = apkFile();

                // Se já existe um APK baixado e válido, reaproveita (ex.: depois de liberar a permissão).
                String cached = out.exists() ? validateApk(out) : "missing";
                if (cached == null) {
                    notifyProgress(100, out.length(), out.length());
                } else {
                    if (out.exists()) {
                        //noinspection ResultOfMethodCallIgnored
                        out.delete();
                    }
                    String dl = download(url, out);
                    if (dl != null) {
                        call.reject(downloadMessage(dl), dl);
                        return;
                    }
                    String check = validateApk(out);
                    if (check != null) {
                        //noinspection ResultOfMethodCallIgnored
                        out.delete();
                        call.reject(downloadMessage(check), check);
                        return;
                    }
                }

                if (!canInstall()) {
                    JSObject res = new JSObject();
                    res.put("status", "permission");
                    call.resolve(res);
                    return;
                }

                Context ctx = getContext();
                Uri uri = FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".fileprovider", out);
                Intent intent = new Intent(Intent.ACTION_VIEW);
                intent.setDataAndType(uri, "application/vnd.android.package-archive");
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(intent);

                JSObject res = new JSObject();
                res.put("status", "installing");
                call.resolve(res);
            } catch (Exception e) {
                call.reject(e.getMessage() == null ? "Falha ao instalar." : e.getMessage(), "install_failed");
            }
        }).start();
    }

    private String downloadMessage(String code) {
        if ("not_newer".equals(code)) return "O arquivo baixado não é mais novo que o app instalado.";
        if ("signature_mismatch".equals(code)) return "O APK baixado não tem a mesma assinatura do app instalado.";
        if ("network".equals(code)) return "Não foi possível baixar a atualização. Verifique a conexão.";
        if ("http".equals(code)) return "O servidor recusou o download da atualização.";
        return "O arquivo de atualização é inválido.";
    }

    private void notifyProgress(long percent, long received, long total) {
        JSObject data = new JSObject();
        data.put("progress", percent);
        data.put("received", received);
        data.put("total", total);
        notifyListeners("download", data);
    }

    private String download(String url, File out) {
        HttpURLConnection conn = null;
        try {
            URL u = new URL(url);
            for (int hop = 0; hop < 6; hop++) {
                conn = (HttpURLConnection) u.openConnection();
                conn.setInstanceFollowRedirects(false);
                conn.setConnectTimeout(20000);
                conn.setReadTimeout(30000);
                conn.setRequestProperty("User-Agent", "GaragemUp-Updater");
                conn.setRequestProperty("Accept", "application/octet-stream");
                int code = conn.getResponseCode();
                if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
                    String loc = conn.getHeaderField("Location");
                    conn.disconnect();
                    if (loc == null) return "http";
                    u = new URL(u, loc);
                    if (!"https".equalsIgnoreCase(u.getProtocol())) return "http";
                    continue;
                }
                if (code != 200) {
                    conn.disconnect();
                    return "http";
                }
                long total = conn.getContentLengthLong();
                if (total > MAX_BYTES) {
                    conn.disconnect();
                    return "invalid";
                }
                long received = 0;
                long lastNotify = 0;
                byte[] buf = new byte[64 * 1024];
                try (InputStream in = conn.getInputStream(); FileOutputStream fos = new FileOutputStream(out)) {
                    int got;
                    while ((got = in.read(buf)) > 0) {
                        received += got;
                        if (received > MAX_BYTES) return "invalid";
                        fos.write(buf, 0, got);
                        long now = SystemClock.uptimeMillis();
                        if (now - lastNotify >= 120) {
                            lastNotify = now;
                            long pct = total > 0 ? Math.min(99, (received * 100) / total) : 0;
                            notifyProgress(pct, received, total);
                        }
                    }
                    fos.flush();
                }
                notifyProgress(100, received, total > 0 ? total : received);
                return null;
            }
            return "http";
        } catch (Exception e) {
            return "network";
        } finally {
            if (conn != null) {
                try {
                    conn.disconnect();
                } catch (Exception ignored) {
                }
            }
        }
    }
}
