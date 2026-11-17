# TDList 0.1.0 — Windows artifacts (rebuilt with theme + margin fix, 2026-11-17)

| File | Kind | Size | SHA-256 |
| --- | --- | --- | --- |
| `TDList_0.1.0_x64-setup.exe` | NSIS installer (silent: `/S`) | 4,162,318 B | `EC429AE99D2D6A8244A65DBB1370562A9D28F12E86E75C990AD5B6AAF0ED7201` |
| `TDList-0.1.0-portable.exe` | Standalone executable (no install) | 16,995,328 B | `3B89B7E5BAD68A9599DCB571743203C1027942688780AD5404325A126E0A9ECB` |

Both launch with window title `TDList` (verified). Installer installs to `%LOCALAPPDATA%\TDList\tdlist.exe`.

Theme: light/dark toggle wired to Astryx `Theme mode` (verified: light bg rgb(241,241,241), dark bg rgb(27,27,27), heading text follows). Reduced-motion and full motion layer included.

Linux `.AppImage` needs a CI push (`.github/workflows/linux.yml`). Android `.apk` is on hold at the Windows symlink step — see `docs/PACKAGING.md`.
