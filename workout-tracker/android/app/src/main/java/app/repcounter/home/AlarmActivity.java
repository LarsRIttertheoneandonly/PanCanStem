package app.repcounter.home;

import android.app.Activity;
import android.app.KeyguardManager;
import android.graphics.Insets;
import android.media.AudioManager;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.widget.TextView;
import android.window.OnBackInvokedDispatcher;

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
        getWindow().setDecorFitsSystemWindows(false);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setVolumeControlStream(AudioManager.STREAM_ALARM);
        setContentView(R.layout.alarm);
        open = this;
        String[] w = Alarms.todaysWorkout(this);
        TextView name = findViewById(R.id.name);
        TextView focus = findViewById(R.id.focus);
        name.setText(w == null ? getString(R.string.time_to_train) : w[0]);
        focus.setText(w == null ? getString(R.string.twenty) : getString(R.string.minutes_focus, w[2], w[1]));
        findViewById(R.id.start).setOnClickListener(v -> startWorkout());
        findViewById(R.id.snooze).setOnClickListener(v -> {
            Alarms.snooze(this);
            leave();
        });
        findViewById(R.id.dismiss).setOnClickListener(v -> leave());
        View root = findViewById(R.id.root);
        root.setOnApplyWindowInsetsListener((v, in) -> {
            Insets bars = MainActivity.bars(in);
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return in;
        });
        // Back must not hide a ringing alarm.
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, () -> { });
    }

    @Override protected void onResume() {
        super.onResume();
        if (!AlarmService.ringing && !unlocking) finish(); // opened from an old notification
    }

    @Override protected void onDestroy() {
        if (open == this) open = null;
        super.onDestroy();
    }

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
