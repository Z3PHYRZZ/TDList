# TDList

Offline-first task manager with a calendar, focus timers, file attachments, and reminders. Built with Tauri 2, React 19, and SQLite on the desktop and Android, browser storage in a plain web preview.

![Downloads](https://img.shields.io/github/downloads/Z3PHYRZZ/TDList/total) ![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20Android-blue)

## Download

Grab the latest installers from the [releases page](https://github.com/Z3PHYRZZ/TDList/releases):

| File | Platform | Notes |
|---|---|---|
| `TDList_0.1.0_x64-setup.exe` | Windows 10/11 | NSIS installer, per-user |
| `TDList_0.1.0_android.apk` | Android 8+ | Signed APK, installs over previous versions |

No account, no server, no telemetry. Everything stays on your device.

## Features

### Tasks
- Create, edit, complete, and delete tasks with a title, notes, due date, and priority (High / Medium / Low / None).
- Priority colors carry everywhere: red / amber / blue / gray pills in the list, calendar, and day detail.
- Completed tasks gray out with a line-through title so finished work stays visible but quiet.
- Past-day, past-month, and past-year due dates are blocked in the editor, the repository layer, and calendar drag-reschedule.

### Reminders
- Set a reminder time per task; the app notifies you at that moment (foreground poller plus scheduled Tauri notifications on desktop, notification channel on Android).
- Tapping the notification opens a prompt: mark the task complete or keep it open.
- Notification permission is requested once on first launch.

### Calendar
- Month grid with color-coded priority pills per day; a "+N more" cap keeps the grid readable on phones.
- Tap any day to see its tasks in a detail panel with checkboxes and priority badges.
- Switch between List and Calendar from inside the Tasks tab (bottom nav on mobile: Tasks / Focus / Files).

### Focus timers
- Unlimited concurrent timers, each with 5/10/15/25/45/60-minute presets, a custom-minute adjuster, and Reset.
- Wall-clock based so timers stay accurate across app restarts and suspend.
- Finish triggers an alarm sound and a notification.

### Attachments
- Attach photos, videos, any file, or record a voice note per task.
- Files are written to app data via the Tauri filesystem plugin (IndexedDB fallback in the browser) and sync with the Files view, which offers inline image/audio/video previews, per-task filtering, open/download, and remove.
- Android asks for microphone permission the first time you record.

### Design
- Todoist-inspired palette from [getdesign.md](https://getdesign.md): warm off-white canvas, peach-lip red CTA, pastel mint selection fills, warm dark surfaces.
- Light and dark themes, 20 popular fonts selectable in Settings, plus alarm and notification sound pickers with preview.
- Native mobile layout (bottom nav, full-width search, 44px touch targets, safe-area insets) and a desktop sidebar layout; zero horizontal overflow at 320 px.

## Development

```bash
npm install
npm run dev          # web preview in the browser
npm run tauri dev    # desktop app
npm run build        # production frontend to dist/
npm run tauri build  # Windows NSIS installer
npm run tauri android build -- --apk  # Android APK
npm run typecheck
npm test -- --run
```

### Android build requirements
- Android SDK + NDK (`NDK_HOME`, `ANDROID_HOME`, `ANDROID_SDK_ROOT` set)
- Rust target `aarch64-linux-android`
- `cargo check` before building; Kotlin incremental compilation is off in `gradle.properties` (cross-drive build fix)

### Project structure
```
src/                 React app (views, components, data layer, lib)
src/data/            Repository trait, Tauri SQLite impl, browser fallback
src/lib/             Timers, dates, notifications, settings, sounds, attachments
src-tauri/           Rust backend, migrations, capabilities, Android project
src-tauri/icons/     App icons (multi-size ico + pngs)
DESIGN.md            Todoist design spec from getdesign.md
```

## Verification
- `npm run typecheck`, `npm test -- --run` (44 tests), `cargo check`, `npm run build`: all pass
- APK: `apksigner verify` (v2 + v3 schemes), signed with the same key across releases so installs update in place
- Layout checked in Chrome CDP at 320×720, 375×812, 390×844, 430×932, and 1280×900 in both themes

## License
MIT
