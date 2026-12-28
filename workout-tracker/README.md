# Rep Counter

A workout app for Android (made for a Galaxy Z Fold7, works on any phone with Android 14 or newer).

- Has a guided 20-minute workout for every day: full-body strength, endurance or stretching.
  21 workouts in a three-week rotation, three levels, timer and voice.
- Knows three sets of equipment, to pick from depending on where you are: only bodyweight, kettlebell with
  pull-up bar and dip bars, or a barbell. Every workout has a version for each of them.
  With the barbell, every strength day is the golden six. Bodyweight trains the same muscle groups with planks,
  push-ups, squats and door frame rows.
- Adds walks and hikes with a backpack to the endurance days. They keep time while the phone is locked and
  tell you when to turn around.
- Shows how strength, endurance and stretching balance out week by week.
- Counts anything else you want: add your own exercises and watch your progress.
- Rings a real alarm when it is time to train, also on a locked phone and after a restart.
- Keeps the log in a database on the phone. No account, and no internet permission.

**Install:** open [`download/rep-counter.apk`](download/rep-counter.apk) on the phone.

## The week

| Mon | Tue | Wed | Thu | Fri | Sat | Sun |
| --- | --- | --- | --- | --- | --- | --- |
| Strength | Endurance, long intervals | Stretching | Strength | Endurance, short intervals | Stretching | Walk or hike |

Why this mix:

- **Strength twice.** Training every major muscle group [at least twice a week](https://acsm.org/resistance-training-guidelines-update-2026/)
  matters more than the details. With every equipment set, both days train the whole body.
- **Endurance three times.** The guideline is [75 minutes of hard or 150 minutes of moderate cardio a week](https://pubmed.ncbi.nlm.nih.gov/21694556/),
  or a mix. The walks take turns: 45 minutes with a backpack, 90 minutes, 2 hours in the hills. That is 85 minutes a week
  on average, which fills up what the two short hard sessions leave open. On any endurance day you can switch between
  a walk and 20 minutes with one tap.
- **Stretching twice.** The same guideline asks for two or more days, a minute per stretch.
  The cool-downs of the other days add to that.
- **One type per day.** In a [24-week study](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4587735/), strength and endurance on
  separate days raised endurance more than both in one session.

## The golden six

The barbell strength days are the [golden six](https://liftvault.com/programs/bodybuilding/arnold-schwarzenegger-workout-routine-golden-six/),
Arnold Schwarzenegger's full-body routine, in a version that fits into 20 minutes: three sets each, two exercises in turn.
Bodyweight follows the same three parts:

| Part | Barbell | Bodyweight |
| --- | --- | --- |
| Legs and core | Squats, sit-ups | Squats or lunges, planks |
| Chest and back | Bench presses, chin-ups | Push-ups, door frame rows |
| Shoulders and arms | Behind-the-neck presses, curls | Pike push-ups or plank shoulder taps, plank up-downs or door frame curls |

Every part has its own weight, and there are 45 seconds between the parts to change the plates. The six workouts differ in
the reps, the speed and the order. On endurance days the same lifts are done with one light weight, together with running on
the spot, burpees and mountain climbers.

Days without an alarm are optional: they never count as missed. `tests/plan.test.js` checks all of these rules, so change the plan freely.

## Where things are

| Path | What |
| --- | --- |
| `android/app/src/main/assets/plan.js` | Exercises, equipment sets, the 21 workouts in three versions, the walks and the rotation |
| `android/app/src/main/assets/app.js` | All screens |
| `android/app/src/main/java/` | The Android side: `Store` (log), `Alarms` and `AlarmReceiver` (when to ring), `AlarmService` and `AlarmActivity` (ringing, signals during a walk), `MainActivity` (shows the screens) |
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
