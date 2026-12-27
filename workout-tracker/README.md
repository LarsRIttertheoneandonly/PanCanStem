# Rep Counter

A workout app for Android (made for a Galaxy Z Fold7, works on any phone with Android 14 or newer).

- Suggests a different guided 20-minute workout every weekday, with a kettlebell, a pull-up bar and dip bars.
  15 workouts in a three-week rotation, three levels, timer and voice.
- Counts anything else you want: add your own exercises and watch your progress.
- Rings a real alarm when it is time to train, also on a locked phone and after a restart.
- Keeps the log in a database on the phone. No account, and no internet permission.

**Install:** open [`download/rep-counter.apk`](download/rep-counter.apk) on the phone.

## Where things are

| Path | What |
| --- | --- |
| `android/app/src/main/assets/plan.js` | Exercises, the 15 workouts and the rotation |
| `android/app/src/main/assets/app.js` | All screens |
| `android/app/src/main/java/` | The Android side: `Store` (log), `Alarms` and `AlarmReceiver` (when to ring), `AlarmService` and `AlarmActivity` (ringing), `MainActivity` (shows the screens) |
| `tests/` | Tests for the workouts and the screens |
| `android/app/src/test/` | Tests for the log and the alarms |

## Change something

1. Edit, then run `node --test tests/*.test.js` (needs Playwright with Chromium).
2. Raise `versionCode` in `android/app/build.gradle`.
3. Build with JDK 21 and the Android SDK (`platforms;android-36`, `build-tools;36.0.0`):

   ```
   cd android
   REP_COUNTER_KEY=<password> ./gradlew testReleaseUnitTest lintRelease assembleRelease
   cp app/build/outputs/apk/release/app-release.apk ../download/rep-counter.apk
   ```

Install the new file over the old one and the log stays. This only works when the update is signed with
the same key, `android/signing/rep-counter.p12`. That file is encrypted and its password is not in this repository.
Without the password, a new version can only be installed after removing the old one, and that deletes the log.
