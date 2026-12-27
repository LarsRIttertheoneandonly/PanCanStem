package app.repcounter.home;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.robolectric.Shadows.shadowOf;

import android.app.AlarmManager;
import android.app.Application;
import android.app.Notification;
import android.content.Context;
import android.content.Intent;
import android.widget.TextView;
import java.time.LocalDate;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.android.controller.ServiceController;
import org.robolectric.shadows.ShadowAlarmManager;
import org.robolectric.util.ReflectionHelpers;

@RunWith(RobolectricTestRunner.class)
public class AlarmFlowTest {
    private final Application c = RuntimeEnvironment.getApplication();
    private final ShadowAlarmManager alarms = shadowOf((AlarmManager) c.getSystemService(Context.ALARM_SERVICE));

    @Before public void everyDayAtNoon() {
        StringBuilder days = new StringBuilder();
        for (int i = 0; i < 7; i++) days.append(i > 0 ? "," : "").append("{\"on\":true,\"t\":\"12:00\"}");
        Alarms.save(c, "{\"on\":true,\"days\":[" + days + "]}");
        Alarms.savePlan(c, "{\"" + LocalDate.now() + "\":{\"name\":\"Pull and Swing\",\"focus\":\"Back and hips\"}}");
    }

    @After public void cleanUp() {
        MainActivity.training = false;
        AlarmService.ringing = false;
        Store.get(c).close();
        ReflectionHelpers.setStaticField(Store.class, "instance", null);
    }

    private void receive(String action) {
        new AlarmReceiver().onReceive(c, new Intent(action));
    }

    @Test public void readsWhatTheScreensSave() throws Exception {
        String days = "{\"on\":true,\"t\":\"06:45\"},{\"on\":1,\"t\":\"18:00\"},{\"on\":false,\"t\":\"18:00\"},{\"on\":0,\"t\":\"18:00\"},"
                + "{\"on\":true,\"t\":\"00:00\"},{\"on\":false,\"t\":\"18:00\"},{\"on\":true,\"t\":\"23:59\"}";
        assertArrayEquals(new int[] {405, 1080, -1, -1, 0, -1, 1439}, Alarms.parse("{\"on\":true,\"days\":[" + days + "]}"));
        assertArrayEquals(new int[] {-1, -1, -1, -1, -1, -1, -1}, Alarms.parse("{\"on\":false,\"days\":[" + days + "]}"));
    }

    @Test public void restartSetsTheAlarmAgain() {
        assertNull(alarms.peekNextScheduledAlarm());
        receive(Intent.ACTION_BOOT_COMPLETED);
        assertEquals(1, alarms.getScheduledAlarms().size());
        assertNotNull("set like a clock alarm", alarms.peekNextScheduledAlarm().getAlarmClockInfo());
        receive(Intent.ACTION_TIMEZONE_CHANGED);
        assertEquals("still only one", 1, alarms.getScheduledAlarms().size());
    }

    @Test public void dueAlarmRingsAndSetsTheNextOne() {
        receive(Alarms.FIRE);
        assertEquals(AlarmService.class.getName(), shadowOf(c).getNextStartedService().getComponent().getClassName());
        assertEquals(1, alarms.getScheduledAlarms().size());
    }

    @Test public void staysQuietAfterOrDuringAWorkout() throws Exception {
        MainActivity.training = true;
        receive(Alarms.FIRE);
        assertNull(shadowOf(c).getNextStartedService());
        MainActivity.training = false;
        long before = Alarms.nextTime(c);
        Store.get(c).write("[{\"t\":\"session\",\"id\":\"" + LocalDate.now() + ":x\",\"doc\":{}}]");
        receive(Alarms.FIRE);
        assertNull(shadowOf(c).getNextStartedService());
        assertTrue("the next alarm is never today", Alarms.nextTime(c) >= before);
        assertEquals("but it is still set for another day", 1, alarms.getScheduledAlarms().size());
    }

    @Test public void snoozeSetsASecondAlarm() {
        Alarms.schedule(c);
        receive(Alarms.SNOOZE);
        assertEquals(2, alarms.getScheduledAlarms().size());
        long in = alarms.getScheduledAlarms().stream().mapToLong(a -> a.getTriggerAtMs() - System.currentTimeMillis()).min().getAsLong();
        assertTrue("about ten minutes: " + in, in > 9 * 60_000 && in <= 10 * 60_000);
    }

    @Test public void ringingNotificationNamesTheWorkoutAndOpensOverTheLockScreen() {
        ServiceController<AlarmService> s = Robolectric.buildService(AlarmService.class).create().startCommand(0, 1);
        assertTrue(AlarmService.ringing);
        Notification n = shadowOf(s.get()).getLastForegroundNotification();
        assertEquals("Time to train: Pull and Swing", n.extras.getString(Notification.EXTRA_TITLE));
        assertNotNull(n.fullScreenIntent);
        assertEquals(3, n.actions.length);

        AlarmActivity screen = Robolectric.setupActivity(AlarmActivity.class);
        assertEquals("Pull and Swing", ((TextView) screen.findViewById(R.id.name)).getText().toString());
        screen.findViewById(R.id.snooze).performClick();
        assertTrue(screen.isFinishing());
        assertEquals("snoozed", 1, alarms.getScheduledAlarms().size());
        s.destroy();
        assertTrue(!AlarmService.ringing);
    }
}
