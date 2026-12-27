package app.repcounter.home;

import static org.junit.Assert.assertArrayEquals;
import static org.junit.Assert.assertEquals;

import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import org.junit.Test;

public class AlarmTimesTest {
    private static final ZoneId BERLIN = ZoneId.of("Europe/Berlin");
    private static final int SIX_PM = 18 * 60;
    private static final int[] WEEKDAYS = {SIX_PM, SIX_PM, SIX_PM, SIX_PM, SIX_PM, -1, -1};

    private static String next(int[] minutes, String now, boolean skipToday) {
        long at = Alarms.next(minutes, ZonedDateTime.parse(now + "[Europe/Berlin]"), skipToday);
        return at == 0 ? "none" : Instant.ofEpochMilli(at).atZone(BERLIN).toLocalDateTime().toString();
    }

    @Test public void sameDayUntilTheMinuteHasPassed() {
        assertEquals("2026-12-28T18:00", next(WEEKDAYS, "2026-12-28T10:00:00+01:00", false));
        assertEquals("2026-12-28T18:00", next(WEEKDAYS, "2026-12-28T17:59:59+01:00", false));
        assertEquals("2026-12-29T18:00", next(WEEKDAYS, "2026-12-28T18:00:00+01:00", false));
    }

    @Test public void skipsTheWeekendAndTrainedDays() {
        assertEquals("2027-01-04T18:00", next(WEEKDAYS, "2027-01-01T18:00:01+01:00", false));
        assertEquals("2027-01-04T18:00", next(WEEKDAYS, "2027-01-02T09:00:00+01:00", false));
        assertEquals("2026-12-29T18:00", next(WEEKDAYS, "2026-12-28T10:00:00+01:00", true));
    }

    @Test public void oneDayAWeekComesBackNextWeek() {
        int[] monday = {SIX_PM, -1, -1, -1, -1, -1, -1};
        assertEquals("2027-01-04T18:00", next(monday, "2026-12-28T18:00:01+01:00", false));
        assertEquals("2027-01-04T18:00", next(monday, "2026-12-28T10:00:00+01:00", true));
        assertEquals("none", next(new int[] {-1, -1, -1, -1, -1, -1, -1}, "2026-12-28T10:00:00+01:00", false));
    }

    @Test public void staysAtSixWhenTheClocksChange() {
        int[] daily = {SIX_PM, SIX_PM, SIX_PM, SIX_PM, SIX_PM, SIX_PM, SIX_PM};
        assertEquals("2027-03-28T18:00", next(daily, "2027-03-27T18:00:01+01:00", false));
        assertEquals("2027-10-31T18:00", next(daily, "2027-10-30T18:00:01+02:00", false));
    }

    @Test public void readsWhatTheScreensSave() throws Exception {
        String days = "{\"on\":true,\"t\":\"06:45\"},{\"on\":1,\"t\":\"18:00\"},{\"on\":false,\"t\":\"18:00\"},{\"on\":0,\"t\":\"18:00\"},"
                + "{\"on\":true,\"t\":\"00:00\"},{\"on\":false,\"t\":\"18:00\"},{\"on\":true,\"t\":\"23:59\"}";
        assertArrayEquals(new int[] {405, 1080, -1, -1, 0, -1, 1439}, Alarms.parse("{\"on\":true,\"days\":[" + days + "]}"));
        assertArrayEquals(new int[] {-1, -1, -1, -1, -1, -1, -1}, Alarms.parse("{\"on\":false,\"days\":[" + days + "]}"));
    }
}
