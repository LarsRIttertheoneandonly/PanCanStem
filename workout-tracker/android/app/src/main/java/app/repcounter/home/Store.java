package app.repcounter.home;

import android.annotation.SuppressLint;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteDatabaseCorruptException;
import android.database.sqlite.SQLiteOpenHelper;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The permanent log. One table of small JSON documents: exercise, entry (a logged set), session (a finished
 * workout) and kv (settings). app.js decides what is inside a document, so new features never need a
 * database migration that could go wrong.
 */
final class Store extends SQLiteOpenHelper {
    private static final String FILE = "log.db";
    private static final List<String> TYPES = Arrays.asList("exercise", "entry", "session", "kv");
    private static final long DAY = 24 * 60 * 60 * 1000L;
    @SuppressLint("StaticFieldLeak") // holds the application context, which lives as long as the app
    private static Store instance;

    private final Context context;

    static synchronized Store get(Context c) {
        if (instance == null) instance = new Store(c.getApplicationContext());
        return instance;
    }

    private Store(Context c) {
        // Android would delete a damaged database. Put yesterday's copy back instead.
        super(c, FILE, null, 1, db -> restore(c, db));
        context = c;
        // Plain journal: every commit is on disk before write() returns, and the log is one single file.
        setWriteAheadLoggingEnabled(false);
    }

    @Override public void onCreate(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE doc (t TEXT NOT NULL, id TEXT NOT NULL, json TEXT NOT NULL, PRIMARY KEY (t, id))");
    }

    @Override public void onUpgrade(SQLiteDatabase db, int from, int to) { }

    /** Everything, as {"exercise":[...],"entry":[...],...}. */
    synchronized String load() {
        try {
            String all = read();
            keepCopy();
            return all;
        } catch (SQLiteDatabaseCorruptException e) {
            return read(); // restore() has put the copy in place by now
        }
    }

    private String read() {
        Map<String, StringBuilder> groups = new LinkedHashMap<>();
        try (Cursor c = getWritableDatabase().rawQuery("SELECT t, json FROM doc", null)) {
            while (c.moveToNext()) {
                StringBuilder group = groups.get(c.getString(0));
                if (group == null) groups.put(c.getString(0), group = new StringBuilder());
                else group.append(',');
                group.append(c.getString(1));
            }
        }
        StringBuilder out = new StringBuilder("{");
        for (Map.Entry<String, StringBuilder> g : groups.entrySet()) {
            if (out.length() > 1) out.append(',');
            out.append('"').append(g.getKey()).append("\":[").append(g.getValue()).append(']');
        }
        return out.append('}').toString();
    }

    /** Applies a list of {t, id, doc} and {t, id, del} in one transaction: all of it or nothing. */
    synchronized void write(String ops) throws JSONException {
        JSONArray list = new JSONArray(ops);
        SQLiteDatabase db = getWritableDatabase();
        db.beginTransaction();
        try {
            for (int i = 0; i < list.length(); i++) {
                JSONObject op = list.getJSONObject(i);
                String type = op.getString("t");
                String id = op.getString("id");
                if (!TYPES.contains(type)) throw new JSONException("unknown type " + type);
                if (op.has("del")) {
                    db.delete("doc", "t = ? AND id = ?", new String[] {type, id});
                } else {
                    db.execSQL("INSERT OR REPLACE INTO doc (t, id, json) VALUES (?, ?, ?)",
                            new Object[] {type, id, op.getJSONObject("doc").toString()});
                }
            }
            db.setTransactionSuccessful();
        } finally {
            db.endTransaction();
        }
    }

    /** Is there a finished workout on this day (2026-12-28)? Session ids start with their day. */
    synchronized boolean trainedOn(String day) {
        try (Cursor c = getReadableDatabase().rawQuery(
                "SELECT 1 FROM doc WHERE t = 'session' AND id LIKE ? LIMIT 1", new String[] {day + ":%"})) {
            return c.moveToFirst();
        }
    }

    /** Once a day, keeps a second copy of the log that was just read without errors. */
    private void keepCopy() {
        File log = context.getDatabasePath(FILE);
        File copy = copyOf(log);
        if (copy.exists() && System.currentTimeMillis() - copy.lastModified() < DAY) return;
        File fresh = new File(log.getPath() + ".new");
        try {
            Files.copy(log.toPath(), fresh.toPath(), StandardCopyOption.REPLACE_EXISTING);
            Files.move(fresh.toPath(), copy.toPath(), StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            android.util.Log.w("RepCounter", "No copy of the log today", e);
        }
    }

    private static File copyOf(File log) {
        return new File(log.getPath() + ".copy");
    }

    private static void restore(Context c, SQLiteDatabase db) {
        File log = c.getDatabasePath(FILE);
        try {
            if (db.isOpen()) db.close(); // it is not open yet when Android finds the damage while opening it
            Files.move(log.toPath(), new File(log.getPath() + ".damaged").toPath(), StandardCopyOption.REPLACE_EXISTING);
            Files.deleteIfExists(new File(log.getPath() + "-journal").toPath());
            if (copyOf(log).exists()) Files.copy(copyOf(log).toPath(), log.toPath());
        } catch (IOException e) {
            android.util.Log.e("RepCounter", "Could not restore the log", e);
        }
    }
}
