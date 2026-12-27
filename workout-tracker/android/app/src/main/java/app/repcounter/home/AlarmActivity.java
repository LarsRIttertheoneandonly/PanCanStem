package app.repcounter.home;

import android.app.Activity;
import android.app.KeyguardManager;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.widget.TextView;

/** The ringing screen. Shows on top of the lock screen. */
public final class AlarmActivity extends Activity {
    private static AlarmActivity open;
    private boolean unlocking;

    /** The alarm stopped, for example from its notification. */
    static void close() {
        if (open != null && !open.unlocking) open.finish();
    }

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (Build.VERSION.SDK_INT < 27) {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setContentView(R.layout.alarm);
        open = this;
        String[] w = Alarms.todaysWorkout(this);
        TextView name = findViewById(R.id.name);
        TextView focus = findViewById(R.id.focus);
        name.setText(w == null ? getString(R.string.time_to_train) : w[0]);
        focus.setText(w == null ? getString(R.string.twenty) : getString(R.string.twenty_focus, w[1]));
        findViewById(R.id.start).setOnClickListener(v -> startWorkout());
        findViewById(R.id.snooze).setOnClickListener(v -> {
            Alarms.snooze(this);
            leave();
        });
        findViewById(R.id.dismiss).setOnClickListener(v -> leave());
        View root = findViewById(R.id.root);
        root.setOnApplyWindowInsetsListener((v, in) -> {
            int[] bars = MainActivity.bars(in);
            v.setPadding(bars[3], bars[0], bars[1], bars[2]);
            return in;
        });
        if (Build.VERSION.SDK_INT >= 33) {
            // Back must not hide a ringing alarm.
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, () -> { });
        }
    }

    @Override protected void onResume() {
        super.onResume();
        if (!AlarmService.ringing && !unlocking) finish(); // opened from an old notification
    }

    @Override protected void onDestroy() {
        if (open == this) open = null;
        super.onDestroy();
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() { }

    private void leave() {
        AlarmService.stop(this);
        finish();
    }

    private void startWorkout() {
        unlocking = true;
        AlarmService.stop(this);
        getSystemService(KeyguardManager.class).requestDismissKeyguard(this, new KeyguardManager.KeyguardDismissCallback() {
            @Override public void onDismissSucceeded() {
                go();
            }

            @Override public void onDismissError() { // the phone was not locked
                go();
            }

            private void go() {
                startActivity(MainActivity.startIntent(AlarmActivity.this));
                finish();
            }
        });
    }
}
