# TDList 0.1.0 — Windows artifacts (rebuilt from HEAD a622fc8, 2026-11-17)

Features: full motion layer (animate-ui + Motion, MD3 easing, reduced-motion), core CRUD, calendar drag-reschedule, Pomodoro, attachments, widget data bridge.

| File | Kind | Size | SHA-256 |
| --- | --- | --- | --- |
| `TDList_0.1.0_x64-setup.exe` | NSIS installer (silent: `/S`) | 4,163,481 B | `916301058C0B451175B4CF46B3E09BF0B6390CBDF76201199DC4333D603B5934` |
| `TDList-0.1.0-portable.exe` | Standalone executable (no install) | 16,993,792 B | `4B3086B1C3D73A6A46DB2C202D42C7793CC05546ACF4D6CCEB8EFB1E8D4F4145` |

Both launch with window title `TDList` (verified 2026-11-17). Installer installs to `%LOCALAPPDATA%\TDList\tdlist.exe`.

Linux `.AppImage` needs a CI push (`.github/workflows/linux.yml`). Android `.apk` is on hold at the Windows symlink step — see `docs/PACKAGING.md`.
