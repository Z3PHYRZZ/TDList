# TDList — Packaging

## Windows (built and verified 2026-11-17)
- Command: `npm run tauri build`
- Artifact: `src-tauri/target/release/bundle/nsis/TDList_0.1.0_x64-setup.exe`
- NSIS installer silent install: `TDList_0.1.0_x64-setup.exe /S` → `%LOCALAPPDATA%\TDList\tdlist.exe`
- Verified: installer exit 0, installed exe launches with window title `TDList`.
- **Portable .exe:** not emitted by Tauri's `nsis` target (installer only). A portable build needs a separate NSIS template config; deferred, not faked.

## Linux AppImage
- Produced in CI (`.github/workflows/linux.yml`) on `ubuntu-latest`.
- Command: `npm run tauri build -- --target x86_64-unknown-linux-gnu`
- Requires frontend deps (`npm ci`) + Linux system libs (webkit2gtk, gtk3, libsoup) on the runner.
- AppImage lands in `src-tauri/target/release/bundle/appimage/`.

## Android APK
- See `docs/android-setup.md`. Built via `npm run tauri android init` + `npm run tauri android build -- --apk`.
- Prerequisites: JDK 17, NDK, SDK platform 37, cmdline-tools, 4 Rust Android targets, env vars.
- Windows caveat: Tauri's symlink step needs Developer Mode / `SeCreateSymbolicLinkPrivilege`.
