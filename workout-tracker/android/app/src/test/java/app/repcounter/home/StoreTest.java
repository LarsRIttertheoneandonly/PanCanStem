package app.repcounter.home;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertThrows;
import static org.junit.Assert.assertTrue;

import android.content.Context;
import java.io.File;
import java.nio.file.Files;
import org.json.JSONException;
import org.json.JSONObject;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.util.ReflectionHelpers;

@RunWith(RobolectricTestRunner.class)
public class StoreTest {
    private final Context c = RuntimeEnvironment.getApplication();

    private static String entry(String id, int n) {
        return "{\"t\":\"entry\",\"id\":\"" + id + "\",\"doc\":{\"id\":\"" + id + "\",\"n\":" + n + ",\"ts\":1798448400000}}";
    }

    /** Like the app being closed and opened again. */
    private void restart() {
        Store.get(c).close();
        ReflectionHelpers.setStaticField(Store.class, "instance", null);
    }

    @Before @After public void fresh() {
        restart();
    }

    @Test public void keepsEverythingOverARestart() throws Exception {
        assertEquals("{}", Store.get(c).load());
        Store.get(c).write("[" + entry("a", 5) + "," + entry("b", 7) + ",{\"t\":\"kv\",\"id\":\"kg\",\"doc\":{\"id\":\"kg\",\"v\":16}}]");
        Store.get(c).write("[" + entry("a", 6) + ",{\"t\":\"entry\",\"id\":\"b\",\"del\":1}]");
        restart();
        JSONObject all = new JSONObject(Store.get(c).load());
        assertEquals(1, all.getJSONArray("entry").length());
        assertEquals(6, all.getJSONArray("entry").getJSONObject(0).getInt("n"));
        assertEquals(1798448400000L, all.getJSONArray("entry").getJSONObject(0).getLong("ts"));
        assertEquals(16, all.getJSONArray("kv").getJSONObject(0).getInt("v"));
    }

    @Test public void savesAllOrNothing() {
        assertThrows(JSONException.class, () -> Store.get(c).write("[" + entry("a", 5) + ",{\"t\":\"oops\",\"id\":\"x\",\"doc\":{}}]"));
        assertThrows(JSONException.class, () -> Store.get(c).write("[" + entry("a", 5) + ",{\"t\":\"entry\",\"id\":\"b\",\"doc\":\"not an object\"}]"));
        assertEquals("{}", Store.get(c).load());
    }

    @Test public void namesWithQuotesAndEmojiSurvive() throws Exception {
        JSONObject doc = new JSONObject().put("id", "x").put("name", "Farmer's \"walk\" \\ 💪 '); DROP TABLE doc;--");
        Store.get(c).write("[" + new JSONObject().put("t", "exercise").put("id", "x").put("doc", doc) + "]");
        restart();
        assertEquals(doc.getString("name"), new JSONObject(Store.get(c).load()).getJSONArray("exercise").getJSONObject(0).getString("name"));
    }

    @Test public void knowsTrainedDays() throws Exception {
        Store.get(c).write("[{\"t\":\"session\",\"id\":\"2026-12-28:abc\",\"doc\":{}}]");
        assertTrue(Store.get(c).trainedOn("2026-12-28"));
        assertFalse(Store.get(c).trainedOn("2026-12-29"));
    }

    @Test public void aDamagedLogComesBackFromTheCopy() throws Exception {
        Store.get(c).write("[" + entry("a", 5) + "]");
        restart();
        Store.get(c).load(); // makes the daily copy
        restart();
        File log = c.getDatabasePath("log.db");
        byte[] good = Files.readAllBytes(log.toPath());
        for (int from : new int[] {0, 4096}) { // the whole file, then only what comes after its first page
            byte[] bad = good.clone();
            for (int i = from; i < bad.length; i++) bad[i] = (byte) (i * 31);
            Files.write(log.toPath(), bad);
            assertEquals(5, new JSONObject(Store.get(c).load()).getJSONArray("entry").getJSONObject(0).getInt("n"));
            Store.get(c).write("[" + entry("b", 8) + "]");
            restart();
            assertEquals(2, new JSONObject(Store.get(c).load()).getJSONArray("entry").length());
            restart();
        }
    }

    @Test public void aDamagedLogWithoutACopyStartsEmptyInsteadOfCrashing() throws Exception {
        Store.get(c).write("[" + entry("a", 5) + "]");
        restart();
        Files.write(c.getDatabasePath("log.db").toPath(), new byte[9000]);
        assertEquals("{}", Store.get(c).load());
        Store.get(c).write("[" + entry("b", 8) + "]");
        assertEquals(1, new JSONObject(Store.get(c).load()).getJSONArray("entry").length());
    }
}
