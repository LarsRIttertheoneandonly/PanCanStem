# Rep Counter

A workout app for Android (made for a Galaxy Z Fold7, works on any phone with Android 14 or newer).

- Has a guided 20-minute workout for every day, with a kettlebell, a pull-up bar and dip bars: full-body strength,
  endurance or stretching. 21 workouts in a three-week rotation, three levels, timer and voice.
- Shows how strength, endurance and stretching balance out week by week.
- Counts anything else you want: add your own exercises and watch your progress.
- Rings a real alarm when it is time to train, also on a locked phone and after a restart.
- Keeps the log in a database on the phone. No account, and no internet permission.

**Install:** open [`download/rep-counter.apk`](download/rep-counter.apk) on the phone.

## The week

| Mon | Tue | Wed | Thu | Fri | Sat | Sun |
| --- | --- | --- | --- | --- | --- | --- |
| Strength | Endurance, long intervals | Stretching | Strength | Endurance, short intervals | Stretching | Endurance, steady |

Why this mix:

- **Strength twice.** Training every major muscle group [at least twice a week](https://acsm.org/resistance-training-guidelines-update-2026/)
  matters more than the details. Both days train pull, push, knee and hip, together 8 or more sets each.
- **Endurance three times.** The guideline for hard cardio is [20 minutes or more on three days](https://pubmed.ncbi.nlm.nih.gov/21694556/),
  75 minutes a week. Three sessions with warm-up are a little less, so walking or cycling on top helps.
- **Stretching twice.** The same guideline asks for two or more days, a minute per stretch.
  The cool-downs of the other days add to that.
- **One type per day.** In a [24-week study](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4587735/), strength and endurance on
  separate days raised endurance more than both in one session.

Days without an alarm are optional: they never count as missed. `tests/plan.test.js` checks all of these rules, so change the plan freely.

## Where things are

| Path | What |
| --- | --- |
| `android/app/src/main/assets/plan.js` | Exercises, the 21 workouts and the rotation |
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
