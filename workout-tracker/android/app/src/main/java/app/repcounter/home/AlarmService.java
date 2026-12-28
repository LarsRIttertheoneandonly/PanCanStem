package app.repcounter.home;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.drawable.Icon;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.VibrationAttributes;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.provider.Settings;
import android.util.Log;
import java.io.IOException;

/** Rings: sound on the alarm volume, vibration, and a notification that opens AlarmActivity on a locked phone. */
public final class AlarmService extends Service {
    private static final int RINGING = 1, MISSED = 2;
    static final int WALK = 3;
    private static final String CHANNEL = "alarm", CHANNEL_MISSED = "missed", CHANNEL_WALK = "walk";
    private static final long RING_MS = 3 * 60_000;
    private static final AudioAttributes ALARM = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();

    static volatile boolean ringing;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final AudioFocusRequest focus =
            new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT).setAudioAttributes(ALARM).build();
    private MediaPlayer player;
    private PowerManager.WakeLock wake;

    static void start(Context c) {
        // The phone could fall asleep again before the service runs.
        wakeLock(c).acquire(10_000);
        try {
            c.startForegroundService(new Intent(c, AlarmService.class));
        } catch (IllegalStateException e) {
            // Android starts services for alarms like this one. If a phone still refuses, a notification beats silence.
            Log.w("RepCounter", "Alarm service refused", e);
            c.getSystemService(NotificationManager.class).notify(RINGING, notification(c, false));
        }
    }

    private static PowerManager.WakeLock wakeLock(Context c) {
        return c.getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "RepCounter:alarm");
    }

    static void stop(Context c) {
        c.stopService(new Intent(c, AlarmService.class));
        c.getSystemService(NotificationManager.class).cancel(RINGING);
    }

    @Override public int onStartCommand(Intent intent, int flags, int id) {
        startForeground(RINGING, notification(this, true), ServiceInfo.FOREGROUND_SERVICE_TYPE_SYSTEM_EXEMPTED);
        getSystemService(NotificationManager.class).cancel(MISSED);
        Alarms.cancelSnooze(this);
        if (!ringing) {
            ringing = true;
            wake = wakeLock(this);
            wake.acquire(RING_MS + 10_000);
            ring();
        }
        handler.removeCallbacksAndMessages(null);
        handler.postDelayed(this::giveUp, RING_MS);
        return START_NOT_STICKY;
    }

    private void ring() {
        AudioManager audio = getSystemService(AudioManager.class);
        int mode = audio.getMode();
        boolean inCall = mode == AudioManager.MODE_IN_CALL || mode == AudioManager.MODE_IN_COMMUNICATION;
        if (!inCall) {
            audio.requestAudioFocus(focus);
            // The alarm sound chosen in the phone's settings, or the app's own if that one cannot be played.
            play(Settings.System.DEFAULT_ALARM_ALERT_URI, Uri.parse("android.resource://" + getPackageName() + "/" + R.raw.alarm));
        }
        vibrator(this).vibrate(VibrationEffect.createWaveform(new long[] {0, 700, 500}, 0),
                VibrationAttributes.createForUsage(VibrationAttributes.USAGE_ALARM));
    }

    private void play(Uri sound, Uri otherwise) {
        player = new MediaPlayer();
        player.setAudioAttributes(ALARM);
        player.setLooping(true);
        player.setOnPreparedListener(MediaPlayer::start);
        player.setOnErrorListener((p, what, extra) -> {
            playInstead(otherwise);
            return true;
        });
        try {
            player.setDataSource(this, sound);
            player.prepareAsync(); // a slow sound must not hold up the screen
        } catch (IOException | RuntimeException e) {
            playInstead(otherwise);
        }
    }

    private void playInstead(Uri sound) {
        Log.w("RepCounter", "Cannot play the alarm sound");
        player.release();
        player = null;
        if (sound != null) play(sound, null);
    }

    /** Nobody answered: go quiet and leave a normal notification. */
    private void giveUp() {
        String[] w = Alarms.todaysWorkout(this);
        getSystemService(NotificationManager.class).notify(MISSED, new Notification.Builder(this, CHANNEL_MISSED)
                .setSmallIcon(R.drawable.ic_stat)
                .setColor(getColor(R.color.work))
                .setContentTitle(getString(R.string.missed))
                .setContentText(w == null ? getString(R.string.missed_any) : getString(R.string.missed_text, w[0], w[2]))
                .setContentIntent(open(this))
                .setAutoCancel(true)
                .build());
        stopSelf();
    }

    /** Halfway through a walk and at its end. A normal notification with sound, nothing that has to be switched off. */
    static void signal(Context c, boolean half) {
        String length = Alarms.walkLength(c);
        if (length == null) return;
        channels(c);
        c.getSystemService(NotificationManager.class).notify(WALK, new Notification.Builder(c, CHANNEL_WALK)
                .setSmallIcon(R.drawable.ic_stat)
                .setColor(c.getColor(R.color.work))
                .setContentTitle(half ? c.getString(R.string.turn) : c.getString(R.string.arrived, length))
                .setContentText(half ? c.getString(R.string.turn_text, length) : c.getString(R.string.arrived_text))
                .setCategory(Notification.CATEGORY_REMINDER)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setContentIntent(open(c))
                .setAutoCancel(true)
                .build());
    }

    private static PendingIntent open(Context c) {
        return PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
    }

    @Override public void onDestroy() {
        ringing = false;
        handler.removeCallbacksAndMessages(null);
        if (player != null) player.release();
        vibrator(this).cancel();
        getSystemService(AudioManager.class).abandonAudioFocusRequest(focus);
        if (wake != null && wake.isHeld()) wake.release();
        AlarmActivity.close();
    }

    static Vibrator vibrator(Context c) {
        return c.getSystemService(VibratorManager.class).getDefaultVibrator();
    }

    @Override public IBinder onBind(Intent intent) {
        return null;
    }

    private static void channels(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        NotificationChannel alarm = new NotificationChannel(CHANNEL, c.getString(R.string.channel_alarm), NotificationManager.IMPORTANCE_HIGH);
        alarm.setSound(null, null); // the service plays the sound itself, on the alarm volume
        alarm.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(alarm);
        NotificationChannel walk = new NotificationChannel(CHANNEL_WALK, c.getString(R.string.channel_walk), NotificationManager.IMPORTANCE_HIGH);
        walk.setVibrationPattern(new long[] {0, 600, 300, 600, 300, 600}); // long enough to notice in a pocket
        nm.createNotificationChannel(walk);
        nm.createNotificationChannel(new NotificationChannel(CHANNEL_MISSED, c.getString(R.string.channel_missed), NotificationManager.IMPORTANCE_LOW));
    }

    static boolean allowed(Context c) {
        channels(c);
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        return nm.areNotificationsEnabled() && nm.getNotificationChannel(CHANNEL).getImportance() >= NotificationManager.IMPORTANCE_HIGH;
    }

    private static Notification notification(Context c, boolean ringing) {
        channels(c);
        String[] w = Alarms.todaysWorkout(c);
        PendingIntent screen = PendingIntent.getActivity(c, 0,
                new Intent(c, AlarmActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_USER_ACTION),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent start = PendingIntent.getActivity(c, 1, MainActivity.startIntent(c), PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = new Notification.Builder(c, CHANNEL)
                .setSmallIcon(R.drawable.ic_stat)
                .setColor(c.getColor(R.color.work))
                .setContentTitle(w == null ? c.getString(R.string.time_to_train) : c.getString(R.string.time_to_train_name, w[0]))
                .setContentText(w == null ? c.getString(R.string.twenty) : c.getString(R.string.minutes_focus, w[2], w[1]))
                .setCategory(Notification.CATEGORY_ALARM)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setOngoing(true)
                .setDeleteIntent(Alarms.broadcast(c, Alarms.DISMISS)) // Android 14 and newer let you swipe it away
                .setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE)
                .setContentIntent(ringing ? screen : start)
                .addAction(action(c, R.string.start_short, start))
                .addAction(action(c, R.string.snooze_short, Alarms.broadcast(c, Alarms.SNOOZE)))
                .addAction(action(c, R.string.not_now, Alarms.broadcast(c, Alarms.DISMISS)));
        if (ringing) b.setFullScreenIntent(screen, true);
        return b.build();
    }

    private static Notification.Action action(Context c, int text, PendingIntent does) {
        return new Notification.Action.Builder((Icon) null, c.getString(text), does).build();
    }
}
