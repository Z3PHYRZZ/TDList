# TDList — Design + Implementation Plan

**Date:** 2026-11-17
**Status:** DRAFT — awaiting final approval before any code is written
**Repo:** `D:\GitHub\TDList`

---

## 1. Goal and why

A single to-do list app, built from scratch, shipping from one codebase to three targets:

| Target | Artifact |
| --- | --- |
| Windows | `.exe` (NSIS installer + portable) |
| Linux | `.AppImage` (x86_64) |
| Android | `.apk` |

Two design sources are fixed by the request:

- **Astryx design system** — the Neutral React stack proven in `Pulse` (`@astryxdesign/core` + `@astryxdesign/theme-neutral`, React 19, StyleX, Figtree, light/dark).
- **animate-ui** — `github.com/imskyleen/animate-ui` (React + TypeScript + Motion + Tailwind + shadcn/Radix, MIT + Commons Clause), installed as the literal components per Manuel's choice.

"From scratch" = greenfield in `TDList` (only README/LICENSE/.gitattributes today). No legacy to preserve. Motion is designed in from the start, not bolted on.

---

## 2. Locked decisions

- **D1 — Shell: Tauri 2.** One Rust core + one web frontend → `.exe`, `.AppImage`, `.apk`. First-class targets on all three, and the same stack as `Pulse`. (Rejected Electron: no Android, heavy. Rejected Flutter: loses Astryx. Rejected three native apps: no shared codebase.)
- **D2 — Motion: literal `@animate-ui/react` components.** Installed and used directly, per Manuel. Astryx stays authoritative for app structure, layout, theme, and visual styling; animate-ui supplies the animated *structural* primitives (Dialog, Drawer, Tabs, Sidebar, Accordion, effects) at the interaction points.
- **D3 — Storage: local-only SQLite** via `@tauri-apps/plugin-sql`. No account, no server, works offline. Each platform keeps its own list. (Sync explicitly declined.)
- **D5 — Icons:** `@keyline-icons/react` 2.7.0 (keylineicons.com, MIT, 1,885 icons, `currentColor`, no provider). All UI icons come from this set; no Heroicons/lucide.
- **D4 — Languages: TypeScript/React frontend, minimal Rust core.** Rust only for Tauri commands, plugin setup, SQL migrations, and packaging.

### D2 integration consequence — CORRECTED after API verification (2026-11-17)
The initial assumption (Tailwind beside StyleX, `preflight: false`, content globs) was **wrong** and is discarded. Verified against the `@animate-ui/react@2.4.6` tarball and Pulse's working Vite config:
- animate-ui ships **zero Tailwind classes**. Its primitives are unstyled animated structure (Radix UI / Base UI / React Aria parts + inline Motion animations). No Tailwind plugin, no `tailwindcss-animate`, no `content` glob. **Tailwind is dropped entirely** — no second styling system.
- Follow Pulse's exact pipeline: Astryx CSS (`reset.css` → `astryx.css` → `theme.css`) + `astryxStylex` Vite plugin + `<Theme theme={neutralTheme}><LayerProvider>`. Do not run `@animate-ui/cli animate all` (injects the shadcn/Tailwind look we are avoiding).
- Style animate-ui parts with plain CSS in `@layer product` using Astryx tokens (`var(--color-*)`, `var(--radius-*)`), or wrap them in Astryx components. Animation hooks are the primitives' `data-state` / `data-*` attributes.
- animate-ui has **no root barrel import**; imports are subpaths, e.g. `@animate-ui/react/primitives/radix-ui/dialog`, `@animate-ui/react/primitives/effects/fade`. Install only peers actually used: `radix-ui` + `motion@14.14.0` for the Radix family. Direct-entry primitives: `tabs`, `sidebar`, `spring`, `cursor`, `bottom-navigation`, `scroll-progress`, `avatar-group`.
- Licence: MIT + Commons Clause permits use in the product; the components are not sold/redistributed on their own.

---

## 3. Feature scope (final — extended per Manuel)

**Core:** create / edit / delete tasks; complete / incomplete; title + notes; due date + time; priority (none/low/med/high); tags/lists; search; sort/filter (due, priority, status, created); recurring tasks (daily/weekly/monthly); completion timestamps.

**Extras — all four chosen:**
1. **Calendar view** — month grid showing tasks on due dates; drag a task to reschedule; toggled with the list view via animated tabs.
2. **Pomodoro timer** — per-task focus timer (25/5 min), start/pause/reset, animated progress ring.
3. **Attachments** — attach files/images to a task, stored locally in app-data, opened on tap; file-picker permission per platform.
4. **Home widgets** — home-screen/desktop widget showing today's tasks; native platform code (largest extra).

**Motion-first interactions (through animate-ui primitives + `motion` where a custom primitive is needed):**
- Add task → spring entrance; list reflows via layout animation.
- Complete → check animation + strike-through ease.
- Delete → `AnimatePresence` exit + collapse.
- Reorder → drag with shared-layout animation.
- Filter/sort/view change → staggered reflow / tab transition, no hard jumps.
- Sidebar/dialog/drawer → spring open/close, scrim fade.
- Calendar day drag → task card lifts and settles into new date.
- Pomodoro ring → smooth progress arc; completion pulse.
- Empty state → gentle entrance.
- `prefers-reduced-motion` → motion disabled globally, all content visible.

---

## 4. Architecture

```
TDList/
├─ src/                      # React 19 + TS + Astryx + animate-ui (no Tailwind)
│  ├─ main.tsx, App.tsx
│  ├─ styles.css             # import order: Astryx reset → base → theme → product
│  ├─ components/            # TaskRow, TaskEditor, Sidebar, CalendarView,
│  │                         # PomodoroTimer, AttachmentList, EmptyState
│  ├─ motion/                # shared springs/variants, reduced-motion hook
│  ├─ data/                  # repository over @tauri-apps/plugin-sql
│  ├─ hooks/                 # useTasks, useFilters, useTheme, usePomodoro
│  └─ types.ts
├─ src-tauri/                # Tauri 2 Rust core
│  ├─ src/lib.rs, main.rs
│  ├─ migrations/            # SQLite schema
│  ├─ tauri.conf.json        # bundle: nsis, appimage (APK is a mobile CLI build, not a desktop target)
│  ├─ capabilities/          # plugin-sql, dialog, filesystem permissions
│  └─ android/               # generated by tauri android init; widget code
├─ icons/                    # per-platform icons
├─ docs/superpowers/specs/   # this document
└─ SUMMARY.md
```

**Data model (SQLite):**

```sql
tasks(
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  due_at INTEGER,                       -- unix ms, nullable
  priority INTEGER NOT NULL DEFAULT 0,
  tags_json TEXT NOT NULL DEFAULT '[]',
  completed INTEGER NOT NULL DEFAULT 0,
  completed_at INTEGER,
  recurrence TEXT,                      -- nullable: daily|weekly|monthly
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  sort_order INTEGER NOT NULL
);

attachments(
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  path TEXT NOT NULL,                   -- relative to app-data/attachments
  mime TEXT,
  size INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

pomodoro_state(
  task_id TEXT PRIMARY KEY REFERENCES tasks(id) ON DELETE CASCADE,
  phase TEXT NOT NULL,                  -- 'focus'|'break'
  remaining_ms INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
```

Repository layer exposes typed CRUD to React via Tauri `invoke`; SQL stays behind the Rust/plugin boundary. Frontend never builds raw SQL strings.

---

## 5. Packaging

- **Windows:** `npm run tauri build` → NSIS `.exe` installer + portable `.exe`. Buildable locally now.
- **Linux:** `npm run tauri build -- --target x86_64-unknown-linux-gnu` on a Linux runner (AppImage). Cross-compile from Windows is unreliable → GitHub Actions `ubuntu-latest` produces the `.AppImage`.
- **Android:** `npm run tauri android init` then `npm run tauri android build` → `.apk`. Needs JDK 17 + Android SDK/NDK + Rust Android targets.

**Toolchain gate on this box:** Node 26/npm 11 and Rust 1.99.1 are present. Android SDK dir exists at `C:\Users\Dodot\AppData\Local\Android\Sdk`, but `ANDROID_HOME`/`ANDROID_SDK_ROOT` are unset and no JDK detected. Before the APK phase I will install/configure prerequisites (or hand you the exact setup command). Widgets need extra native Android/Windows code beyond the base APK/EXE.

---

## 6. Phases

1. **Foundation** — scaffold Tauri 2 + React 19 + Astryx + animate-ui + plugin-sql; lockfile; CSS import order; theme provider; reduced-motion hook. Gate: blank themed window launches.
2. **Data layer** — schema migrations (tasks, attachments, pomodoro_state), typed repository, CRUD commands. Tests for CRUD + recurrence.
3. **Core UI** — sidebar, task list, task editor, filters/search, empty state with Astryx + animate-ui primitives, no extra motion wiring yet. Gate: full core CRUD usable.
4. **Motion layer** — animate-ui primitives at every interaction in §3 plus `motion` for custom reflow/drag; verify all paths and reduced-motion.
5. **Extras** — (a) Calendar view + drag-to-reschedule, (b) Pomodoro timer, (c) Attachments + file picker, (d) Home widgets (native). Each sub-phase gated independently.
6. **Polish & a11y** — keyboard nav, focus rings, labels, phone-width responsive layout, contrast check.
7. **Packaging** — Windows `.exe` locally; Linux `.AppImage` via CI; Android `.apk` after toolchain; widgets verified per platform.
8. **Docs & handoff** — README, SUMMARY.md, per-platform build instructions.

Each phase ends with a verification gate before the next starts.

---

## 7. Verification

- `npm ci`, `npm run typecheck`, `npm test`, `npm run build` green.
- `cargo check --workspace --all-targets` and `cargo test` green.
- Live WebView screenshots: light/dark, add/complete/delete/reorder, calendar drag, pomodoro, attachments, empty state, phone width.
- Reduced-motion: no animation, all content visible; keyboard Tab shows no stray animation.
- Each packaged artifact installed & launched; APK on emulator/device if available; widget renders on at least one platform.

---

## 8. Resolved questions

- **Feature scope:** extended — all four extras (calendar, pomodoro, attachments, widgets).
- **Sync:** local-only; each device keeps its own list.
- **Motion:** literal `@animate-ui/react` installed, integrated beside Astryx as described in D2.

---

## 9. Next step

On your approval of this doc, I invoke `superpowers:writing-plans` to produce the step-by-step implementation plan, then execute phase by phase with verification gates. No commit, push, or release without a separate confirm.
