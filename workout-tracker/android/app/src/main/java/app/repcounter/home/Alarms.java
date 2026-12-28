package app.repcounter.home;

import android.annotation.SuppressLint;
import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.UserManager;
import java.time.LocalDate;
import java.time.ZonedDateTime;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Keeps one alarm set in Android at a time: the next one. AlarmReceiver sets the one after that.
 * The times live in device protected storage, so the alarm also rings when the phone restarted overnight
 * and has not been unlocked yet.
 */
final class Alarms {
    private static final String BASE = "app.repcounter.home.";
    /** Alarm times that Android delivers to AlarmReceiver. */
    static final String FIRE = BASE + "FIRE", SNOOZED = BASE + "SNOOZED", TEST = BASE + "TEST";
    /** Signals during a walk: time to turn around, and time is up. */
    static final String TURN = BASE + "TURN", ARRIVED = BASE + "ARRIVED";
    /** Buttons on the ringing notification. */
    static final String SNOOZE = BASE + "SNOOZE", DISMISS = BASE + "DISMISS";
    static final int SNOOZE_MINUTES = 10;

    private Alarms() { }

    private static SharedPreferences prefs(Context c) {
        return c.createDeviceProtectedStorageContext().getSharedPreferences("alarm", Context.MODE_PRIVATE);
    }

    /** config: {"on":true,"days":[{"on":1,"t":"18:00"}, ... Monday to Sunday]} */
    static void save(Context c, String config) {
        prefs(c).edit().putString("config", config).apply();
    }

    /** plan: {"2026-12-28":{"name":"The Big Four","focus":"Full-body strength","mins":20}, ...} */
    static void savePlan(Context c, String plan) {
        prefs(c).edit().putString("plan", plan).apply();
    }

    /** Name, focus and minutes of today's workout, or null. */
    static String[] todaysWorkout(Context c) {
        try {
            JSONObject day = new JSONObject(prefs(c).getString("plan", "{}")).getJSONObject(LocalDate.now().toString());
            return new String[] {day.getString("name"), day.getString("focus"), String.valueOf(day.optInt("mins", 20))};
        } catch (JSONException e) {
            return null;
        }
    }

    /** Minutes after midnight for Monday to Sunday, -1 for a day without an alarm. */
    static int[] parse(String config) throws JSONException {
        JSONObject json = new JSONObject(config);
        JSONArray days = json.getJSONArray("days");
        int[] out = new int[7];
        for (int i = 0; i < 7; i++) {
            JSONObject day = days.getJSONObject(i);
            String[] t = day.getString("t").split(":");
            boolean on = json.getBoolean("on") && isOn(day.get("on"));
            out[i] = on ? Integer.parseInt(t[0]) * 60 + Integer.parseInt(t[1]) : -1;
        }
        return out;
    }

    private static boolean isOn(Object v) {
        return Boolean.TRUE.equals(v) || (v instanceof Number && ((Number) v).intValue() != 0);
    }

    /** The next alarm after now in milliseconds since 1970, or 0 if no day is switched on. */
    static long next(int[] minutes, ZonedDateTime now, boolean skipToday) {
        for (int n = skipToday ? 1 : 0; n <= 7; n++) {
            LocalDate day = now.toLocalDate().plusDays(n);
            int m = minutes[day.getDayOfWeek().getValue() - 1];
            if (m < 0) continue;
            ZonedDateTime at = day.atTime(m / 60, m % 60).atZone(now.getZone());
            if (at.isAfter(now)) return at.toInstant().toEpochMilli();
        }
        return 0;
    }

    static boolean trainedToday(Context c) {
        // Before the first unlock after a restart the log is still encrypted.
        return c.getSystemService(UserManager.class).isUserUnlocked() && Store.get(c).trainedOn(LocalDate.now().toString());
    }

    static long nextTime(Context c) {
        try {
            return next(parse(prefs(c).getString("config", "")), ZonedDateTime.now(), trainedToday(c));
        } catch (JSONException e) {
            return 0; // not set up yet
        }
    }

    /** Sets the next alarm, replacing whatever was set before. */
    static void schedule(Context c) {
        long at = nextTime(c);
        if (at > 0) set(c, FIRE, at); else cancel(c, FIRE);
    }

    /** walk: {"day":"2026-12-28","half":ms,"end":ms,"length":"45 min"}, 0 for no signal, or an empty text when nobody is walking. */
    static void saveWalk(Context c, String walk) {
        prefs(c).edit().putString("walk", walk).apply();
        if (walk.isEmpty()) c.getSystemService(NotificationManager.class).cancel(AlarmService.WALK);
        scheduleWalk(c);
    }

    private static JSONObject walk(Context c) {
        try {
            return new JSONObject(prefs(c).getString("walk", ""));
        } catch (JSONException e) {
            return new JSONObject(); // nobody is walking
        }
    }

    /** A walk keeps the alarm of its day quiet. One that was never finished does not count on the next day. */
    static boolean walking(Context c) {
        return LocalDate.now().toString().equals(walk(c).optString("day"));
    }

    /** "45 min", or null when nobody is walking. */
    static String walkLength(Context c) {
        return walk(c).optString("length", null);
    }

    static void scheduleWalk(Context c) {
        JSONObject walk = walk(c);
        signal(c, TURN, walk.optLong("half"));
        signal(c, ARRIVED, walk.optLong("end"));
    }

    @SuppressLint("MissingPermission") // USE_EXACT_ALARM, see set()
    private static void signal(Context c, String action, long at) {
        if (at <= System.currentTimeMillis()) {
            cancel(c, action);
            return;
        }
        // Also on time with the phone locked, but not shown as the phone's next alarm.
        c.getSystemService(AlarmManager.class).setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, broadcast(c, action));
    }

    static void snooze(Context c) {
        set(c, SNOOZED, System.currentTimeMillis() + SNOOZE_MINUTES * 60_000L);
    }

    static void cancelSnooze(Context c) {
        cancel(c, SNOOZED);
    }

    static void test(Context c) {
        set(c, TEST, System.currentTimeMillis() + 5_000);
    }

    @SuppressLint("MissingPermission") // USE_EXACT_ALARM, which every alarm app gets when it is installed
    private static void set(Context c, String action, long at) {
        // Like the clock app: exact, wakes the phone, and Android shows it as the next alarm.
        PendingIntent show = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        c.getSystemService(AlarmManager.class).setAlarmClock(new AlarmManager.AlarmClockInfo(at, show), broadcast(c, action));
    }

    private static void cancel(Context c, String action) {
        c.getSystemService(AlarmManager.class).cancel(broadcast(c, action));
    }

    static PendingIntent broadcast(Context c, String action) {
        return PendingIntent.getBroadcast(c, 0, new Intent(c, AlarmReceiver.class).setAction(action),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }
}
