# Building TDList for Linux (Wayland and X11)

TDList uses Tauri 2 on Linux, which renders through WebKitGTK in a GTK window. The same binary runs natively on both Wayland and X11: GDK picks the display backend from the session environment (`WAYLAND_DISPLAY` for Wayland, `DISPLAY` for X11), so there is no separate Wayland build. No XWayland is required on a pure Wayland session.

## One-time setup (Debian/Ubuntu)

```bash
sudo apt update
sudo apt install -y \
  libwebkit2gtk-4.1-dev \
  build-essential \
  curl \
  wget \
  file \
  libxdo-dev \
  libssl-dev \
  libayatana-appindicator3-dev \
  librsvg2-dev \
  patchelf
```

Fedora equivalent: `sudo dnf install webkit2gtk4.1-devel openssl-devel curl wget file libappindicator-gtk3-devel librsvg2-devel patchelf`. Arch: `sudo pacman -S --needed webkit2gtk-4.1 base-devel curl wget file patchelf librsvg appindicator-gtk3`.

Also install Rust: `curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh`.

## Build

```bash
npm install
npm run build                 # frontend -> dist/
npm run tauri build           # Linux bundles
```

Outputs in `src-tauri/target/release/bundle/`:

| Bundle | Path | Use |
|---|---|---|
| AppImage | `appimage/tdlist_0.1.0_amd64.AppImage` | portable, runs on any distro |
| Debian package | `deb/tdlist_0.1.0_amd64.deb` | `sudo apt install ./tdlist_0.1.0_amd64.deb` |

## Run in dev

```bash
npm run tauri dev
```

## Wayland notes

- Native Wayland works out of the box. Verify with `echo $WAYLAND_DISPLAY` (should print something like `wayland-0`).
- If WebKitGTK falls back to XWayland on your compositor, set `WEBKIT_DISABLE_COMPOSITING_MODE=1` before launching, a known workaround for NVIDIA + Wayland rendering glitches.
- Fractional scaling on Wayland renders crisply because GTK 3 scales the whole window; no per-surface scale hints are needed.
- The window minimum size (820x560) and the desktop layout apply on Linux exactly as on Windows; the mobile layout only appears on touch/phone form factors.

## Cross-building from Windows

Not supported for Linux desktop targets by Tauri (WebKitGTK links against system libraries). Build inside WSL2 with the packages above, or use a Linux VM/CI runner. The AppImage and `.deb` produced in WSL2 run on any glibc-based distro.
