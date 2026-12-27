package app.repcounter.home;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.text.format.DateFormat;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;
import java.util.Locale;
import org.json.JSONException;
import org.json.JSONObject;

/** Shows the screens (assets/index.html) and gives them the database, the alarms, the voice and the vibration. */
public final class MainActivity extends Activity {
    private static final String START = "app.repcounter.home.START";
    private static final AudioAttributes SPEECH = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();

    /** A workout is running on screen, so the alarm has nothing to remind of. */
    static volatile boolean training;

    private final AudioFocusRequest duck =
            new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK).setAudioAttributes(SPEECH).build();
    private FrameLayout root;
    private WebView web;
    private int[] bars = new int[4];
    private boolean loaded;
    private boolean darkBars;
    private boolean canGoBack;
    private Object backCallback;
    private volatile String route = "";
    private TextToSpeech voice;
    private boolean voiceReady;
    private String firstWords;

    static Intent startIntent(Context c) {
        return new Intent(c, MainActivity.class).setAction(START).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    }

    @SuppressLint("SetJavaScriptEnabled") // only the app's own files are ever loaded, and it has no internet permission
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 29) getWindow().setNavigationBarContrastEnforced(false);
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.bg));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new Bridge(), "Native");
        web.setWebViewClient(new Client());
        root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.bg));
        root.addView(web);
        root.setOnApplyWindowInsetsListener((v, in) -> onInsets(in));
        setContentView(root);
        styleBars();
        if (state == null) handle(getIntent());
        web.loadUrl("file:///android_asset/index.html");
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        handle(intent);
    }

    private void handle(Intent intent) {
        boolean fromHistory = (intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0;
        if (START.equals(intent.getAction()) && !fromHistory) {
            route = "start";
            AlarmService.stop(this);
        }
    }

    @Override protected void onResume() {
        super.onResume();
        js("App.resume()");
    }

    @Override public void onUserInteraction() {
        if (AlarmService.ringing) AlarmService.stop(this);
    }

    @Override public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        js("App.resume()");
    }

    @Override protected void onDestroy() {
        training = false;
        if (voice != null) voice.shutdown();
        if (web != null) {
            root.removeView(web);
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    private void js(String code) {
        if (loaded && web != null) web.evaluateJavascript(code, null);
    }

    /* ---- window ---- */

    /** System bars and camera cutout as {top, right, bottom, left} in pixels. */
    @SuppressWarnings("deprecation")
    static int[] bars(WindowInsets in) {
        if (Build.VERSION.SDK_INT >= 30) {
            Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            return new int[] {i.top, i.right, i.bottom, i.left};
        }
        return new int[] {in.getSystemWindowInsetTop(), in.getSystemWindowInsetRight(), in.getSystemWindowInsetBottom(), in.getSystemWindowInsetLeft()};
    }

    private WindowInsets onInsets(WindowInsets in) {
        bars = bars(in);
        int keyboard = 0;
        if (Build.VERSION.SDK_INT >= 30) {
            keyboard = in.getInsets(WindowInsets.Type.ime()).bottom;
        } else if (bars[2] > 150 * getResources().getDisplayMetrics().density) {
            keyboard = bars[2]; // older versions count the keyboard as a system bar
        }
        root.setPadding(0, 0, 0, keyboard);
        if (keyboard > 0) bars[2] = 0;
        sendInsets();
        return in;
    }

    private void sendInsets() {
        float d = getResources().getDisplayMetrics().density;
        js(String.format(Locale.US, "App.insets(%.1f,%.1f,%.1f,%.1f)", bars[0] / d, bars[1] / d, bars[2] / d, bars[3] / d));
    }

    /** Dark icons in the system bars on a light screen, light ones on a dark screen or during a workout. */
    @SuppressWarnings("deprecation")
    private void styleBars() {
        boolean night = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        boolean darkIcons = !night && !darkBars;
        if (Build.VERSION.SDK_INT >= 30) {
            int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            getWindow().getInsetsController().setSystemBarsAppearance(darkIcons ? mask : 0, mask);
        } else {
            int flags = View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION;
            if (darkIcons) flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            root.setSystemUiVisibility(flags);
        }
    }

    private void setCanGoBack(boolean on) {
        canGoBack = on;
        if (Build.VERSION.SDK_INT < 33) return;
        // Only registered while there is something to go back to, so Android can close the app itself on the first screen.
        if (on && backCallback == null) {
            OnBackInvokedCallback callback = () -> js("App.back()");
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, callback);
            backCallback = callback;
        } else if (!on && backCallback != null) {
            getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback((OnBackInvokedCallback) backCallback);
            backCallback = null;
        }
    }

    @SuppressWarnings("deprecation") // Android 12 and older
    @SuppressLint("GestureBackNavigation")
    @Override public void onBackPressed() {
        if (canGoBack) js("App.back()"); else super.onBackPressed();
    }

    private final class Client extends WebViewClient {
        @Override public void onPageFinished(WebView view, String url) {
            loaded = true;
            sendInsets();
        }

        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return true;
        }

        // Android may stop the page's process to free memory. Start over instead of crashing: nothing is lost.
        @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            loaded = false;
            root.removeView(view);
            view.destroy();
            web = null;
            recreate();
            return true;
        }
    }

    /* ---- voice ---- */

    private void speak(String text) {
        if (voice == null) {
            firstWords = text;
            voice = new TextToSpeech(this, result -> {
                voiceReady = result == TextToSpeech.SUCCESS;
                if (!voiceReady) return;
                voice.setLanguage(Locale.US);
                voice.setAudioAttributes(SPEECH);
                voice.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) { }
                    @Override public void onDone(String id) { unduck(); }
                    @Override public void onError(String id) { unduck(); }
                });
                if (firstWords != null) speak(firstWords);
            });
        } else if (voiceReady) {
            firstWords = null;
            getSystemService(AudioManager.class).requestAudioFocus(duck); // turns music down while speaking
            voice.speak(text, TextToSpeech.QUEUE_FLUSH, null, "step");
        } else {
            firstWords = text;
        }
    }

    private void unduck() {
        getSystemService(AudioManager.class).abandonAudioFocusRequest(duck);
    }

    /* ---- permissions and settings ---- */

    private void fix(String kind) {
        Uri app = Uri.parse("package:" + getPackageName());
        switch (kind) {
            case "notif":
                boolean asked = getPreferences(MODE_PRIVATE).getBoolean("asked", false);
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
                        && (!asked || shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS))) {
                    getPreferences(MODE_PRIVATE).edit().putBoolean("asked", true).apply();
                    requestPermissions(new String[] {Manifest.permission.POST_NOTIFICATIONS}, 1);
                } else {
                    open(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()));
                }
                break;
            case "exact":
                if (Build.VERSION.SDK_INT >= 31) open(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, app));
                break;
            case "fsi":
                if (Build.VERSION.SDK_INT >= 34) open(new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, app));
                break;
            case "battery":
                open(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, app));
                break;
            case "volume":
                AudioManager audio = getSystemService(AudioManager.class);
                int loud = audio.getStreamMaxVolume(AudioManager.STREAM_ALARM) * 7 / 10;
                audio.setStreamVolume(AudioManager.STREAM_ALARM, loud, AudioManager.FLAG_SHOW_UI);
                js("App.resume()");
                break;
            default:
        }
    }

    private void open(Intent settings) {
        try {
            startActivity(settings);
        } catch (ActivityNotFoundException e) {
            startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
        }
    }

    /** What app.js can call as window.Native. Runs on a background thread. */
    private final class Bridge {
        private final Context c = MainActivity.this;

        @JavascriptInterface public String load() {
            return Store.get(c).load();
        }

        /** Returns an empty text when everything is saved, otherwise the reason. */
        @JavascriptInterface public String write(String ops) {
            try {
                Store.get(c).write(ops);
                return "";
            } catch (JSONException | RuntimeException e) {
                return String.valueOf(e.getMessage());
            }
        }

        @JavascriptInterface public void setAlarms(String config) {
            Alarms.save(c, config);
            Alarms.schedule(c);
        }

        @JavascriptInterface public void setPlan(String plan) {
            Alarms.savePlan(c, plan);
        }

        @JavascriptInterface public void testAlarm() {
            Alarms.test(c);
        }

        @JavascriptInterface public String status() throws JSONException {
            boolean fullScreen = Build.VERSION.SDK_INT < 34 || getSystemService(NotificationManager.class).canUseFullScreenIntent();
            return new JSONObject()
                    .put("notif", AlarmService.allowed(c))
                    .put("exact", Alarms.canBeExact(c))
                    .put("fsi", fullScreen)
                    .put("battery", getSystemService(PowerManager.class).isIgnoringBatteryOptimizations(getPackageName()))
                    .put("volume", getSystemService(AudioManager.class).getStreamVolume(AudioManager.STREAM_ALARM))
                    .put("next", Alarms.nextTime(c))
                    .put("h24", DateFormat.is24HourFormat(c))
                    .toString();
        }

        @JavascriptInterface public String takeRoute() {
            String r = route;
            route = "";
            return r;
        }

        @JavascriptInterface public void fix(String kind) {
            runOnUiThread(() -> MainActivity.this.fix(kind));
        }

        @JavascriptInterface public void keepAwake(boolean on) {
            training = on;
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface public void darkBars(boolean on) {
            runOnUiThread(() -> {
                darkBars = on;
                styleBars();
            });
        }

        @JavascriptInterface public void canGoBack(boolean on) {
            runOnUiThread(() -> setCanGoBack(on));
        }

        @JavascriptInterface public void speak(String text) {
            runOnUiThread(() -> MainActivity.this.speak(text));
        }

        @JavascriptInterface public void hush() {
            runOnUiThread(() -> {
                firstWords = null;
                if (voiceReady) voice.stop();
                unduck();
            });
        }

        @JavascriptInterface public void buzz(int ms) {
            getSystemService(Vibrator.class).vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE));
        }
    }
}
