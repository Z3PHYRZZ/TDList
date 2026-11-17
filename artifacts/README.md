# TDList 0.1.0 — Windows artifacts (built 2026-11-17 from HEAD af924a9)

| File | Kind | Size | SHA-256 |
| --- | --- | --- | --- |
| `TDList_0.1.0_x64-setup.exe` | NSIS installer (silent: `/S`) | 4,165,356 B | `35D516C3ED5203C2C568020F629982DE8A4B368D131A7C89706C2A32EAA9F01E` |
| `TDList-0.1.0-portable.exe` | Standalone executable (no install) | 16,993,280 B | `508AAB79685425DB98E178AE0367E0878C22D2C8006034B9B90C5CFB175597BF` |

Both launch with window title `TDList`. Installer installs to `%LOCALAPPDATA%\TDList\tdlist.exe`.
Portable exe is the raw Tauri release binary — copy it anywhere and run; data still goes to app-data.

Linux `.AppImage` and Android `.apk` are not built yet (see `docs/PACKAGING.md` and `docs/android-setup.md`).
