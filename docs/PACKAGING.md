# TDList — Packaging

## Windows (built and verified 2026-11-17)
- Command: `npm run tauri build`
- Artifact: `src-tauri/target/release/bundle/nsis/TDList_0.1.0_x64-setup.exe`
- NSIS installer silent install: `TDList_0.1.0_x64-setup.exe /S` → `%LOCALAPPDATA%\TDList\tdlist.exe`
- Verified: installer exit 0, installed exe launches with window title `TDList`.
- **Portable .exe:** the raw release binary `src-tauri/target/release/tdlist.exe` is self-contained and runs without install. Copied to `artifacts/TDList-0.1.0-portable.exe` (16.99 MB, launches verified). Hashes in `artifacts/README.md`.

## Linux AppImage
- Workflow: `.github/workflows/linux.yml` on `ubuntu-latest` (all actions pinned to commit SHAs; fork PRs gated; read-only token).
- Command: `npm run tauri build -- --target x86_64-unknown-linux-gnu`
- Requires frontend deps (`npm ci`) + Linux system libs (webkit2gtk-4.1, appindicator, rsvg) on the runner.
- **Status:** workflow written + YAML validated locally; no AppImage artifact exists yet because the real run needs a push (not authorized). Run `git push`, then download the `TDList-AppImage` artifact from the Actions run.
- AppImage lands in `src-tauri/target/x86_64-unknown-linux-gnu/release/bundle/appimage/`.

## Android APK
- See `docs/android-setup.md`. Built via `npm run tauri android init` + `npm run tauri android build -- --apk`.
- Prerequisites: JDK 17, NDK, SDK platform 37, cmdline-tools, 4 Rust Android targets, env vars.
- Windows caveat: Tauri's symlink step needs Developer Mode / `SeCreateSymbolicLinkPrivilege`.
