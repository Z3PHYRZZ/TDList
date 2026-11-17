# SUMMARY — TDList

## Goal
One codebase → three targets: Windows `.exe`, Linux `.AppImage`, Android `.apk`. Motion-first to-do app built from scratch.

## Key IDs / paths
| Thing | Path |
| --- | --- |
| Repo | `D:\GitHub\TDList` |
| Design doc (APPROVED 2026-11-17) | `docs/superpowers/specs/2026-11-17-tdlist-design.md` |
| Astryx working reference | `D:\GitHub\Pulse\src`, `D:\GitHub\Pulse\src-tauri` |
| Astryx source | `D:\GitHub\_astryx` |
| animate-ui | `https://github.com/imskyleen/animate-ui` |
| Android SDK (present) | `C:\Users\Dodot\AppData\Local\Android\Sdk` |

## Locked decisions
- **Shell:** Tauri 2, React 19 + TypeScript, minimal Rust.
- **Storage:** local-only SQLite (`@tauri-apps/plugin-sql`). No sync, no account.
- **Motion:** literal `@animate-ui/react` components beside Astryx. Tailwind `preflight: false`; Astryx theme tokens mapped into Tailwind colors so light/dark switch together.
- **Scope (extended):** core CRUD + due/priority/tags/search/sort/recurrence + calendar drag-reschedule, Pomodoro, attachments, home widgets.
- **Android QA:** Manuel tests the APK on his own phone. I produce the artifact + install instructions.

## What's done
- 2026-11-17: design doc written, questions resolved, approved by Manuel.
- Environment recon: Node 26 / npm 11, Rust 1.99.1 present. Android SDK folder exists but `ANDROID_HOME`/`ANDROID_SDK_ROOT` unset; no JDK detected.
- 2026-11-17 research (`astryx-animateui`): `docs/research/astryx-animateui-integration.md`. Plan's Tailwind assumptions disproven — animate-ui 2.4.6 is Motion swap-import primitives, no Tailwind. Recommendation: follow Pulse StyleX pipeline, no Tailwind. Codex critique dispatched, pending in shared runtime.
- 2026-11-17: research blueprint written — `docs/research/2026-11-17-data-motion-tests.md`. Verified animate-ui 2.4.6 export map from the npm tarball (wildcard `./*`; base-ui/radix-ui/react-aria families; reduced-motion API at `@animate-ui/react/provider` + `@animate-ui/react/utils/motion`). Refined SQL schema + recurrence logic, typed Tauri repository, primitive→interaction map, reduced-motion strategy, named-file test plan. Self-review caught and fixed a wrong reduced-motion import path (now utils/motion). Codex adversarial critique requested; pending.
- 2026-11-17 research (`android-toolchain-widgets`): `docs/android-toolchain-widgets-research.md`. Verified stable Tauri CLI 2.12.5 template = AGP 9.3.1 / Gradle 9.6.1 / compileSdk+targetSdk 37. **JDK 17 is correct** (AGP 9 min JDK 17; my earlier JDK 21 suspicion was a bad search hit, discarded). Missing locally for APK: JDK, NDK, platform 37, cmdline-tools, 4 Rust Android targets, env vars. Widgets need native Kotlin/Glance — WebView cannot render them; desktop widgets not achievable from Tauri WebView. Codex critique dispatched (thread `01a1e90b-…`) but stalled in backend queue with the other Codex jobs.
- 2026-11-17 research (`tauri-scaffold-packaging`): `docs/tauri-scaffold-packaging-research.md`. Verified plugin-sql 2.6.0 API from npm tarball (`Database.load(path, {autoCreate?})`, `execute`, `select`, migrations via Rust `add_migrations` + optional conf preload). Versions via npm view / cargo info: CLI 2.12.5, plugin-sql 2.6.0, tauri 2.12.6, tauri-build 2.7.5, all rust-version 1.90. Self-critique caught and fixed missing `[lib] crate-type` for Android and NDK target list. Found docs/source drift on SQL base dir (AppConfig vs App). Codex critique attempted — its configured model (`particle-1:free`) stalled/timed out; no review returned.

## Next steps
1. Research workflow → verified implementation blueprint; Codex critique of plan.
2. Phase 1 foundation: scaffold Tauri 2 + React 19 + Astryx + animate-ui + Tailwind + plugin-sql. Gate: themed window launches.
3. Phase 2 data layer → Phase 3 core UI → Phase 4 motion → Phase 5 four extras → Phase 6 polish → Phase 7 packaging → Phase 8 docs.
4. Codex critic checkpoint after each phase; fix adjustments before next phase.
5. Windows `.exe` local; Linux `.AppImage` via CI; Android `.apk` after toolchain setup → hand to Manuel for phone testing.

## Notes
- No commit, push, or release without a separate confirm.

## Phase 1 — Foundation done (2026-11-17)
- Scaffolded Tauri 2 + React 19 + Astryx Neutral + animate-ui (+ radix-ui + motion), no Tailwind.
- Gate F1: dist has only local resources (0 remote CSS/font/script); F2: body bg = rgb(241,241,241) Astryx token, Figtree loaded, root renders.
- Checks: npm test 4/4, npm run typecheck PASS, npm run build PASS, cargo check PASS.
- Dimensional drawing blueprint: docs/design/blueprint/task-row-sheet.html.

## Phase 2 — Data layer done (2026-11-17)
- SQLite schema (tasks/attachments/pomodoro_state + indexes), rusqlite Db with Mutex, 9 Tauri commands, typed TS repository.
- Recurrence: UTC daily/weekly/monthly with month-end clamp.
- Gates: npm test 12/12, typecheck PASS, cargo test 2/2 PASS.
- Keyline icons (@keyline-icons/react 2.7.0) chosen for all UI icons.

## Phase 3 — Core UI done (2026-11-17)
- Astryx-token shell: sidebar, filters, task rows, editor, empty state; keyline icons throughout.
- Hooks: useTasks (optimistic + rollback), useFilters (pure applyFilters).
- Live Tauri gate: window renders themed empty state, DB connects (3 tables), no errors.
- Gates: npm test 22/22, typecheck PASS, cargo test 2/2, build PASS.

## Phase 4 — Motion layer done (2026-11-17)
- animate-ui Dialog (autofocus, keyboard-opened), Fade, motion/react AnimatePresence + layout springs for rows.
- Global reduced-motion: plain rows, no ghosts, all content visible (2/2 tests).
- Live gate: created task via UI dialog, persisted to SQLite; no overflow; themed.
- Gates: npm test 24/24, typecheck PASS, build PASS.

## Phase 5a — Calendar view done (2026-11-17)
- animate-ui Tabs List/Calendar, Monday-first month grid, drag-to-reschedule preserving time-of-day, reduced-motion fallback.
- Gates: npm test 29/29, typecheck PASS, build PASS.

## Phase 5b — Pomodoro done (2026-11-17)
- 25/5 phases, persisted per-task state, animated ring (round-cap arc), reduced-motion static.
- Gates: npm test 36/36, typecheck PASS, build PASS.

## Phase 5c — Attachments done (2026-11-17)
- Local file copy into app-data/attachments/<task>/<id>.<ext>, open + remove (file+row), dialog/fs/shell plugins + scoped capabilities.
- Fixed snake_case command arg binding bug found by parallel research (camelCase silently failed).
- Gates: npm test 39/39, cargo test 4/4, typecheck PASS, build PASS.
- Live native file-picker flow not automated; manual check remains for Manuel.

## Phase 5d — Widget bridge done (2026-11-17)
- Honest feasibility doc: Android Glance native widget possible; desktop OS widgets impossible from WebView (tray quick-view instead).
- today_tasks.json snapshot bridge with atomic write, refreshed on task mutations (best-effort). Rust tests 6/6.
- Gates: npm test 39/39, cargo test 6/6, typecheck PASS.

## Phase 6 — Polish/a11y done (2026-11-17)
- a11y 3/3, responsive 390/1180 no overflow, contrast 18.59:1 light / 17.22:1 dark, reduced-motion sweep.
- Security: task_id traversal blocked (safe_id + canonical containment); Rust tests 7/7.
- Gates: npm test 42/42, typecheck PASS, build PASS.

## Phase 7a — Windows exe done (2026-11-17)
- NSIS installer TDList_0.1.0_x64-setup.exe (4.0M) built, /S install verified, installed exe launches.
- Portable exe deferred (nsis target emits installer only).

## Phase 7b — Linux AppImage CI done (2026-11-17)
- Hardened workflow (SHA pins, fork gate, read-only token); YAML valid. No push → artifact awaits CI run.

## Phase 7a FINAL — Windows artifacts (2026-11-17, HEAD af924a9)
- Rebuilt from HEAD: NSIS setup 4,165,356 B + portable tdlist.exe 16,993,280 B.
- Both launch (title TDList). Hashes in artifacts/README.md.

## Windows artifacts refreshed from HEAD a622fc8 (full motion build)
- setup 4,163,481 B sha 91630105...; portable 16,993,792 B sha 4B3086B1...; both launch TDList.

## Windows artifacts refreshed (theme+margin fix)
- setup 4,162,318 B sha EC429AE9...; portable 16,995,328 B sha 3B89B7E5...; both launch TDList.
