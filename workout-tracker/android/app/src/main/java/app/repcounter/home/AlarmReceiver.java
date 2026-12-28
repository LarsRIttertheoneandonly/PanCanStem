package app.repcounter.home;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Woken by Android when an alarm is due, after a restart, and when the clock or time zone changes. */
public final class AlarmReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent intent) {
        String action = String.valueOf(intent.getAction());
        switch (action) {
            case Alarms.TEST:
                AlarmService.start(c);
                break;
            case Alarms.FIRE:
            case Alarms.SNOOZED:
                Alarms.schedule(c);
                if (!MainActivity.training && !Alarms.walking(c) && !Alarms.trainedToday(c)) AlarmService.start(c);
                break;
            case Alarms.TURN:
            case Alarms.ARRIVED:
                AlarmService.signal(c, action.equals(Alarms.TURN));
                break;
            case Alarms.SNOOZE:
                AlarmService.stop(c);
                Alarms.snooze(c);
                break;
            case Alarms.DISMISS:
                AlarmService.stop(c);
                break;
            default:
                // Restart, app update, new time or time zone: Android may have dropped the alarms.
                Alarms.schedule(c);
                Alarms.scheduleWalk(c);
        }
    }
}
