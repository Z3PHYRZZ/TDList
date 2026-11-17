# TDList Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
> **Goal:** Build a motion-first to-do app from scratch, shipping one codebase to Windows `.exe`, Linux `.AppImage`, and Android `.apk`.
> **Architecture:** Tauri 2 (minimal Rust core) + React 19/TypeScript frontend. Astryx Neutral is the sole design/styling system (`astryxStylex` Vite plugin, pre-built CSS). `@animate-ui/react` supplies literal animated structural primitives (unstyled — no Tailwind) at interaction points. Local-only SQLite via `@tauri-apps/plugin-sql`. All data access stays behind a typed Tauri command repository.
> **Tech Stack:** `@keyline-icons/react` 2.7.0 (all icons, MIT), React 19.2.0, TypeScript 5.9.3, Vite 8.3.8, Astryx core/theme-neutral 0.7.16, `@stylexjs/stylex` 0.19.0, `@animate-ui/react` 2.4.6 + `radix-ui` + `motion` 14.14.0, Tauri 2.12.x, `@tauri-apps/plugin-sql` 2.6.0, `@keyline-icons/react` 2.7.0, Vitest 4.1.12, Rust 1.99.1.
> **Spec:** `docs/superpowers/specs/2026-11-17-tdlist-design.md` (approved 2026-11-17, corrected D2 after API verification).
> **Research:** `docs/research/2026-11-17-data-motion-tests.md`, `docs/research/2026-11-17-astryx-animateui-integration.md`.
> **Visual blueprint:** `docs/design/blueprint/task-row-sheet.html` (dimensional drawing; spacing/radius tokens are the app's real CSS values).

## Global Constraints

- **No Tailwind anywhere.** animate-ui 2.4.6 has zero Tailwind classes; do not add `tailwind.config.ts`, `tailwindcss-animate`, or a `content` glob. Style all animate-ui parts with plain CSS in `@layer product` using Astryx `var(--color-*)`, `var(--radius-*)` tokens.
- **CSS import order is fixed:** line 1 `@layer reset, astryx-base, astryx-theme, product;`, then reset.css → astryx.css → theme-neutral/theme.css, then `@layer product { ... }`. Never reorder.
- **Astryx Vite pipeline copied from Pulse verbatim:** `astryxStylex({...})` with `runtimeInjection:false`, `stylexPrefix:'x'`, `classNamePrefix:'p'`, `tokens.stylex.ts` alias, `unstable_moduleResolution:{type:'commonJS'}`; `base:'./'`.
- **animate-ui imports are subpaths only** (no root barrel). Verified examples: `@animate-ui/react/primitives/radix-ui/dialog`, `@animate-ui/react/primitives/effects/fade`, direct entries `@animate-ui/react/primitives/tabs`, `/sidebar`, `/spring`.
- **Install only animate-ui peers actually imported** (Radix family → `radix-ui` + `motion@14.14.0`); do not install the full peer set speculatively.
- **Frontend never writes SQL.** All persistence via typed Tauri `invoke` commands defined in Task 2.
- **Local-only.** No account, no sync, no network calls at runtime. Each platform stores its own DB in app-data.
- **Reduced motion is global.** `prefers-reduced-motion: reduce` disables every animation; animate-ui's `AnimateUIProvider` and a `useReducedMotion` hook both consulted.
- **Screen tokens from the drawing:** row pad-x 12, pad-y 8, checkbox 20 (44 hit), row radius 10 (element), inner radius 6 (inner), Figtree font, 4px spacing base. These are real CSS values, not decoration.
- **Android QA is Manuel's.** I build the APK + install instructions; Manuel tests on his own phone.
- **No commit, push, or release** without a separate explicit confirm.

## Review Focus

Five failure modes the spec implies but unit tests won't naturally cover — each gets a pinned check in the named task:
1. **No remote/CDN resources at runtime** → Task 1 gate inspects `dist/` for only local script/style/font URLs.
2. **Astryx styles silently missing** (`runtimeInjection:false` + plugin/alias absent → unstyled app, no error) → Task 1 gate opens a themed window and checks computed `background-color` is not transparent/white default.
3. **Dark/light switch with animate-ui primitives** (unstyled parts using Astryx tokens must follow theme) → Task 6 check toggles theme with a Dialog open and verifies part colors change.
4. **Reduced motion leaves content invisible** (animate-ui `AnimatePresence` exit + `Fade` with reduced motion) → Task 4 check runs `--reduced` equivalent: set media feature, confirm all rows visible and no exit leaves empty list.
5. **APK produced but unusable** (missing JDK/SDK/NDK/Rust targets) → Task 13 verifies each prerequisite explicitly and records the exact missing install command before attempting the build; never claim an APK that was not produced.

---

## Task 1: Foundation — scaffold, Astryx pipeline, theme, reduced-motion hook

**Files:**
- Create: `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`
- Create: `src/main.tsx`, `src/App.tsx`, `src/styles.css`, `src/tokens.stylex.ts`, `src/motion/useReducedMotion.ts`
- Create: `src-tauri/Cargo.toml`, `src-tauri/build.rs`, `src-tauri/tauri.conf.json`, `src-tauri/src/main.rs`, `src-tauri/src/lib.rs`
- Reference (copy config, do not modify): `D:/GitHub/Pulse/vite.config.ts`, `D:/GitHub/Pulse/src/styles.css`, `D:/GitHub/Pulse/tsconfig.json`

**Interfaces:**
- Produces: `<Theme theme={neutralTheme} mode={themeMode}><LayerProvider><AnimateUIProvider>` wrapper in `App` that all later tasks mount under.
- Produces: `useReducedMotion(): boolean` from `src/motion/useReducedMotion.ts`.
- Produces: CSS custom properties from Astryx theme available to every component (e.g. `--color-background-body`, `--color-text-primary`, `--radius-element`).

- [ ] **Step 1: Write the failing smoke test**
Create `src/App.test.tsx` asserting the app renders the shell root element with a themed wrapper (test id `app-root`) and `useReducedMotion` returns false by default under standard `window.matchMedia`. Run `npm test`; expect FAIL (files not created).

- [ ] **Step 2: Scaffold package.json with exact pinned versions**
Write `package.json` with scripts `dev`, `build`, `typecheck`, `test`, `tauri`; dependencies per Global Constraints (Astryx 0.7.16, stylex 0.19.0, `@animate-ui/react` 2.4.6, `radix-ui`, `motion` 14.14.0, react/react-dom 19.2.0, `@tauri-apps/api` 2.12.x, `@tauri-apps/plugin-sql` 2.6.0) and devDeps (`@astryxdesign/build` 0.7.16, `@astryxdesign/cli`, `@stylexjs/unplugin`, `@vitejs/plugin-react` 6.0.0, typescript 5.9.3, vite 8.3.8, vitest 4.1.12, @testing-library/react + jsdom). Do NOT add Tailwind. Run `npm install`; expect lockfile created, zero peer errors for the packages actually imported.

- [ ] **Step 3: Copy the Astryx Vite pipeline from Pulse**
Copy Pulse's `vite.config.ts` and `tokens.stylex.ts` pattern (or minimal equivalent that satisfies `astryxStylex` with the Global Constraint settings), set `base:'./'`, Tauri `beforeBuildCommand:'npm run build'`, `frontendDist:'../dist'`. Write `src/styles.css` with the exact fixed layer/import order from Global Constraints. Write `src/main.tsx` with `createRoot` importing `./styles.css`. Run `npm run typecheck`; expect PASS.

- [ ] **Step 4: Write the app shell wrapper and reduced-motion hook**
Implement `useReducedMotion` reading `window.matchMedia('(prefers-reduced-motion: reduce)')` with a change listener. Implement `App` wrapping children in `<Theme theme={neutralTheme} mode={mode}><LayerProvider><AnimateUIProvider>...<div data-testid="app-root">`. Run `npm test`; expect PASS.

- [ ] **Step 5: Minimum Rust Tauri core**
Write `Cargo.toml` (tauri 2 with features for the target platform, `tauri-plugin-sql` with sqlite feature), `main.rs` calling `lib::run()`, `lib.rs` with empty `tauri::Builder` + `.run()`, `tauri.conf.json` with bundle targets `["nsis","appimage","apk"]`, identifier `com.tdlist.app`, `frontendDist:'../dist'`, `beforeBuildCommand:'npm run build'`. Run `cargo check --manifest-path src-tauri/Cargo.toml`; expect PASS.

- [ ] **Step 6: Foundation gate — verify the three Review Focus items for this task**
Run `npm run build`, then inspect `dist/`: assert no `https://` script/style/font references (F1). Launch the Tauri window via `npm run tauri dev` and, with a headless script or manual check, read computed `background-color` of `body` — assert it equals the Astryx body background token, not transparent/white (F2). Record result in SUMMARY.md.

- [ ] **Step 7: Commit**
`git add -A && git commit -m "feat: scaffold Tauri 2 + React 19 + Astryx + animate-ui foundation"`

---

## Task 2: Data layer — schema, Tauri commands, typed repository

**Files:**
- Create: `src-tauri/migrations/001_init.sql`, `src-tauri/src/db.rs`, `src-tauri/src/commands.rs`
- Create: `src/data/repository.ts`, `src/data/taskRepo.ts`, `src/types.ts`, `src/data/recurrence.ts`
- Test: `src/data/recurrence.test.ts`, `src/data/taskRepo.test.ts`, `src-tauri/src/commands.rs` (inline `#[cfg(test)]`)

**Interfaces:**
- Consumes: Tauri shell from Task 1.
- Produces: `Task` type — `{ id:string, title:string, notes:string, due_at:number|null, priority:0|1|2|3, tags:string[], completed:boolean, completed_at:number|null, recurrence:'daily'|'weekly'|'monthly'|null, created_at:number, updated_at:number, sort_order:number }`.
- Produces: `Repository` interface with methods `listTasks()`, `createTask(input)`, `updateTask(id, patch)`, `deleteTask(id)`, `listAttachments(taskId)`, `addAttachment(...)`, `removeAttachment(id)`, `getPomodoro(taskId)`, `savePomodoro(...)` — all `async`, all returning typed values or throwing typed errors.
- Produces: `nextOccurrence(dueAt:number|null, rule:Recurrence, from:number):number|null` in `src/data/recurrence.ts`.

- [ ] **Step 1: Write failing recurrence tests**
Test `nextOccurrence`: daily +1 day across DST-free ms arithmetic; weekly +7 days; monthly +1 calendar month with month-end clamp (Jan 31 → Feb 28/29); null rule → null; null due_at → null. Run `npm test -- src/data/recurrence.test.ts`; expect FAIL (module missing).

- [ ] **Step 2: Implement recurrence**
Implement `nextOccurrence` with UTC Date methods and month-end clamping. Run the test; expect PASS.

- [ ] **Step 3: Write failing repository contract tests**
Mock `@tauri-apps/api/core` `invoke`; assert `taskRepo.listTasks()` calls `invoke('list_tasks')` and maps rows to `Task[]`; `createTask` sends a complete payload; `deleteTask` calls `invoke('delete_task', {id})`; a rejected invoke surfaces a typed error, not a silent empty list. Run `npm test -- src/data/taskRepo.test.ts`; expect FAIL.

- [ ] **Step 4: Write the SQL schema**
`001_init.sql` with `tasks`, `attachments`, `pomodoro_state` tables exactly as in the approved design doc §4, plus indexes on `tasks(due_at)`, `tasks(completed)`, `attachments(task_id)`. Use `@tauri-apps/plugin-sql` migration mechanism (verify API in `docs/research/2026-11-17-data-motion-tests.md` §plugin-sql). Add a Rust unit test that runs the migration on an in-memory DB and asserts all three tables exist.

- [ ] **Step 5: Implement Tauri commands**
In `commands.rs`, expose `list_tasks`, `create_task`, `update_task`, `delete_task`, `list_attachments`, `add_attachment`, `remove_attachment`, `get_pomodoro`, `save_pomodoro`. Each opens the plugin-sql handle, runs parameterized SQL (never string-concatenated user values), returns typed structs. Register them in `lib.rs`. Run `cargo test --manifest-path src-tauri/Cargo.toml`; expect PASS (migration + a CRUD round-trip on in-memory DB).

- [ ] **Step 6: Implement the TS repository**
Write `repository.ts` (iface + invoke wrapper with typed error) and `taskRepo.ts` (methods delegating to named invoke commands, mapping snake_case rows to `Task`). Run the repository test; expect PASS.

- [ ] **Step 7: Commit**
`git add -A && git commit -m "feat: local SQLite data layer with typed Tauri repository"`

---

## Task 3: Core UI (static, no motion wiring yet)

**Files:**
- Create: `src/components/TaskRow.tsx`, `TaskList.tsx`, `TaskEditor.tsx`, `Sidebar.tsx`, `FilterBar.tsx`, `EmptyState.tsx`
- Create: `src/hooks/useTasks.ts`, `src/hooks/useFilters.ts`, `src/pages/ListView.tsx`
- Test: `src/components/TaskRow.test.tsx`, `src/hooks/useFilters.test.ts`

**Interfaces:**
- Consumes: `Repository`, `Task` from Task 2.
- Produces: `TaskRow({ task, onToggle, onEdit, onDelete })` — renders a task using the drawing's real tokens (row pad 12/8, radius 10, checkbox 20 with 44 hit area, title/meta/subtitle slots).
- Produces: `TaskList({ tasks, ...callbacks })`, `TaskEditor({ initial, onSave, onCancel })`, `Sidebar({ active, onChange })`, `FilterBar({ filters, onChange })`, `EmptyState({ onCreate })`.
- Produces: `useTasks(repo)` hook exposing `{tasks, loading, error, create, update, remove, toggle}`; `useFilters()` exposing `{query, status, priority, sort, setters}`.

- [ ] **Step 1: Write failing filter tests**
Test filtering by status (all/active/completed), by priority, by search query (title + notes, case-insensitive), and each sort mode (due/priority/created). Run `npm test -- src/hooks/useFilters.test.ts`; expect FAIL.

- [ ] **Step 2: Implement useFilters**
Write `useFilters.ts` as a pure state hook + exported `applyFilters(tasks, filters)` pure function. Run tests; expect PASS.

- [ ] **Step 3: Write failing TaskRow test**
Assert it renders title, formatted due date, priority marker, checked state from `task.completed`, and that toggling calls `onToggle(task.id)` with the checkbox's accessible name. Run `npm test -- src/components/TaskRow.test.tsx`; expect FAIL.

- [ ] **Step 4: Build components with Astryx primitives + drawing tokens**
Using Astryx `Card`, `Button`, `TextInput`, `Checkbox`, `Badge` where they fit (real exported APIs from `@astryxdesign/core` — verify names against Pulse usage before importing), implement all six components. TaskRow styling uses CSS in `@layer product` with the drawing's values. No animate-ui imports in this task. Run typecheck; expect PASS.

- [ ] **Step 5: Wire the list page and useTasks**
`ListView` composes Sidebar + FilterBar + TaskList + EmptyState + TaskEditor (editor shown in an Astryx dialog initially; animate-ui Dialog replaces it in Task 4). `useTasks` calls the Task 2 repository on mount and on mutations with optimistic state + error rollback. Run `npm test`; expect PASS (TaskRow test now passes).

- [ ] **Step 6: Core UI gate — full CRUD usable**
Run `npm run tauri dev`; manually create, edit, complete, delete a task; verify data survives a window reload. Record in SUMMARY.md.

- [ ] **Step 7: Commit**
`git add -A && git commit -m "feat: core task UI with filters, editor and repository wiring"`

---

## Task 4: Motion layer — animate-ui primitives + reduced motion

**Files:**
- Create: `src/motion/variants.ts`, `src/components/AnimatedTaskRow.tsx`, `src/components/AnimatedTaskList.tsx`
- Modify: `src/App.tsx`, `src/pages/ListView.tsx`, `src/components/TaskEditor.tsx`, `src/styles.css`
- Test: `src/motion/reducedMotion.test.tsx`

**Interfaces:**
- Consumes: `useReducedMotion` (Task 1), TaskRow/List/Editor (Task 3), `@animate-ui/react` primitives.
- Produces: `AnimatedTaskList({ tasks, ... })` — wraps rows in `AnimatePresence`-style enter/exit with spring layout reflow; when reduced motion is on, renders plain `TaskList`.
- Produces: `AnimatedTaskRow` — wraps a `TaskRow` with press/complete/delete animations.
- Mapping (verified primitives; no invented imports):
  - add task → `AnimatedTaskRow` spring entrance + list layout reflow (`motion` `layout`)
  - complete → check animation + strike-through ease (`motion` custom)
  - delete → `Fade`/exit collapse (`@animate-ui/react/primitives/effects/fade` + motion `AnimatePresence`)
  - filter/sort → `motion` layout + stagger
  - sidebar/drawer → `@animate-ui/react/primitives/radix-ui/dialog` (drawer variant) + `Dialog.Overlay` scrim
  - task editor → `Dialog` from the same path
  - tab/view change → `@animate-ui/react/primitives/tabs`
  - empty state → `Fade`

- [ ] **Step 1: Write failing reduced-motion component test**
Render `AnimatedTaskList` with `window.matchMedia` mocked to `reduce: true`; assert all rows visible immediately, no animation attributes applied, and removing a task leaves the list updated (no stuck exit). Run `npm test -- src/motion/reducedMotion.test.tsx`; expect FAIL.

- [ ] **Step 2: Implement motion primitives and variants**
Write `variants.ts` with named spring/ease variants using `motion` 14 APIs. Write `AnimatedTaskRow`/`AnimatedTaskList` using `motion.div` with `layout` and presence, gated on `useReducedMotion()`. Run test; expect PASS.

- [ ] **Step 3: Replace editor dialog and add drawer/tabs**
Swap the Task 3 placeholder editor for the animate-ui `Dialog` primitive; wrap Sidebar in the drawer primitive; use `Tabs` for the future list/calendar switch (calendar page comes in Task 5). Style all primitive parts in `@layer product` with Astryx tokens only. Run typecheck; expect PASS.

- [ ] **Step 4: Motion gate — all paths + reduced motion (Review Focus F4)**
Run `npm run tauri dev`: add, complete, delete, reorder, filter, open/close editor and drawer; confirm each animates. Emulate `prefers-reduced-motion: reduce` (browser devtools or OS) and repeat: no animation, all content visible, delete leaves no empty ghost. Record in SUMMARY.md.

- [ ] **Step 5: Commit**
`git add -A && git commit -m "feat: animate-ui motion layer with global reduced-motion support"`

---

## Task 5: Extra — Calendar view with drag-to-reschedule

**Files:**
- Create: `src/pages/CalendarView.tsx`, `src/components/CalendarGrid.tsx`, `src/hooks/useCalendar.ts`
- Test: `src/hooks/useCalendar.test.ts`
- Modify: `src/pages/ListView.tsx` (Tabs wiring), `src/App.tsx`

**Interfaces:**
- Consumes: `Task[]`, `updateTask` from Task 2/3, `Tabs` from Task 4.
- Produces: `CalendarView({ tasks, onReschedule })` — month grid, tasks placed by `due_at`, drag a task card to a day calls `onReschedule(taskId, newDueAt)`.
- Produces: `useCalendar(tasks)` exposing `{ weeks, tasksByDay, moveTask }`.

- [ ] **Step 1: Failing tests for calendar math**
Assert `weeks` covers the full month with Monday-first days, `tasksByDay` buckets by local date, `moveTask` produces the correct new `due_at` preserving time-of-day. Run `npm test -- src/hooks/useCalendar.test.ts`; expect FAIL.

- [ ] **Step 2: Implement useCalendar** → tests PASS.
- [ ] **Step 3: Build CalendarGrid + CalendarView** with `motion` layout drag (lift on drag, settle on drop, stagger on month change) and reduced-motion fallback. Typecheck PASS.
- [ ] **Step 4: Wire the Tabs** in ListView so List/Calendar switch animates; gate: drag a task to another day, reload, due date persisted. Record in SUMMARY.md.
- [ ] **Step 5: Commit** `git commit -m "feat: calendar view with drag-to-reschedule"`

---

## Task 6: Extra — Pomodoro timer

**Files:**
- Create: `src/components/PomodoroTimer.tsx`, `src/hooks/usePomodoro.ts`, `src/lib/pomodoro.ts`
- Test: `src/lib/pomodoro.test.ts`, `src/hooks/usePomodoro.test.ts`

**Interfaces:**
- Consumes: `Task`, `getPomodoro`/`savePomodoro` repository methods (Task 2), Astryx tokens, `motion` ring.
- Produces: `PomodoroTimer({ task })` — 25/5 phase, start/pause/reset, animated progress ring (one track, one round-capped arc), persisted per-task state.
- Produces: `usePomodoro(taskId, repo)` → `{ phase, remainingMs, running, start, pause, reset }`.

- [ ] **Step 1: Failing tests** — phase transitions focus→break→focus, remaining ms math with fake timers, persistence payload shape. Expect FAIL.
- [ ] **Step 2: Implement lib + hook** → tests PASS.
- [ ] **Step 3: Build component** — ring from `motion` with `strokeDasharray`, round caps, centered digits (`text-box: trim-both cap alphabetic` where supported), completion pulse; reduced motion → static ring. Typecheck PASS.
- [ ] **Step 4: Gate** — start timer, pause, reload app, state restored; ring animates; reduced motion static. Record.
- [ ] **Step 5: Commit** `git commit -m "feat: per-task pomodoro timer with persisted state"`

---

## Task 7: Extra — Attachments

**Files:**
- Create: `src/components/AttachmentList.tsx`, `src/hooks/useAttachments.ts`
- Modify: `src-tauri/src/commands.rs` (real file copy + open), `src-tauri/capabilities/default.json` (dialog + scoped fs), `src-tauri/tauri.conf.json`
- Test: `src/hooks/useAttachments.test.ts` (mocked repo), Rust test in `commands.rs`

**Interfaces:**
- Consumes: attachment repository methods, Tauri dialog plugin.
- Produces: `AttachmentList({ taskId })` — attach button (native file picker), list of attachments with name/size/type, open on tap, remove with animated exit.

- [ ] **Step 1: Failing tests** — hook maps repo results, remove calls correct command, open resolves scoped path. Expect FAIL.
- [ ] **Step 2: Extend Rust commands** — `add_attachment` copies picked file into `app_data/attachments/<task_id>/<id>_<name>` and inserts row; `open_attachment` returns the path; `remove_attachment` deletes file + row. Parameterized SQL only. Rust test PASS (temp dir).
- [ ] **Step 3: Configure capabilities** — dialog `open`, fs scope to `$APPDATA/attachments/**`. Verify `cargo check` PASS.
- [ ] **Step 4: Implement hook + component** — tests PASS; typecheck PASS.
- [ ] **Step 5: Gate** — attach a file in the running app, reopen it, remove it; verify file actually lands in app-data and is cleaned up. Record.
- [ ] **Step 6: Commit** `git commit -m "feat: local task attachments with scoped file access"`

---

## Task 8: Extra — Home widgets (honest feasibility layer)

**Files:**
- Create: `docs/design/widget-feasibility.md`, plugin/native files per verified capability
- Modify: `src-tauri/tauri.conf.json` only if a supported plugin path is confirmed

**Context:** A Tauri WebView cannot render an OS home-screen widget. This task delivers the achievable version and documents the limit honestly. Research from `docs/android-toolchain-widgets-research.md` decides the exact mechanism (likely: Android Glance/Kotlin widget reading a shared JSON snapshot written by the app into a shared file or ContentProvider; Windows/Linux = no launcher widget from WebView, offer a native tray flyout or document why not).

- [ ] **Step 1: Read the widget research doc** and write `widget-feasibility.md` with the verified per-platform mechanism, what will ship, and what will not. If the research says a widget is impossible on a target, state it — do not fake it.
- [ ] **Step 2: Implement the feasible widget(s)** per that doc, with a Rust command that writes a small `today_tasks.json` snapshot the native side reads. Test the snapshot writer in Rust.
- [ ] **Step 3: Gate** — at minimum the snapshot updates when tasks change; if an Android widget is feasible, verify it renders on emulator. Record honestly in SUMMARY.md.
- [ ] **Step 4: Commit** `git commit -m "feat: home widget data bridge with verified platform scope"`

---

## Task 9: Polish & accessibility

**Files:** Modify components from Tasks 3–7, `src/styles.css`, docs.

- [ ] **Step 1:** Keyboard navigation — Tab order through sidebar/filters/list/editor; Enter/Space activate controls; Escape closes dialogs. Test with Testing Library user-event for editor focus and Escape.
- [ ] **Step 2:** Accessible names — every icon button has `aria-label`; lists use semantic roles; priority/due exposed as text not just color. Add assertions to component tests.
- [ ] **Step 3:** Responsive — phone-width (358px) layout: sidebar collapses to a drawer, task rows keep action/payoff whole (framing rules from stageshow). Screenshot at 390px and 1180px; fix overflow.
- [ ] **Step 4:** Contrast — verify text/surface pairs meet 4.5:1 in both themes using computed CSS values; record ratios in `docs/design/a11y.md`.
- [ ] **Step 5:** Reduced-motion full sweep — all four extras + core, no animation, all content visible (F4 recheck).
- [ ] **Step 6:** Commit `git commit -m "polish: keyboard, a11y, responsive and contrast pass"`

---

## Task 10: Packaging — Windows .exe

**Files:** `src-tauri/icons/*`, GitHub Actions workflow for Windows, `docs/PACKAGING.md`

- [ ] **Step 1:** Generate icons (512×512 PNG + .ico) from the Astryx-neutral logo design; place in `src-tauri/icons/`. Use a simple text wordmark, no invented brand mark.
- [ ] **Step 2:** Run `npm run tauri build` locally. Expect NSIS `.exe` installer + portable `.exe` in `src-tauri/target/release/bundle/`. If build fails, fix compiler errors and rerun until green.
- [ ] **Step 3:** Verify installer launches the app; record artifact paths + sizes in SUMMARY.md.
- [ ] **Step 4:** Commit `git commit -m "build: windows NSIS and portable exe artifacts"`

---

## Task 11: Packaging — Linux .AppImage (CI)

**Files:** `.github/workflows/linux.yml`, docs update

- [ ] **Step 1:** Write workflow: `ubuntu-latest`, checkout, setup Node 22 + Rust, `npm ci`, `npm run tauri build -- --target x86_64-unknown-linux-gnu`, upload `*.AppImage` as artifact. Pin action versions.
- [ ] **Step 2:** Run the workflow (push to a branch only after explicit confirm — for now use `act` if available, or validate YAML with a local parser and document that the real run needs a push). Do not push without confirm.
- [ ] **Step 3:** Record the exact command and expected artifact path in `docs/PACKAGING.md`.
- [ ] **Step 4:** Commit `git commit -m "ci: linux AppImage build workflow"`

---

## Task 12: Packaging — Android .apk + toolchain

**Files:** `docs/android-setup.md`, Android project files from `tauri android init`

- [ ] **Step 1: Prerequisite audit (Review Focus F5)** — verify JDK 17, Android SDK platform + build-tools + NDK, Rust targets `aarch64-linux-android`/`armv7-linux-androideabi`/`i686-linux-android`/`x86_64-linux-android`, `ANDROID_HOME`/`ANDROID_SDK_ROOT`/`JAVA_HOME`. Write exact missing items + install commands to `docs/android-setup.md`. Do not claim an APK before this passes.
- [ ] **Step 2:** Set env vars (user-level, not machine-wide without confirm) or export in the build shell; run `npm run tauri android init`.
- [ ] **Step 3:** Run `npm run tauri android build`. Fix errors until an APK is produced at `src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release-unsigned.apk` (or per CLI output).
- [ ] **Step 4: Handoff** — write install instructions (`adb install -r <apk>` or "open APK on phone, enable unknown sources") to `docs/android-setup.md`. Tell Manuel the APK path and that phone testing is his. Record artifact size + hash.
- [ ] **Step 5: Commit** `git commit -m "build: android APK artifact and setup instructions"`

---

## Task 13: Docs & final verification

**Files:** `README.md`, `SUMMARY.md`, `docs/design/a11y.md`, `docs/PACKAGING.md`, `docs/android-setup.md`

- [ ] **Step 1:** Run the full suite: `npm ci && npm run typecheck && npm test && npm run build && cargo check --manifest-path src-tauri/Cargo.toml && cargo test --manifest-path src-tauri/Cargo.toml`. All green.
- [ ] **Step 2:** Verification-before-completion: for each of the three artifacts, record path, size, hash (where produced), and launch status. Do not claim an artifact that does not exist.
- [ ] **Step 3:** Update `README.md` with features, per-platform build commands, and the honest widget scope. Update `SUMMARY.md` to DONE with all paths.
- [ ] **Step 4:** Final Codex critic pass — hand the full diff to the Codex critic, collect adjustments, fix, re-verify.
- [ ] **Step 5:** Present results to Manuel. No commit/push/release beyond the per-task commits already made without a separate confirm.
