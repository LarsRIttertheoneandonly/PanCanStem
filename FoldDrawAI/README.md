# FoldDraw AI v2

Drawing app with an AI studio, laid out for the Samsung Galaxy Z Fold 7. It is a small Kotlin app around one
self-contained page (`app/src/main/assets/index.html`). Nothing is loaded from a CDN. The only server it contacts is
Google's Gemini API, with your own key.

## Build

Needs JDK 17 or newer and Android SDK platform 36 (`ANDROID_HOME` set, or `sdk.dir` in `local.properties`).

    ./gradlew assembleDebug

The APK is written to `app/build/outputs/apk/debug/app-debug.apk`.

**Signing key.** Android installs an update over an existing app only if both are signed with the same key. The key is
`app/folddraw.keystore`. It is left out of Git on purpose, so keep a private copy. Without it the build still works, but
the old app must be uninstalled first, which deletes its session batch and drawing.

## Where things are

| File | What it does |
| --- | --- |
| `assets/index.html` | The whole interface: drawing engine, AI studio, session batch, settings |
| `MainActivity.kt` | Full-screen WebView, photo picker, Back button, `AndroidApp` bridge |
| `ImageSaver.kt` | Saves to `Pictures/AI generations` through MediaStore |
| `PhotoImporter.kt` | Converts HEIC and very large photos so that the page can show them |

## Good to know

- The canvas is always 1200 x 1600 pixels, so folding only changes how large it is shown.
- Grid lines are a guide. They are not saved or sent to Gemini.
- Gemini is called with the chosen model first. Only if Google says that a model does not exist is the next one tried:
  `gemini-3.1-flash-image`, then `gemini-3.1-flash-image-preview`. A custom model is used on its own.
- The first working version is the commit that added this folder. In the source ZIP it is tagged `v2-baseline`.
