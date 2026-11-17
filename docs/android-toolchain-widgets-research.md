# Android Toolchain + Home-Widget Research — TDList

**Date:** 2026-11-17
**Area:** `android-toolchain-widgets`
**Status:** verified against Tauri 2.12.5 stable template + official Android docs

---

## 1. Local machine state (verified)

Windows 11 Pro 10.0.26200. SDK dir `C:\Users\Dodot\AppData\Local\Android\Sdk`:

| Component | State |
| --- | --- |
| platforms | `android-34`, `android-36.1` installed — **no `android-37`** |
| build-tools | `34.0.0`, `35.0.0`, `36.1.0`, `37.0.0` |
| platform-tools / adb | present |
| NDK | **absent** (no `ndk/` dir) |
| cmdline-tools / sdkmanager | **absent** |
| emulator / extras / licenses / sources | present |
| JDK | **absent** — `where java` empty, no `C:\Program Files\Java`, no Adoptium, no Android Studio JBR |
| env vars | `JAVA_HOME`, `ANDROID_HOME`, `ANDROID_SDK_ROOT`, `NDK_HOME` all unset |
| Rust | 1.99.1, only `x86_64-pc-windows-msvc` |
| Node / npm | 26.12.1 / 11.20.0 |
| winget | present |

---

## 2. What the stable CLI actually generates (BIG correction)

Inspected `@tauri-apps/cli` **2.12.5** (current stable on npm) template `crates/tauri-cli/templates/mobile/android`:

- root `build.gradle.kts`: AGP **9.3.1**, Kotlin plugin **2.2.10**
- `gradle-wrapper.properties`: Gradle **9.6.1**
- `app/build.gradle.kts`: `compileSdk = 37`, `targetSdk = 37`, `minSdk = {{android.min-sdk-version}}`
- deps: webkit 1.14.0, appcompat 1.7.1, activity-ktx 1.10.1, material 1.12.0, lifecycle-process 2.10.0

**JDK verdict:** AGP 9.x minimum JDK is **17** (official Android compatibility table). Tauri's own `check_java_gradle_versions.rs` maps Gradle 9.6 → max Java **26**. So the design doc's "JDK 17" is CORRECT. Earlier suspicion that AGP 9 requires JDK 21 was WRONG (bad search result) — discarded. JDK 21 also works; JDK 17 is the safe floor.

**compileSdk 37 is real in stable 2.12.5**, but local SDK tops out at 36.1 → must install platform 37.

Generated layout lands under `gen/android/` — a standard Android Studio Gradle project, so custom Kotlin + Gradle deps are supported.

---

## 3. Missing prerequisites + install commands (Windows 11)

1. **JDK 17** (LTS): `winget install --id EclipseAdoptium.Temurin.17.JDK`
2. **Android Studio** (gives JBR + SDK Manager, simplest path): `winget install --id Google.AndroidStudio` — or install cmdline-tools manually.
3. **SDK packages** via `sdkmanager` (after cmdline-tools installed into `cmdline-tools/latest`):
   - `sdkmanager "platforms;android-37" "build-tools;36.0.0" "platform-tools" "ndk;28.2.13676358" "cmake;3.22.1"` (AGP 9 default NDK is 28.2.13676358; accept licenses with `sdkmanager --licenses`)
   - Note: `sdkmanager` is deprecated in favor of `android sdk`, but still works and is what Tauri docs reference.
4. **Rust targets**: `rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android`
5. **Env vars** (PowerShell, User scope):
   - `JAVA_HOME` → `C:\Program Files\Eclipse Adoptium\jdk-17...` (or Android Studio `...\Android Studio\jbr`)
   - `ANDROID_HOME` → `C:\Users\Dodot\AppData\Local\Android\Sdk`
   - `NDK_HOME` → `...\Sdk\ndk\<version>`
6. **Build**: `npm run tauri android init`, then `npm run tauri android build -- --apk`

**Can an APK be built fully locally here?** Not yet — blocked on JDK, NDK, platform 37, Rust Android targets, cmdline-tools (or Android Studio). All installable locally; no CI needed. AAB output: `gen/android/app/build/outputs/bundle/universalRelease/app-universal-release.aab`. APK path not documented by Tauri but conventionally `gen/android/app/build/outputs/apk/<abi>/release/app-<abi>-release.apk`.

---

## 4. Home-screen widget reality (honest)

- Tauri WebView **cannot** render a launcher widget. Widgets are drawn by the launcher in a **separate process** via `RemoteViews` (XML) or Jetpack Glance — never the app's WebView.
- A real widget needs native Kotlin in `gen/android`: `GlanceAppWidget` + `GlanceAppWidgetReceiver` (Compose-style, recommended) or `AppWidgetProvider` + XML; an AndroidManifest `<receiver>` with `android.appwidget.action.APPWIDGET_UPDATE` + `android.appwidget.provider` meta-data; and a widget-info XML. Custom Gradle deps (Glance) can be added to the generated project.
- **Data sharing:** the widget receiver runs in the **same app/package/UID**, so it CAN open the same app-private SQLite file that the Rust/WebView side uses. Glance docs: widget must be passive, state in-memory can be destroyed any time; read from a repository/DB. Refresh via `MyAppWidget().updateAll(context)` on data change; `updatePeriodMillis` min 30 min; WorkManager for 15-min updates. Watch WAL/concurrency: two processes opening one SQLite file — use WAL mode, short transactions, and ideally a `ContentProvider` boundary rather than direct file cross-process reads.
- Only **touch + vertical swipe** gestures supported in widgets.
- **Desktop widgets (Windows/Linux):** not achievable from a Tauri WebView. Need a native tray app / separate native shell. WebView cannot draw OS desktop widgets.

---

## 5. Recommended minimal-but-honest widget approach

- **Android:** read-only "Today's tasks" Glance widget. Native Kotlin in `gen/android`, reads the same SQLite via a repository (or ContentProvider), refreshes on data change + WorkManager (15 min). Tapping launches the Tauri activity. This genuinely satisfies "home widget" on the one platform that supports it.
- **Desktop:** system-tray quick-view/popup showing today's tasks (via a Tauri tray plugin / native tray), NOT a true OS desktop widget. State clearly that a real desktop widget is out of scope for Tauri WebView.
- Flag to Manuel: widgets are the largest extra and add native Android + desktop code that diverges from the "one shared codebase" ideal.

---

## 6. Codex critique status

Requested adversarial Codex review of these findings. Codex CLI is present (0.169.0) and a fresh thread was started (`01a1e90b-...`), but all three Codex jobs on this box stalled at phase `starting` for 6–10 min (backend contention). Critique result not available at delivery time. Self-adversarial pass was run instead and caught the material JDK 17 vs 21 error. Re-check `/codex:status` later for the queued critique.
