// SPDX-License-Identifier: GPL-3.0-or-later
// Updating the program from the project's Releases page on GitHub (docs/decisions-log.md item 28). Nothing here runs
// unless the person presses "Check for updates". A download is handed to Android's installer only if its SHA-256
// matches the digest GitHub reports, it is this app, it is newer, and (where Android can tell) it is signed with the
// same key as the copy installed. Android itself then asks the person to confirm.
package io.github.death7310.zuutinvaakdovah;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.os.SystemClock;
import android.provider.Settings;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Arrays;
import java.util.HashSet;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

final class Updater {
    static final String REPO = "Death7310/Dovahzul";
    static final String LATEST = "https://api.github.com/repos/" + REPO + "/releases/latest";
    static final String PAGE = "https://github.com/" + REPO + "/releases/latest";
    /** Every release file must be one of this repository's own release downloads. */
    static final String DOWNLOADS = "https://github.com/" + REPO + "/releases/download/";
    /** Android's installer reports back with this broadcast, which only an app signed with this app's key may send. */
    static final String STATUS = "io.github.death7310.zuutinvaakdovah.UPDATE_STATUS";
    static final String PERMISSION = "io.github.death7310.zuutinvaakdovah.permission.UPDATE_STATUS";
    static final String KEY_MESSAGE = "This version is signed with a different key from the copy installed, so Android will not "
            + "install it over this one. Save a backup in Settings, uninstall this app, then install the new version from the release page.";
    private static final Pattern VERSION = Pattern.compile("^v?(\\d+)\\.(\\d+)\\.(\\d+)$");
    private static final Pattern DIGEST = Pattern.compile("^sha256:([0-9a-f]{64})$");

    /** Where each state goes: the page, as a 'ztd-update' event. */
    interface Sink {
        void send(JSONObject state);
    }

    /** The release found by the last check. The page can ask to install it, but never names a file or an address. */
    private static final class Offer {
        final String version;
        final String page;
        final String name;
        final String url;
        final String sha256;
        final long size;

        Offer(String version, String page, String name, String url, String sha256, long size) {
            this.version = version;
            this.page = page;
            this.name = name;
            this.url = url;
            this.sha256 = sha256;
            this.size = size;
        }
    }

    private static final class UpdateException extends Exception {
        UpdateException(String message) {
            super(message);
        }
    }

    private final Activity activity;
    private final Sink sink;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private volatile Offer offered;

    Updater(Activity activity, Sink sink) {
        this.activity = activity;
        this.sink = sink;
    }

    void check() {
        worker.execute(this::doCheck);
    }

    void install() {
        worker.execute(this::doInstall);
    }

    void close() {
        worker.shutdownNow();
    }

    /** 1 if a is newer than b, -1 if older, 0 if the same; versions "x.y.z", a leading v allowed. */
    static int compare(String a, String b) {
        Matcher x = VERSION.matcher(a == null ? "" : a.trim());
        Matcher y = VERSION.matcher(b == null ? "" : b.trim());
        if (!x.matches() || !y.matches()) throw new IllegalArgumentException("not a version");
        for (int i = 1; i <= 3; i++) {
            int c = Integer.compare(Integer.parseInt(x.group(i)), Integer.parseInt(y.group(i)));
            if (c != 0) return c;
        }
        return 0;
    }

    /* ---------- checking ---------- */

    private void doCheck() {
        state("checking");
        HttpURLConnection c = null;
        try {
            c = open(LATEST);
            c.setRequestProperty("Accept", "application/vnd.github+json");
            c.setRequestProperty("X-GitHub-Api-Version", "2022-11-28");
            int code = c.getResponseCode();
            if (code != 200) {
                error(answerError(code, c.getHeaderField("x-ratelimit-remaining")));
                return;
            }
            JSONObject rel = new JSONObject(readText(c.getInputStream(), 4 << 20));
            String tag = rel.optString("tag_name", "");
            if (!VERSION.matcher(tag).matches()) {
                error("The latest release on GitHub has no version number this app can read.");
                return;
            }
            String version = tag.replaceFirst("^v", "");
            String page = rel.optString("html_url", PAGE);
            if (!page.startsWith("https://github.com/" + REPO + "/")) page = PAGE;
            String current = installed(activity.getPackageManager(), 0).versionName;
            if (compare(version, current) <= 0) {
                offered = null;
                state("current", "version", current, "latest", version);
                return;
            }
            Offer o = pick(rel.optJSONArray("assets"), version, page);
            offered = o;
            state("available", "version", version, "size", o.name != null ? o.size : JSONObject.NULL, "how", o.name != null ? "android" : "page", "page", page);
        } catch (IOException e) {
            error("Could not reach GitHub. Check the connection and try again.");
        } catch (JSONException | IllegalArgumentException e) {
            error("GitHub's answer could not be read. Try again later.");
        } finally {
            if (c != null) c.disconnect();
        }
    }

    /** This system's file in the release, with its size and checksum; an offer of the page alone if there is none that can be checked. */
    private static Offer pick(JSONArray assets, String version, String page) {
        String end = "-" + version + "-android.apk";
        for (int i = 0; assets != null && i < assets.length(); i++) {
            JSONObject a = assets.optJSONObject(i);
            if (a == null || !a.optString("name").endsWith(end)) continue;
            Matcher d = DIGEST.matcher(a.optString("digest", ""));
            String url = a.optString("browser_download_url", "");
            long size = a.optLong("size", 0);
            if (d.matches() && url.startsWith(DOWNLOADS) && size > 0) return new Offer(version, page, a.optString("name"), url, d.group(1), size);
        }
        return new Offer(version, page, null, null, null, 0);
    }

    private static String answerError(int code, String remaining) {
        if (code == 429 || (code == 403 && "0".equals(remaining))) return "GitHub is limiting requests from this network. Try again in an hour.";
        if (code == 404) return "There is no release on GitHub yet.";
        return "GitHub answered " + code + ". Try again later.";
    }

    /* ---------- installing ---------- */

    private void doInstall() {
        Offer o = offered;
        if (o == null) {
            error("Check for updates first.");
            return;
        }
        if (o.name == null) {
            openPage(o.page);
            state("done", "message", "The release page is open in your browser.");
            return;
        }
        PackageManager pm = activity.getPackageManager();
        if (Build.VERSION.SDK_INT >= 26 && !pm.canRequestPackageInstalls()) {
            activity.runOnUiThread(() -> {
                try {
                    activity.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + activity.getPackageName())));
                } catch (ActivityNotFoundException e) {
                    // The person can find the setting themselves; the message says where.
                }
            });
            state("done", "message", "Android needs your permission for this app to install its own updates. Turn on \"Allow from this source\" "
                    + "for Zu'u Tinvaak Dovah, come back, and press the button again.");
            return;
        }
        File apk = new File(activity.getCacheDir(), "update.apk");
        try {
            download(o, apk);
            PackageInfo got = archive(pm, apk);
            PackageInfo have = installed(pm, signatureFlags());
            if (got == null || !activity.getPackageName().equals(got.packageName)) throw new UpdateException("The downloaded file is not this app, so nothing was installed.");
            if (versionCode(got) <= versionCode(have)) throw new UpdateException("The downloaded file is not newer than this app, so nothing was installed.");
            if (Boolean.FALSE.equals(sameSigner(got, have))) {
                apk.delete();
                state("error", "message", KEY_MESSAGE, "page", o.page);
                return;
            }
            commit(pm, apk);
            offered = null;
            state("installing", "message", "Android will ask you to confirm the update. The app closes while it installs; open it again afterwards.");
        } catch (UpdateException e) {
            error(e.getMessage());
        } catch (IOException | RuntimeException e) {
            error("The update could not be installed. Try again.");
        } finally {
            apk.delete();
        }
    }

    private void download(Offer o, File dest) throws IOException, UpdateException {
        HttpURLConnection c = open(o.url);
        try {
            int code = c.getResponseCode();
            if (code != 200) throw new UpdateException("The download failed: GitHub answered " + code + ".");
            MessageDigest md = sha256();
            long received = 0;
            long last = 0;
            try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(dest)) {
                byte[] buf = new byte[64 * 1024];
                for (int n; (n = in.read(buf)) > 0; ) {
                    received += n;
                    if (received > o.size) throw new UpdateException("The download is larger than GitHub said it would be, so nothing was installed.");
                    md.update(buf, 0, n);
                    out.write(buf, 0, n);
                    long now = SystemClock.uptimeMillis();
                    if (now - last > 200) {
                        last = now;
                        state("downloading", "received", received, "total", o.size);
                    }
                }
            } catch (IOException e) {
                throw new UpdateException("The download was interrupted. Try again.");
            }
            state("downloading", "received", received, "total", o.size);
            if (received != o.size || !hex(md.digest()).equals(o.sha256)) {
                throw new UpdateException("The download did not match GitHub's checksum, so nothing was installed. Try again.");
            }
        } catch (IOException e) {
            throw new UpdateException("The download could not start. Check the connection and try again.");
        } finally {
            c.disconnect();
        }
    }

    /** Hands the file to Android's installer, which asks the person to confirm and reports back by STATUS. */
    private void commit(PackageManager pm, File apk) throws IOException {
        PackageInstaller pi = pm.getPackageInstaller();
        PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        p.setAppPackageName(activity.getPackageName());
        p.setSize(apk.length());
        int id = pi.createSession(p);
        try (PackageInstaller.Session s = pi.openSession(id)) {
            try (InputStream in = new FileInputStream(apk); OutputStream out = s.openWrite("update.apk", 0, apk.length())) {
                byte[] buf = new byte[64 * 1024];
                for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
                s.fsync(out);
            }
            Intent status = new Intent(STATUS).setPackage(activity.getPackageName());
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            s.commit(PendingIntent.getBroadcast(activity, id, status, flags).getIntentSender());
        } catch (IOException | RuntimeException e) {
            pi.abandonSession(id);
            throw e;
        }
    }

    /** What Android's installer reported. Called on the main thread by the receiver in MainActivity. */
    @SuppressWarnings("deprecation")
    void onStatus(Intent intent) {
        int status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        String said = intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
        switch (status) {
            case PackageInstaller.STATUS_PENDING_USER_ACTION: {
                Intent confirm = Build.VERSION.SDK_INT >= 33 ? intent.getParcelableExtra(Intent.EXTRA_INTENT, Intent.class) : intent.getParcelableExtra(Intent.EXTRA_INTENT);
                if (confirm == null) {
                    error("Android did not show its confirmation. Try again.");
                    return;
                }
                try {
                    activity.startActivity(confirm);
                } catch (ActivityNotFoundException e) {
                    error("Android did not show its confirmation. Try again.");
                }
                return;
            }
            case PackageInstaller.STATUS_SUCCESS:
                state("done", "message", "The update is installed.");
                return;
            case PackageInstaller.STATUS_FAILURE_ABORTED:
                error("The update was cancelled.");
                return;
            case PackageInstaller.STATUS_FAILURE_CONFLICT:
                error(KEY_MESSAGE);
                return;
            case PackageInstaller.STATUS_FAILURE_STORAGE:
                error("There is not enough space on the device for the update.");
                return;
            default:
                error("Android could not install the update" + (said != null && !said.isEmpty() ? ": " + said : "."));
        }
    }

    /* ---------- small parts ---------- */

    private static HttpURLConnection open(String address) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(address).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        c.setInstanceFollowRedirects(true);
        c.setUseCaches(false);
        c.setRequestProperty("User-Agent", "zuu-tinvaak-dovah-updater");
        return c;
    }

    private static String readText(InputStream in, int limit) throws IOException {
        try (InputStream s = in) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[16 * 1024];
            for (int n; (n = s.read(buf)) > 0; ) {
                if (out.size() + n > limit) throw new IOException("too long");
                out.write(buf, 0, n);
            }
            return new String(out.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    private static MessageDigest sha256() {
        try {
            return MessageDigest.getInstance("SHA-256");
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private static String hex(byte[] b) {
        StringBuilder s = new StringBuilder(b.length * 2);
        for (byte x : b) s.append(String.format("%02x", x & 0xff));
        return s.toString();
    }

    @SuppressWarnings("deprecation")
    private static int signatureFlags() {
        return Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
    }

    private PackageInfo installed(PackageManager pm, int flags) {
        try {
            return pm.getPackageInfo(activity.getPackageName(), flags);
        } catch (PackageManager.NameNotFoundException e) {
            throw new IllegalStateException(e);
        }
    }

    private static PackageInfo archive(PackageManager pm, File apk) {
        return pm.getPackageArchiveInfo(apk.getPath(), signatureFlags());
    }

    @SuppressWarnings("deprecation")
    private static long versionCode(PackageInfo p) {
        return Build.VERSION.SDK_INT >= 28 ? p.getLongVersionCode() : p.versionCode;
    }

    @SuppressWarnings("deprecation")
    private static Signature[] signers(PackageInfo p) {
        if (Build.VERSION.SDK_INT >= 28) return p.signingInfo == null ? null : p.signingInfo.getApkContentsSigners();
        return p.signatures;
    }

    /** True or false where Android says who signed both; null where it cannot tell, and Android's installer decides. */
    static Boolean sameSigner(PackageInfo a, PackageInfo b) {
        Signature[] x = signers(a);
        Signature[] y = signers(b);
        if (x == null || y == null || x.length == 0 || y.length == 0) return null;
        return new HashSet<>(Arrays.asList(x)).equals(new HashSet<>(Arrays.asList(y)));
    }

    private void openPage(String page) {
        activity.runOnUiThread(() -> {
            try {
                activity.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(page)));
            } catch (ActivityNotFoundException e) {
                error("No browser to open the release page.");
            }
        });
    }

    private void error(String message) {
        state("error", "message", message);
    }

    private void state(String stage, Object... pairs) {
        try {
            JSONObject o = new JSONObject();
            o.put("stage", stage);
            for (int i = 0; i + 1 < pairs.length; i += 2) o.put((String) pairs[i], pairs[i + 1]);
            sink.send(o);
        } catch (JSONException e) {
            // Every value here is a string, a number or null.
        }
    }
}
