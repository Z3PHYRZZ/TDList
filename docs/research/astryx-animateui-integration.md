# Astryx + animate-ui — integration research (TDList)

Area key: `astryx-animateui`. Date: 2026-11-17.

## Verdict up front

The plan in `SUMMARY.md` is factually wrong on three points:

1. `@animate-ui/react@2.4.6` does **not** use Tailwind CSS, does **not** ship a Tailwind plugin, does **not** require `tailwindcss-animate`, and does **not** need a `content` glob into `node_modules/@animate-ui`.
2. "Theme animate-ui components via Astryx `neutralTheme` CSS variables" is not coherent as stated. animate-ui primitives are animated *structural* primitives from Radix UI / Base UI / React Aria. They carry no visual theme. The visual layer in the animate-ui ecosystem lives in generated shadcn/ui components (`@shadcn/react` is a peer dep), not in animate-ui itself.
3. The Astryx 0.7.16 Tailwind recipe is Tailwind **v4 CSS-first** (`@import "tailwindcss"`, `@theme`, `@layer` statements). It is not the Tailwind v3 `tailwind.config.ts` + `preflight: false` mental model the plan assumed.

**Recommendation:** drop Tailwind from TDList. Follow the proven Pulse pipeline: Astryx pre-built CSS + `astryxStylex` Vite plugin + `Theme`/`LayerProvider`. Use animate-ui primitives as animated structure, wrapped in/styled by Astryx.

---

## Evidence

### Ground truth on disk

| Source | Fact |
| --- | --- |
| `D:/GitHub/Pulse/package.json` | astryx core/theme-neutral `0.7.16`, stylex `0.19.0`, react `19.2.0`, vite `8.3.8`. No Tailwind, no animate-ui. |
| `D:/GitHub/Pulse/vite.config.ts` | Uses `astryxStylex({...})` from `@astryxdesign/build/vite` + `react()`. `runtimeInjection: false`, `stylexPrefix: 'x'`, `classNamePrefix: 'p'`, alias for `tokens.stylex.ts`, `unstable_moduleResolution: {type: 'commonJS'}`. |
| `D:/GitHub/Pulse/src/styles.css` | Declares `@layer reset, astryx-base, astryx-theme, product;` then imports the three Astryx stylesheets, then `@layer product { ... }`. |
| `D:/GitHub/Pulse/src/App.tsx` | `<Theme theme={neutralTheme} mode={...}><LayerProvider>...`. |
| `D:/GitHub/_astryx/packages/core/README.md` | Vite setup: three CSS imports, no build plugin needed for pre-built dist. Separate *Next.js + Tailwind* recipe uses CSS-first Tailwind v4 layers. |
| `npm view @animate-ui/react@2.4.6 exports --json` | Only `"./*": {"types":"./dist/*/index.d.ts","default":"./dist/*/index.js"}` and `"./package.json"`. **No root export.** |
| `npm view @animate-ui/react@2.4.6 peerDependencies` | react ^19, react-dom ^19, motion ^14, radix-ui ^1.6, @base-ui/react ^1.8, react-aria-components ^1.21, shiki ^4.5, input-otp ^1.5, @shadcn/react ^0.3.1, embla-carousel, @floating-ui/react. No Tailwind entry. |
| Unpacked tarball `dist/` scan | **Zero Tailwind utility classes.** Only identifier strings like `animate-ui-base-ui-drawer` (data-attribute values) and bare `flex`/`grid` inside internal helper code. No `bg-*`, `text-*`, `rounded-*`, `animate-*` utilities to scan for. |

Public docs: `https://github.com/imskyleen/animate-ui` README matches the tarball — swap-import only, points to `https://animate-ui.com`; the docs path `/docs/getting-started/installation` returns 404. `https://astryx.atmeta.com` is a landing page with no Tailwind/@layer bodies. The authoritative Astryx source is the on-machine README.

### Real import specifiers (from tarball `dist/`, no invented names)

`@animate-ui/react` has **no root barrel**. Every import is a subpath:

```tsx
import { Dialog, Accordion, Tabs, Tooltip } from '@animate-ui/react/primitives/radix-ui';
import { Dialog } from '@animate-ui/react/primitives/radix-ui/dialog';       // Accordion, AlertDialog, Checkbox, Collapsible, ContextMenu, Dialog, Drawer, DropdownMenu, HoverCard, Menubar, NavigationMenu, Popover, Progress, RadioGroup, Select, Slider, Switch, Tabs, Toggle, ToggleGroup, Tooltip
import { Dialog } from '@animate-ui/react/primitives/base-ui/dialog';       // + Combobox, PreviewCard, Toast, Menu, Menubar...
import { Switch } from '@animate-ui/react/primitives/react-aria';          // Checkbox, ComboBox, ListBox, Menu, Modal, Popover, ProgressBar, Radio, SelectValue, Slider, TagGroup, ToggleButton, Tooltip...
import { Button } from '@animate-ui/react/primitives/buttons/button';
import { CopyButton } from '@animate-ui/react/primitives/buttons/copy';
import { Fade, Fades } from '@animate-ui/react/primitives/effects/fade';
import { TypingText, TypingTextCursor } from '@animate-ui/react/primitives/texts/typing';
import { AnimateUIProvider } from '@animate-ui/react/provider';
```

Direct-entry groups (no subfolders): `avatar-group`, `bottom-navigation`, `carousel`, `code-block`, `cursor`, `github-stars`, `input-otp`, `motion-grid`, `pagination`, `pinned-list`, `questionnaire`, `scroll-progress`, `sidebar`, `slot`, `spring`, `tabs`, `tooltip`, `icons`.

---

## 1. Exact CSS import order (recommended, no Tailwind)

`src/styles.css`:

```css
@layer reset, astryx-base, astryx-theme, product;

@import '@astryxdesign/core/reset.css';          /* @layer reset */
@import '@astryxdesign/core/astryx.css';         /* @layer astryx-base */
@import '@astryxdesign/theme-neutral/theme.css'; /* @layer astryx-theme */

@layer product {
  :root { font-family: var(--font-family-body); color: var(--color-text-primary); background: var(--color-background-body); }
  *, *::before, *::after { box-sizing: border-box; }
  html, body, #root { margin: 0; height: 100%; }
  /* TDList app rules here */
}
```

`src/main.tsx` imports `./styles.css` before render. `src/App.tsx` wraps in `<Theme theme={neutralTheme} mode={...}><LayerProvider>`.

If Tailwind is later adopted, the only coherent Astryx 0.7.16 order is the CSS-first one from the core README — **not** `tailwind.config.ts`:

```css
@layer reset, theme, base, astryx-base, astryx-theme, components, utilities;
@import 'tailwindcss/theme.css' layer(theme);
@import 'tailwindcss/preflight.css' layer(base);
@import '@astryxdesign/core/reset.css';
@import '@astryxdesign/core/astryx.css';
@import '@astryxdesign/theme-neutral/theme.css';
@import '@astryxdesign/core/tailwind-theme.css'; /* @theme reference inline bridge */
@import 'tailwindcss/utilities.css' layer(utilities);
```

The bridge gives `bg-surface`, `text-primary`, `border-border`, `rounded-lg`, `shadow-md` mapped to Astryx custom properties. `tailwind-theme.css` exists in the published package per README; **Pulse has no `node_modules` installed**, so it was not verified on disk here.

## 2. tailwind.config.ts

**Not needed — file should not exist in the recommended setup.** The plan's `preflight: false` + `content` globs + `tailwindcss-animate` plugin came from a Tailwind v3 mental model. animate-ui 2.4.6 has no classes for a content glob to reach; its animations are inline Motion animations. `tailwindcss-animate` is not in any peer or direct dependency.

## 3. Theming animate-ui with Astryx variables

`neutralTheme` is a set of CSS custom properties applied by `<Theme>`. To use it with animate-ui:

- animate-ui primitives are unstyled by design — they expose parts (`Root`, `Content`, `Trigger`, `Item`, `Indicator`, `Portal`, `Overlay`) exactly like their upstream library, plus Motion animations.
- Apply Astryx visuals in two ways: (a) pass `className` on the primitive parts referencing Astryx tokens, e.g. `className="rounded-lg bg-surface text-primary"` if Tailwind bridge is adopted, or a plain CSS class in `@layer product` using `var(--color-*)`; (b) wrap primitives inside Astryx components (`Card`, `Button`, `Stack`) so the Astryx visual shell supplies styling.
- `data-state` / `data-*` attributes from Radix/Base/React Aria are the animation hooks; Astryx tokens work for colors, radius, shadows, spacing. There is no automatic bridge.
- Do **not** run `@animate-ui/cli animate all` unless you want the generated shadcn/ui look — that generator injects Tailwind class names into your source, which is exactly the coupling we are avoiding.

## 4. Breakage risks — Tailwind utilities vs StyleX-compiled Astryx

| Risk | Mechanism | Mitigation |
| --- | --- | --- |
| Cascade inversion | Native `@layer` order decides winners regardless of specificity. Astryx README warns: a `@layer` line below the Tailwind import "silently inverts the cascade". Utilities before `astryx-base` lose every override. | Declare the full `@layer` statement once, first line, in the exact order. Never reorder imports. |
| Specificity tie | StyleX atomic classes and Tailwind utilities are both specificity 0-1-0. Without layer separation, last-in-source wins — brittle across builds. | Keep layers; never mix un-layered utilities with layered StyleX output. |
| Silent style loss | Pulse sets `runtimeInjection: false`; styles come from the `astryxStylex` Vite transform. If the plugin or the `tokens.stylex.ts` alias is missing, Astryx components render unstyled with no error. | Copy Pulse's `vite.config.ts` verbatim; verify a themed window at Phase 1 gate. |
| `@theme reference inline` fidelity | The Astryx Tailwind bridge is documented but not locally verified (no installed `node_modules`). Utility mappings could differ in 0.7.16. | Skip Tailwind entirely; use `var(--color-*)` in plain CSS. |
| Duplicatereset | Tailwind preflight and Astryx `reset.css` both normalize. `preflight: false` in v3 avoided double reset; in v4 the fix is `layer(base)` + order. | Recommended setup uses no Tailwind at all. |
| Peer-dep drift | animate-ui peers are broad (radix-ui, @base-ui/react, react-aria-components). Installing only `@animate-ui/react` and importing a Radix primitive fails at runtime if `radix-ui` is absent. | Install the peer matching the primitives actually imported. For Radix path: `radix-ui` + `motion`. |

## Corrected minimal recipe

```bash
npm install @astryxdesign/core@0.7.16 @astryxdesign/theme-neutral@0.7.16 \
  @stylexjs/stylex@0.19.0 @animate-ui/react@2.4.6 radix-ui motion@14.14.0 \
  react@19.2.0 react-dom@19.2.0
npm install -D @astryxdesign/build@0.7.16 @astryxdesign/cli \
  @stylexjs/babel-plugin@0.19.0 @stylexjs/unplugin@0.19.0 \
  @vitejs/plugin-react@6.0.0 typescript@5.9.3 vite@8.3.8
```

Then copy Pulse's `vite.config.ts`, `src/styles.css`, `src/main.tsx`, `src/App.tsx` (Theme + LayerProvider) as the foundation. Add animate-ui only as needed:

```tsx
import { Dialog } from '@animate-ui/react/primitives/radix-ui/dialog';
import { Fade } from '@animate-ui/react/primitives/effects/fade';

<Dialog.Root>
  <Dialog.Trigger className="td-trigger">New task</Dialog.Trigger>
  <Dialog.Portal>
    <Dialog.Overlay className="td-overlay" />
    <Dialog.Content className="td-dialog">
      <Fade>
        <Dialog.Title>New task</Dialog.Title>
      </Fade>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
```

`td-*` classes defined in `@layer product` using Astryx `var(--color-*)`, `var(--radius-*)`.

## Open item

Codex adversarial critique was requested and dispatched to the shared Codex runtime at 2026-11-17T10:26Z (thread `01a1e908...`). As of delivery the runtime had three queued tasks and the critique was still in `phase: starting`. A background monitor was left armed to emit when its output lands. No Codex verdict is represented above as received.
