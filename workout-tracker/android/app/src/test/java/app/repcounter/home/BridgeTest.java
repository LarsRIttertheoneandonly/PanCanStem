package app.repcounter.home;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;
import static org.robolectric.Shadows.shadowOf;

import android.app.Activity;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import java.lang.reflect.Method;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;

/** The screens (app.js) and the Android side must agree on the names of what they call. */
@RunWith(RobolectricTestRunner.class)
public class BridgeTest {
    private static String read(String file) throws Exception {
        return new String(Files.readAllBytes(Paths.get("src/main", file)), "UTF-8");
    }

    private static Set<String> all(String regex, String text) {
        Set<String> found = new TreeSet<>();
        for (Matcher m = Pattern.compile(regex).matcher(text); m.find(); ) found.add(m.group(1));
        return found;
    }

    @Test public void androidHasEverythingTheScreensCall() throws Exception {
        Activity app = Robolectric.setupActivity(MainActivity.class);
        WebView web = (WebView) ((ViewGroup) ((ViewGroup) app.findViewById(android.R.id.content)).getChildAt(0)).getChildAt(0);
        assertEquals("file:///android_asset/index.html", shadowOf(web).getLastLoadedUrl());
        Set<String> offered = new TreeSet<>();
        for (Method m : shadowOf(web).getJavascriptInterface("Native").getClass().getMethods()) {
            if (m.isAnnotationPresent(JavascriptInterface.class)) offered.add(m.getName());
        }
        assertEquals(offered, all("\\bN\\.(\\w+)\\(", read("assets/app.js")));
    }

    @Test public void screensHaveEverythingAndroidCalls() throws Exception {
        String js = read("assets/app.js");
        Set<String> called = all("\\bApp\\.(\\w+)\\(", read("java/app/repcounter/home/MainActivity.java"));
        assertEquals("[back, insets, resume]", called.toString());
        String app = js.substring(js.indexOf("window.App = {"));
        for (String name : called) assertTrue(name, app.contains("\n  " + name + "("));
    }
}
