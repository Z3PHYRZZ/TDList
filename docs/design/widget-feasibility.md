# TDList — Home Widget Feasibility (verified 2026-11-17)

## The hard limit
A Tauri WebView **cannot** draw an OS home-screen/desktop widget. Launchers render widgets in a separate process (`RemoteViews` XML or Jetpack Glance), never inside the app's WebView. Anything claiming otherwise would be a fake.

## Per-platform verdict

| Platform | Real widget possible? | What ships |
| --- | --- | --- |
| Android | **Yes, with native Kotlin** in `gen/android` (a normal Gradle project). Glance widget reads app-private SQLite in the same UID; refresh via `updateAll()` + WorkManager (15 min). Only touch + vertical-swipe gestures. Tapping launches the Tauri activity. | Data bridge now (snapshot writer); native Glance widget is added when the Android project is generated in Task 12. |
| Windows / Linux | **No** true OS desktop widget from a WebView. Would need a separate native tray app/shell. | System-tray quick-view is the honest desktop equivalent; documented, not faked. |

## What this phase delivers
- A Rust command `widget_snapshot()` that writes `today_tasks.json` into app-data on every task mutation.
- The JSON contains only: id, title, due_at, priority, completed — no notes/attachments (widget must stay passive and small).
- Native consumers (Android Glance / desktop tray) read this file. Two-process SQLite contention is avoided because the widget reads a snapshot file, not the DB directly.
- Rust tests prove the snapshot content and atomic replacement.

## What is explicitly NOT delivered
- No literal Windows/Linux desktop widget (impossible from WebView).
- No Android launcher widget binary in this phase — the `gen/android` project does not exist until Task 12 `tauri android init`. The data bridge is ready for it; claiming a working widget before that would be dishonest.

## Cost of the "all four extras" decision
Widgets are the only extra that requires code outside the one shared React/Rust web codebase (native Kotlin on Android, native tray on desktop). That divergence was accepted by Manuel's "all four extras" choice and is recorded here rather than hidden.
