# notes — Capture · Spark · Share

A personal, Android-first, on-device notes app. Three verbs, nothing else:

- **Capture** — get an idea out of your head with zero friction, typed or spoken, from anywhere on the phone (floating overlay bubble).
- **Spark** — see your own notes arranged in space so unexpected adjacencies surface new ideas (semantic canvas).
- **Share** — push a single note out to a Google Doc / export it.

It is deliberately **not** a knowledge base, search engine, task manager, or
"chat with my notes." Retrieval lives elsewhere (NotebookLM). This app is the
front of the funnel only. See [`BUILD_ORDER.md`](./BUILD_ORDER.md) for the
sequenced plan and [`DECISIONS.md`](./DECISIONS.md) for the open model choices.

---

## ⚠️ This is a scaffold, and it lives in the wrong repo

This directory was scaffolded inside `silly-little-games` (a vanilla-web-games
repo) only because that was the repo available at build time. **It is meant to
be extracted into its own repository.** Nothing here interacts with the games
site, the publish workflow, or `games.json`.

To extract:

```bash
# from a fresh checkout
git subtree split --prefix=notes-app -b notes-app-extracted
# then push that branch to a new, dedicated repo and `react-native init` around it
```

This scaffold contains the **custom** source — the parts that are specific to
this app and that you can't get from `npx react-native init`:

- the full TypeScript app under `src/` (screens, DB layer, native bridges, spark math)
- the three native Kotlin modules under `android/` (overlay bubble, recording
  foreground service, on-device ML inference) — the three things RN can't own
- a CI workflow template under `ci/` that builds a downloadable APK and attaches
  it to a GitHub Release ("click a link and download it")

It intentionally does **not** include the auto-generated RN/Gradle boilerplate
(`android/build.gradle`, `gradlew`, `Podfile`, `MainActivity`, etc.). Generate
that once with the RN CLI, then drop these files in. See **Setup** below.

---

## Setup (turning this scaffold into a runnable app)

```bash
# 1. Scaffold a fresh RN app in a temp dir to get the Gradle/Android boilerplate
npx @react-native-community/cli init notes --version latest

# 2. Copy this scaffold's source over the generated app
cp -r notes-app/src        notes/src
cp -r notes-app/index.js   notes/index.js
cp    notes-app/package.json notes/package.json   # then re-run `npm install`

# 3. Copy the custom native modules into the generated android project
cp -r notes-app/android/app/src/main/java/com/notesapp \
      notes/android/app/src/main/java/com/notesapp
# merge notes-app/android/app/src/main/AndroidManifest.partial.xml into the
# generated AndroidManifest.xml (permissions + service declarations)

# 4. Register the native package in MainApplication.kt:
#      packages.add(NotesPackage())

# 5. Run
cd notes && npm install && npx react-native run-android
```

## Native permissions required

| Permission | Why |
|---|---|
| `SYSTEM_ALERT_WINDOW` | the floating overlay bubble |
| `FOREGROUND_SERVICE` + `FOREGROUND_SERVICE_MICROPHONE` | recording from the bubble |
| `RECORD_AUDIO` | voice capture |
| `POST_NOTIFICATIONS` | the persistent recording notification (Android 13+) |

`SYSTEM_ALERT_WINDOW` is a special permission — the app must route the user to
`Settings.ACTION_MANAGE_OVERLAY_PERMISSION` on first run. See
`OverlayBubbleModule.kt`.

## Stack

- React Native (UI: home grid, capture sheet, detail, canvas)
- Native Kotlin (overlay bubble, recording foreground service, ML inference)
- Local SQLite (local-first; cloud is opt-in, share/export only)
- On-device models: Whisper (transcribe), Gemini Nano + Gemma fallback
  (summary), EmbeddingGemma-300M (spark) — see `DECISIONS.md`
