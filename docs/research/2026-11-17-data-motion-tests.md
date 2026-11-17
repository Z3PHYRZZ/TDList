# TDList — Data Layer, Motion Architecture & Test Strategy

**Date:** 2026-11-17
**Status:** Research blueprint for Phase 1/2; sources cited inline
**Area key:** data-motion-tests
**Design doc:** `docs/superpowers/specs/2026-11-17-tdlist-design.md` (approved 2026-11-17)

> Answers five questions against primary sources: (1) SQL schema + recurrence logic, (2) typed repository over Tauri `invoke`, (3) verified animate-ui primitive → interaction map, (4) global `prefers-reduced-motion`, (5) named-file test plan. Facts cite their source; inferences are marked.

> **Cross-agent correction (2026-11-17):** the approved design doc's D2 claims animate-ui ships Tailwind classes and needs `tailwind.config.ts` (`preflight: false`). The `astryx-animateui` researcher disproved this from the same tarball: animate-ui 2.4.6 ships **no Tailwind classes**, no plugin, and its animations are inline Motion. Recommendation there: drop Tailwind, follow the Pulse StyleX pipeline. My motion mapping below is unaffected (it uses subpath imports + `motion` directly); the CSS/styling layer is that other agent's area. **Open question Q5:** amend the design doc's D2 accordingly before Phase 1.

---

## 0. Source ledger

| # | Claim source | How verified |
| --- | --- | --- |
| S1 | `@animate-ui/react@2.4.6` export map + contents | `npm view` + `npm pack @animate-ui/react@2.4.6` and read `package.json` / `dist/**/index.d.ts` from the tarball |
| S2 | Reduced-motion API in animate-ui | `dist/utils/motion/index.d.ts` + `dist/utils/motion/index.js` + `dist/provider/index.d.ts` in the same tarball |
| S3 | animate-ui component names (Tabs, Sidebar, Spring, etc.) | `dist/primitives/**/index.d.ts` in the tarball |
| S4 | dependency versions available on npm | `npm view <spec> version` (2026-11-17) |
| S5 | schema/tables/features | approved design doc §4 |
| S6 | Tauri command/plugin model | `@tauri-apps/api@2.12.5`, `@tauri-apps/plugin-sql@2.6.0` published packages; design doc D3 |

---

## 1. Verified `@animate-ui/react@2.4.6` export map

The package exports a **wildcard subpath map** (S1):

```json
{
  "./*": {
    "types": "./dist/*/index.d.ts",
    "default": "./dist/*/index.js"
  },
  "./package.json": "./package.json"
}
```

Consequence: **there is no root barrel import** like `import { Tabs } from '@animate-ui/react'`. Every import is a subpath. There are **three family entrypoints** plus standalone primitives.

### 1.1 Standalone top-level entrypoints (verified `dist/<name>/index.d.ts`, S1/S3)

`icons`, `provider`, and these under `primitives/`:

`avatar-group`, `base-ui`, `bottom-navigation`, `carousel`, `code-block`, `cursor`, `github-stars`, `input-otp`, `motion-grid`, `pagination`, `pinned-list`, `questionnaire`, `radix-ui`, `scroll-progress`, `sidebar`, `slot`, `spring`, `tabs`, `tooltip`.

### 1.2 Grouped families

Each family re-exports its children. Full child sets (verified, S1):

- **base-ui** (24): accordion, alert-dialog, checkbox, collapsible, combobox, context-menu, dialog, drawer, menu, menubar, navigation-menu, popover, preview-card, preview-link-card, progress, radio, radio-group, select, slider, switch, tabs, toast, toggle, toggle-group, tooltip.
- **radix-ui** (22): accordion, alert-dialog, checkbox, collapsible, context-menu, dialog, drawer, dropdown-menu, hover-card, menubar, navigation-menu, popover, preview-link-card, progress, radio-group, select, slider, switch, tabs, toggle, toggle-group, tooltip.
- **react-aria** (18): checkbox, combo-box, disclosure, list-box, menu, modal, popover, preview-link-card, progress-bar, radio-group, select, slider, switch, tabs, tag-group, toggle, tooltip.

Import paths resolve as `@animate-ui/react/primitives/<family>/<child>` or the family barrel `@animate-ui/react/primitives/<family>`. **Recommendation:** import the individual child subpath, not the family barrel — the barrel `export * from "@base-ui/react"` pulls peer modules and hurts tree-shaking.

### 1.3 Peer dependencies that must be installed (verified, S1)

`react ^19`, `react-dom ^19`, `motion ^14`, `radix-ui ^1.6`, `@base-ui/react ^1.8`, `@shadcn/react ^0.3.1`, `input-otp`, `embla-carousel`, `embla-carousel-react`, `@floating-ui/react`, `react-aria-components`, `shiki ^4.5`.

**Risk R1:** animate-ui 2.4.6 has a heavy peer surface. Since TDList only uses base-ui primitives, install only the peers those primitives need (`@base-ui/react`, `motion`, `react`, `react-dom`) and let npm report any missing peers at install; do not blanket-install all 12 unless a used primitive demands it. Verify with `npm install` output rather than assuming.

---

## 2. Refined SQL schema (SQLite, via `@tauri-apps/plugin-sql`)

### 2.1 Design goals

- Stable IDs across devices (no sync today, but avoid integer autoincrement that would break future merge).
- Time in **Unix ms INTEGER**, UTC (S5).
- Recurrence = rule on a task; **instances are generated**, not stored, to avoid a row-per-day blowup and to keep "complete once vs. series" semantics explicit.
- Cheap indexes for the three hot queries: list by due date, list by completion/status, calendar month range.

### 2.2 DDL (migration `001_init.sql`)

```sql
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS tasks (
  id            TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  notes         TEXT NOT NULL DEFAULT '',
  due_at        INTEGER,                        -- UTC unix ms, nullable
  priority      INTEGER NOT NULL DEFAULT 0,     -- 0 none | 1 low | 2 med | 3 high
  tags_json     TEXT NOT NULL DEFAULT '[]',     -- JSON array of tag strings
  completed     INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0,1)),
  completed_at  INTEGER,                        -- UTC unix ms, nullable
  recurrence    TEXT CHECK (recurrence IS NULL OR recurrence IN ('daily','weekly','monthly')),
  recurrence_interval INTEGER NOT NULL DEFAULT 1 CHECK (recurrence_interval >= 1),
  recurrence_until INTEGER,                     -- UTC unix ms, nullable
  sort_order    INTEGER NOT NULL DEFAULT 0,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS attachments (
  id         TEXT PRIMARY KEY,
  task_id    TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  path       TEXT NOT NULL,                     -- relative to app-data/attachments
  mime       TEXT,
  size       INTEGER NOT NULL CHECK (size >= 0),
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS pomodoro_state (
  task_id      TEXT PRIMARY KEY REFERENCES tasks(id) ON DELETE CASCADE,
  phase        TEXT NOT NULL CHECK (phase IN ('focus','break')),
  remaining_ms INTEGER NOT NULL CHECK (remaining_ms >= 0),
  updated_at   INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tasks_due_at        ON tasks(due_at);
CREATE INDEX IF NOT EXISTS idx_tasks_completed      ON tasks(completed, due_at);
CREATE INDEX IF NOT EXISTS idx_tasks_sort_order     ON tasks(sort_order);
CREATE INDEX IF NOT EXISTS idx_tasks_updated_at     ON tasks(updated_at);
CREATE INDEX IF NOT EXISTS idx_attachments_task_id  ON attachments(task_id);
```

Rationale (inference from query shapes):
- `idx_tasks_due_at` → home widget "today's tasks" + calendar month range (`due_at BETWEEN ? AND ?`).
- `idx_tasks_completed` → active/completed filter lists.
- `sort_order` index → manual reorder list rendering.
- FK cascade keeps attachments/pomodoro from orphaning (S5).

### 2.3 Recurrence — next-occurrence logic

**Model:** each recurring task is a template row. Completing it via the UI calls `complete_task(id, occurrence_date)`. For a recurring task the command creates the **next occurrence as a new row** (new `id`, `due_at` advanced) and leaves the original marked complete with its `completed_at`. This matches S5 "completion timestamps" and keeps history. Alternative "skip" advances without completing.

Pure helper in Rust (`src/recurrence.rs`) and mirrored in TS (`src/data/recurrence.ts`) for unit testing + UI display:

```
next_occurrence(due_at, rule, interval, from) -> Option<i64>:
  if rule is none -> None
  if due_at is null -> None (cannot anchor)
  if recurrence_until set and candidate > until -> None
  daily:   advance by interval * 86_400_000 ms in UTC, skipping forward until > from
  weekly:  advance by interval * 7 * 86_400_000 ms, keeping weekday, until > from
  monthly: advance by interval calendar months in UTC, clamped to end-of-month
```

**Monthly clamping is the load-bearing edge case** (inference, high risk R2): Jan 31 + 1 month must be Feb 28/29, not Mar 3. Implement by: take year/month of anchor + interval; compute last day of target month via `(year, month+1, 0)`; set day = min(anchor_day, last_day). Use a UTC date library in Rust (`chrono`) rather than hand-rolled ms math, because `+30 days` is wrong for months.

**DST / timezone:** store UTC ms; "daily" means fixed 86,400,000 ms, so across DST a 09:00 local task can drift to 08:00/10:00 local. Decision needed (open question Q1): keep fixed-UTC daily (simple, deterministic) vs. keep local wall-clock time (needs the device timezone and `chrono-tz`). Default: fixed UTC, document it.

**Completed-series semantics** (open question Q2): when a recurring task is edited, do edits apply to the template only? Default: template only; existing generated rows are independent.

---

## 3. TypeScript repository interface (typed commands over `invoke`)

**Boundary rule (S5/S6):** React never writes SQL. The frontend calls a typed repository; each method maps 1:1 to a Tauri `#[tauri::command]` registered in Rust. SQL lives in Rust. `invoke` is wrapped once so errors are typed.

### 3.1 Rust commands (`src-tauri/src/commands.rs`)

```
list_tasks() -> Vec<TaskDto>
get_task(id) -> Option<TaskDto>
create_task(input: CreateTaskInput) -> TaskDto
update_task(id, input: UpdateTaskInput) -> TaskDto
delete_task(id) -> ()
complete_task(id, occurrence: Option<i64>) -> TaskDto      // spawns next occurrence if recurring
reorder_tasks(ordered_ids: Vec<String>) -> ()              // transaction: set sort_order = index
list_attachments(task_id) -> Vec<AttachmentDto>
add_attachment(input) -> AttachmentDto
delete_attachment(id) -> ()
get_pomodoro_state(task_id) -> Option<PomodoroDto>
upsert_pomodoro_state(input) -> ()
```

`lib.rs` registers all with `.invoke_handler(generate_handler![...])`. Migration runs at startup via a `Mutex<Connection>` created once and injected with `tauri::State`.

### 3.2 Frontend types + repository (`src/data/types.ts`, `src/data/repository.ts`)

```ts
// src/data/types.ts
export type Priority = 0 | 1 | 2 | 3;
export type RecurrenceRule = 'daily' | 'weekly' | 'monthly' | null;

export interface Task {
  id: string; title: string; notes: string;
  dueAt: number | null; priority: Priority; tags: string[];
  completed: boolean; completedAt: number | null;
  recurrence: RecurrenceRule; recurrenceInterval: number;
  recurrenceUntil: number | null;
  sortOrder: number; createdAt: number; updatedAt: number;
}
export interface CreateTaskInput {
  title: string; notes?: string; dueAt?: number | null; priority?: Priority;
  tags?: string[]; recurrence?: RecurrenceRule; recurrenceInterval?: number;
  recurrenceUntil?: number | null;
}
export interface UpdateTaskInput extends Partial<CreateTaskInput> {}
export interface Attachment { id: string; taskId: string; name: string; path: string; mime: string | null; size: number; createdAt: number; }
export interface PomodoroState { taskId: string; phase: 'focus' | 'break'; remainingMs: number; updatedAt: number; }
```

```ts
// src/data/repository.ts
import { invoke } from '@tauri-apps/api/core';
import type { Task, CreateTaskInput, UpdateTaskInput, Attachment, PomodoroState } from './types';

export interface TaskRepository {
  list(): Promise<Task[]>;
  get(id: string): Promise<Task | null>;
  create(input: CreateTaskInput): Promise<Task>;
  update(id: string, input: UpdateTaskInput): Promise<Task>;
  remove(id: string): Promise<void>;
  complete(id: string, occurrence?: number): Promise<Task>;
  reorder(orderedIds: string[]): Promise<void>;
  listAttachments(taskId: string): Promise<Attachment[]>;
  addAttachment(input: Omit<Attachment, 'id' | 'createdAt'>): Promise<Attachment>;
  removeAttachment(id: string): Promise<void>;
  getPomodoro(taskId: string): Promise<PomodoroState | null>;
  setPomodoro(state: PomodoroState): Promise<void>;
}

async function call<T>(cmd: string, args: Record<string, unknown> = {}): Promise<T> {
  try { return await invoke<T>(cmd, args); }
  catch (e) { throw new RepositoryError(cmd, e); }
}
export class RepositoryError extends Error {
  constructor(public readonly command: string, public readonly cause: unknown) {
    super(`Tauri command ${command} failed`);
  }
}
export const repository: TaskRepository = {
  list: () => call('list_tasks'),
  get: (id) => call('get_task', { id }),
  create: (input) => call('create_task', { input }),
  update: (id, input) => call('update_task', { id, input }),
  remove: (id) => call('delete_task', { id }),
  complete: (id, occurrence) => call('complete_task', { id, occurrence }),
  reorder: (orderedIds) => call('reorder_tasks', { orderedIds }),
  listAttachments: (taskId) => call('list_attachments', { taskId }),
  addAttachment: (input) => call('add_attachment', { input }),
  removeAttachment: (id) => call('delete_attachment', { id }),
  getPomodoro: (taskId) => call('get_pomodoro_state', { taskId }),
  setPomodoro: (state) => call('upsert_pomodoro_state', { state }),
};
```

**Naming note (risk R3):** Tauri converts Rust `snake_case` command args to camelCase when called from JS only if the JS object uses camelCase matching the Rust parameter name after conversion. Verify at Phase 2 with a single `list_tasks` round-trip; if args do not bind, rename Rust params to camelCase or pass snake_case keys. This is the most likely first integration bug.

**Injection seam:** components depend on `TaskRepository` (interface), not the concrete object; tests inject a fake.

---

## 4. Motion architecture — verified primitive map

Verified names from S1/S2/S3. Import paths are subpath-exact.

| Interaction (design doc §3) | animate-ui primitive (verified export) | Import path | Notes |
| --- | --- | --- | --- |
| **Add task — spring entrance** | `Spring` / `SpringElement` (spring family) | `@animate-ui/react/primitives/spring` | Spring entrance; `spring.entrance` token exists (stiffness 200, damping 20) |
| **Complete — check animation + strike ease** | `Checkbox` + `Checkbox.Indicator` (base-ui) | `@animate-ui/react/primitives/base-ui/checkbox` | `AnimateUIProvider checkAnimation` = `'draw' \| 'pop'` controls the check glyph |
| **Delete — exit + collapse** | **Custom `motion`** — `<AnimatePresence>` + `motion.li` with `height` collapse | `motion/react` | No delete primitive; use `spring.height` token; `layout` for collapse |
| **Reorder — drag shared-layout** | **Custom `motion`** — `Reorder.Group`/`Reorder.Item` | `motion/react` | No reorder primitive in 2.4.6; persists via `repository.reorder()` |
| **Filter/sort reflow — stagger** | `spring.reflow` + `stagger.stack` tokens, applied via `motion` | `@animate-ui/react/primitives/spring` (tokens) + `motion/react` | stagger.stack is a function of index |
| **View/tab switch** | `Tabs`, `TabsList`, `TabsTrigger`, `TabsContents`, `TabsContent`, `TabsHighlight`, `TabsHighlightItem` (standalone tabs) | `@animate-ui/react/primitives/tabs` | Verified exports; highlight uses `spring.highlight` |
| **Sidebar open/close** | `Provider`, `Container`, `Gap`, `Highlight`, `TriggerIcon` (standalone sidebar) | `@animate-ui/react/primitives/sidebar` | `animateOnHover` prop exists |
| **Dialog / task editor** | `Dialog` (base-ui) | `@animate-ui/react/primitives/base-ui/dialog` | `spring.dialog`, `transition.overlay` |
| **Drawer / mobile filter** | `Drawer` (base-ui) | `@animate-ui/react/primitives/base-ui/drawer` | `transition.drawer`, `ease.drawer` |
| **Calendar drag-reschedule** | **Custom `motion`** — `motion.div drag` + drop hit-test, `spring.morph` on settle | `motion/react` | No calendar/drag-drop primitive; animation only, calendar grid is app code |
| **Pomodoro ring** | **Custom `motion`** — `motion.circle` with animated `strokeDashoffset`; `spring.progress` token | `motion/react` | No ring primitive; `progress` family is a linear progress, not a ring |
| **Empty state entrance** | `Spring` or `motion.div` with `spring.entrance` | `@animate-ui/react/primitives/spring` | No dedicated empty-state primitive |
| **Toast (task added/deleted)** | `Toast` (base-ui) | `@animate-ui/react/primitives/base-ui/toast` | `spring.toast` |
| **Reduced motion** | `AnimateUIProvider reducedMotion` + `ReducedMotionConfig` + `useShouldReduceMotion()` | `@animate-ui/react/provider`, `@animate-ui/react/utils/motion` | See §5 |

**Where the two systems meet:** animate-ui handles chrome (checkbox, tabs, dialog, drawer, sidebar, toast) and exports **motion tokens** (`spring`, `ease`, `transition`, `stagger`) from `@animate-ui/react/utils/motion` (verified: `useShouldReduceMotion`, `ReducedMotionConfig`, `createMotionTokens`, `spring`, `ease`, `transition`, `stagger`, `scale`, `shift`, `blur`, `rotate` are all exported from `dist/utils/motion/index.d.ts`, and the wildcard export map `./*` makes the public path `@animate-ui/react/utils/motion`). Custom `motion` components import the same tokens so both systems share the exact verified numeric feel — no need to hand-copy constants.

---

## 5. Global `prefers-reduced-motion` strategy

animate-ui has a **first-class** system (S2, verified from source):

- `AnimateUIProvider` accepts `reducedMotion?: 'user' | 'never' | 'always'` (verified `dist/provider/index.d.ts`). Default context = `'user'` (verified `ReducedMotionContext = React.createContext("user")`).
- `useShouldReduceMotion()` reads `window.matchMedia('(prefers-reduced-motion: reduce)')` via `useSyncExternalStore` with SSR fallback `false`, and returns `true` when setting is `'always'` or (`'user'` and OS prefers reduce); `'never'` forces full motion (verified `dist/utils/motion/index.js` lines 439–450).
- `ReducedMotionConfig` wraps children in a `MotionConfig` with `reducedMotion` set to `'reduce'`/`'full'` (verified lines 428–438). This is what actually tells `motion` to disable transforms.

**TDList wiring (single source of truth):**

```tsx
// src/motion/ReducedMotionProvider.tsx
import { AnimateUIProvider } from '@animate-ui/react/provider';
import { ReducedMotionConfig, useShouldReduceMotion } from '@animate-ui/react/utils/motion';
import { MotionConfig } from 'motion/react';

export function ReducedMotionProvider({ children }) {
  return (
    <AnimateUIProvider reducedMotion="user" tempo={1}>
      <ReducedMotionConfig>
        <MotionConfig reducedMotion="user">{children}</MotionConfig>
      </ReducedMotionConfig>
    </AnimateUIProvider>
  );
}
```

Layers:
1. **animate-ui primitives**: obey `AnimateUIProvider reducedMotion` + `ReducedMotionConfig` automatically.
2. **custom `motion` components**: `MotionConfig reducedMotion="user"` makes `motion` skip transform/layout animations globally while keeping opacity (accessible fade). For full "nothing moves", custom components read `useShouldReduceMotion()` and set `transition={{ duration: 0 }}` / skip `drag`.
3. **CSS** (Astryx + Tailwind): `@media (prefers-reduced-motion: reduce) { *,*::before,*::after { animation-duration: .01ms !important; transition-duration: .01ms !important; scroll-behavior: auto !important; } }`.

**Verification gate:** with OS reduce on, no transform animation, all content visible, tab focus has no stray motion, calendar drag disabled (drop still works via keyboard/date input fallback). `useShouldReduceMotion()` is the one boolean to branch custom logic on.

**Open question Q3:** Does TDList expose an in-app motion toggle? If yes, drive it by switching `AnimateUIProvider reducedMotion` between `'user'`/`'always'`/`'never'` and pass the same value to `MotionConfig`; the hook already handles all three.

---

## 6. Test plan — exact files and assertions

Stack (versions available, S4): Vitest `5.1.0`, `@testing-library/react` `16.3.3`, React `19.2.9`, Rust `cargo test`. Config: `vite.config.ts` `test: { environment: 'jsdom', setupFiles: ['./src/test/setup.ts'] }`; Tauri `invoke` mocked in setup so no native window is needed.

### 6.1 Vitest unit tests

| File | Asserts |
| --- | --- |
| `src/data/recurrence.test.ts` | `next_occurrence` daily/weekly/monthly forward from anchor; monthly Jan 31 → Feb 28 (leap year → 29); `recurrenceUntil` stops generation; null due → none; interval > 1 advances by N periods; fixed-UTC daily = 86,400,000 ms |
| `src/data/format.test.ts` | `formatDue()` local date/time, `formatRelative()` "today/tomorrow/overdue", priority label mapping, tag serialization round-trip |
| `src/data/filters.test.ts` | `filterTasks()` by status/search text (case-insensitive)/tag/priority; `sortTasks()` by due/priority/created/sort_order; combined filter+sort stability; empty input returns [] |
| `src/data/repository.test.ts` | each `repository` method calls `invoke` with exact command name + args; success returns typed data; `invoke` rejection becomes `RepositoryError` with `.command`; complete() passes occurrence; reorder() passes ordered array unchanged |

### 6.2 Component tests

| File | Asserts |
| --- | --- |
| `src/components/TaskRow.test.tsx` | renders title/due/priority; checkbox toggle calls repository.complete once; strike-through class applied when completed; reduced-motion mock → no transition style |
| `src/components/TaskEditor.test.tsx` | create vs edit modes; validation rejects empty title; submit calls create/update with mapped input; recurrence fields present |
| `src/components/TaskList.test.tsx` | list renders N rows; empty state shown at 0; reorder callback fires with new id order (mocked Reorder) |
| `src/components/CalendarView.test.tsx` | tasks land on correct day cells; drag-drop calls repository.update with new dueAt; keyboard reschedule fallback works |
| `src/components/PomodoroTimer.test.tsx` | 25/5 phase labels; start/pause/reset update state; ring `strokeDashoffset` reflects remaining ratio; persistence calls setPomodoro |

### 6.3 Rust tests (`src-tauri/src/`)

| File / location | Asserts |
| --- | --- |
| `commands.rs` `#[cfg(test)] mod tests` | each command round-trips through an in-memory DB (`sqlite::memory:`); create→list→update→delete; `complete_task` on a recurring task inserts next occurrence row; cascade delete removes attachments/pomodoro |
| `recurrence.rs` `#[cfg(test)] mod tests` | same monthly-clamp / interval / until cases as TS mirror, using `chrono`; parity test fixture (shared JSON vectors) against TS results |
| `migrations.rs` | `001_init.sql` applies to empty DB; indexes exist (`PRAGMA index_list`); re-running migration is idempotent |

### 6.4 E2E / manual (not automated in Vitest)

- `npm run tauri dev` WebView: light/dark, add/complete/delete/reorder, calendar drag, pomodoro, attachments, empty state, phone width — captured as screenshots.
- **Android:** Manuel tests the `.apk` on his own phone (design doc + SUMMARY decision). Phase 7 produces the artifact + install instructions; ANON does not claim device verification without the device.

---

## 7. Honest risks

| ID | Risk | Mitigation |
| --- | --- | --- |
| R1 | animate-ui 2.4.6 heavy peer surface; install may fail or bloat | Install minimal peers used; let `npm install` surface missing peers; verify before Phase 4 |
| R2 | Monthly recurrence clamping + leap year | Use `chrono` in Rust, shared parity fixtures with TS; dedicated tests |
| R3 | Tauri arg naming camelCase vs snake_case mismatch | One `list_tasks` round-trip gate at Phase 2 start |
| R4 | ~Motion tokens may not be publicly exported as a subpath in 2.4.6~ **Resolved during self-review:** tokens + hooks are publicly reachable at `@animate-ui/react/utils/motion` (wildcard `./*` map + verified `dist/utils/motion/index.d.ts`) | Import from that path directly; no hand-copied constants needed |
| R5 | No APK this session — no toolchain/JDK configured, artifact not built yet (SUMMARY §Next steps) | Phase 7 after Android toolchain gate; hand artifact to Manuel for phone testing |
| R6 | DST drift on "daily" recurrence | Default fixed-UTC + document; open question Q1 if wall-clock needed |
| R7 | animate-ui is MIT + Commons Clause | Product use permitted (design doc D2); do not redistribute components standalone |

## 8. Open questions for Manuel / Codex critique

- **Q1** Daily recurrence: fixed 24h UTC vs. local wall-clock across DST?
- **Q2** Editing a recurring task: template only, or propagate to generated instances?
- **Q3** In-app motion toggle, or OS preference only?
- **Q4** Should Phase 2 build a temporary JS-side SQL path to move faster, or keep strict Rust-command boundary from day one? (Recommendation: strict boundary — the repository interface is the whole point.)
- **Q5** Amend design doc D2 to drop Tailwind (animate-ui 2.4.6 has no Tailwind classes; use the Pulse StyleX pipeline). Cross-agent finding from `docs/research/astryx-animateui-integration.md`.

---

## 9. Scope note for this turn

Manuel's verbatim request: *"use my own phone to test .apk and other android related to the app only and proceed with the plan. ask codex to see and criticised what you do and mistake you make or need some adjustment."*

- **Proceed with the plan**: this research is the verified blueprint that precedes Phase 1; no code written yet per the approved doc's sequence.
- **APK on phone**: no artifact exists to test yet (R5); phone testing is Manuel's and belongs to Phase 7. This document does not fabricate device verification.
- **Codex critique**: this document is being handed to Codex for adversarial review; its findings will drive adjustments before Phase 1.
