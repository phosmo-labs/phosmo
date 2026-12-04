# Phosmo UI: foundation, tokens and components (plan)

Status: plan, 2026-12-04. Repo state checked against `main` @ 7fbf4c9 (Dec 1): create-solid template + demo (Counter, users, session), `App.css` with raw hex, no Tailwind, no ui-sdk, no icons, no fonts. Root `vite.config.ts` has the `TODO(tailwind)` for `sortTailwindcss`.

Hand this file to the agent together with: `docs/design/ui-library-decision.md`, `docs/design/typography-decision.md`, `docs/design/brand-colour.md` (the "Brand system" and "Colour system rules" of the logo decision), `docs/design/app-structure.md` (which components the screens need). Best copied into the repo (e.g. `docs/design/`, without business/fee details since the repo is public) so the skill can link to them. Agent reads `AGENTS.md` and `apps/web/AGENTS.md` first and uses the Solid 2.0 skills, never Solid from memory. Reference source: the `solid-ui-reference` repo via `/add-dir ../solid-ui-reference` (see `tech/solid-ui-reference-plan.md`).

## Already settled (not open anymore)

- **Headless layer:** ui-sdk (`@ui-sdk/solid` + `@ui-sdk/core`, peer `solid-js`/`@solidjs/web` ^2.0.0). Kobalte 2.0 stable is the fallback.
- **Location: inside `apps/web`, structured to be extractable** (decided 2026-12-04; briefly planned as `packages/ui`, reverted the same day). Components in `apps/web/src/components/ui/`, tokens and theme in `apps/web/src/styles/`. Tokens stay with the components: never split them across workspaces.
  - Why not a package yet: with one app, the only real gain is the hard boundary, and a lint rule gives most of it. The package wiring (Tailwind `@source`, Solid plugin compiling workspace `.tsx` in dev/SSR/build, test projects, lint overrides, peer deps) is the riskiest part of PR 1 on a young stack, and moving later is cheap if the folder stays self-contained.
  - **Extraction trigger:** a second consumer (docs site, another app) or the boundary leaking despite the lint rule. Then: move `components/ui` + `styles` to `packages/ui` (`@phosmo/ui`, source exports, Solid as peer dep) and do the four wiring steps above.
- **Fonts:** Instrument Sans (UI, tabular figures), Commit Mono cv02+cv03 (addresses/hashes/code only), Instrument Serif optional for hero. Self-hosted, Route A subset for Commit Mono.
- **Colour:** product accent E1 `#0587F0`, fixed. Neutral scale tinted with the accent hue. OKLCH, 12 steps. No raw hex in code. Price up `#4CD33F` / down `#FC3F79` (proposal). Chain colours only in chain badges. Brand materials (chrome, iridescent) never inside the product UI.
- **Accent fills (decided 2026-12-04):** white text on `#0587F0` is only 3.67:1, so solid fills under white text (buttons) use a darker E1 at the same hue, `oklch(55% 0.165 252)` (~`#0072CD`, 4.88:1), going darker on hover and press. `#0587F0` stays scale step 9: focus ring, highlights, brand moments.
- **Token names already exist** as Figma variables ("Phosmo / Product" in "Phosmo — Logo exploration"): `accent`, `accent-hover`, `accent-pressed`, `accent-fg`, `bg`, `surface`, `surface-2`, `border`, `text`, `text-muted`, `price-up`, `price-down`. Read them with the Figma MCP (`get_variable_defs`) and keep code and Figma in sync.
- **Dark and light:** both, equal priority (app-structure). Build dark first per component, but a component isn't done until light passes too.
- **Icons:** `@lucide/solid` behind `src/components/ui/icons`, Web3 Icons for chain/wallet logos.
- **Class helper: `cn` only** (npm `cn`, shadcn-ui/cn, MIT, zero dependencies; drop-in replacement for clsx + tailwind-merge, Tailwind v4). No clsx, no tailwind-merge, no cva/tailwind-variants: variants are plain typed objects in the wrapper (`const variants = { primary: "…", ghost: "…" } satisfies Record<Variant, string>`), joined with `cn`.
- **Radius:** one base variable, starting at **8px (`0.5rem`)**. shadcn's default is 10px (`0.625rem`); 9px (`0.5625rem`) and 10px are the alternatives. Not critical up front, since it's a single value to change later.

## Layout in `apps/web`

```
src/components/ui/        button.tsx, dialog.tsx, … (+ *.test.tsx next to each)
src/components/ui/cn.ts   the one cn everything uses
src/components/ui/icons/  re-exports the Lucide icons in use
src/styles/               app.css (entry), theme.css, tokens.css, base.css
src/styles/fonts/         Commit Mono subset woff2
```

**Boundary rules (keep it extractable):**

- Only `src/components/ui/**` may import `@ui-sdk/*` and `@lucide/solid`. Enforce with oxlint `no-restricted-imports` in the root `vite.config.ts` (rule for `apps/web/**`, an override turning it off for `apps/web/src/components/ui/**`). Check that Vite+'s oxlint supports it; if not, a small test that greps imports.
- `src/components/ui` imports only from itself and `src/styles`: no routes, router, `lib`, server code or app state.
- Pages and app components import `~/components/ui/<name>` (or the existing alias), never deep into a component's internals.
- App components (SeedCard, CommitBox, ScoreBreakdown) live in `src/components/seed/…` etc., not in `ui`.

## Versions to pin (exact, respecting the 2-day `minimumReleaseAge`)

| Package                                | Pin                                                                                                            |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `@ui-sdk/solid` + `@ui-sdk/core`       | `0.1.0-beta.24` (eligible from Dec 5 ~11:00 UTC), else `beta.23`; same for both, record in ui-library-decision |
| `tailwindcss` + `@tailwindcss/vite`    | `4.3.5`                                                                                                        |
| `cn`                                   | `0.5.2`                                                                                                        |
| `@lucide/solid`                        | `1.87.0` (from Dec 5), else `1.86.0`                                                                           |
| `@fontsource-variable/instrument-sans` | `5.3.0`                                                                                                        |
| `@fontsource/commit-mono`              | `5.3.0` (dev; only the source for the subset in `src/styles/fonts`)                                            |

Command shape: `vp add -E <pkg>@<version> --filter @phosmo/web` (`-D` for dev-only).

## Order of work

### PR 1 — `feat/ui-foundation` (one PR, no components yet)

One commit per step, `vp run ready` green after each. Stop after each step that changes the look so Timothy can check `/dev/ui`.

1. **Tailwind v4 + cn**: `@tailwindcss/vite` in `lazyPlugins` of `apps/web/vite.config.ts`; CSS entry `src/styles/app.css` (`@import "tailwindcss";` + theme), imported in `App.tsx`. Turn on `sortTailwindcss` (`stylesheet: "./apps/web/src/styles/app.css"`, `functions: ["cn"]`) in the root `vite.config.ts` and drop the TODO.
   - `src/components/ui/cn.ts`: `export { cn } from "cn"` works as long as all token names stay unambiguous.
   - **Gotcha:** `cn` can't tell a custom font-size name from a colour (`text-label` vs `text-muted`, both `text-*`), so it may drop one of them when merging. Use Tailwind's own size names (`text-xs`…`text-2xl`, redefined in `@theme`) to avoid config; if custom names are ever needed, register them with `createCn` from `cn/config` (`extend.classGroups["font-size"]`), same for custom shadow names. Add a small test that `cn("text-muted text-sm")` keeps both.
   - `cn build` (the Vite plugin for smaller bundles) is a later optimisation.
2. **Tokens** in `src/styles/tokens.css` (`@theme`):
   - `--color-*: initial;` first, so the default palette doesn't exist.
   - Scales: `accent-1…12` from `#0587F0`, `neutral-1…12` tinted with the same hue, plus small scales for `up`, `down`, `score-weak/fair/strong`.
   - Semantic layer on top (`bg`, `surface`, `surface-2`, `border`, `text`, `text-muted`, `accent*`, `price-up/down`, `score-*`, `focus-ring`, `danger`) pointing at scale steps, remapped per theme. Components only use semantic tokens. Scales are only for the token file and the workbench.
   - **Radius:** a single `--radius: 0.5rem` (8px). The rest of Tailwind's radius scale is derived from it (shadcn pattern), roughly `--radius-sm: calc(var(--radius) - 4px)`, `--radius-md: calc(var(--radius) - 2px)`, `--radius-lg: var(--radius)`, `--radius-xl: calc(var(--radius) + 4px)`. Components use only these names, never a fixed px value, so changing 8 → 9 → 10 px is one line. Pills/fully round (badges, avatars, switch) stay `rounded-full` regardless.
   - Also: spacing (Tailwind's spacing base, not a custom one), type ramp with line heights (Tailwind's size names), shadows/elevation, z-index layers (dropdown < sticky < overlay < dialog < toast < tooltip), motion durations and easings.
   - Score tints: Weak/Fair/Strong must differ in **lightness**, not just hue (lists show no word). Check with a colour-blindness simulation on the workbench. Keep Weak clearly separate from `price-down` (both reddish).
3. **Theme switching without a flash under SSR**: `data-theme="dark|light"` on `<html>`, `@custom-variant dark` on that attribute (in `theme.css`). The theme comes from a cookie that `Document.tsx` reads on the server, with `prefers-color-scheme` as the default when no cookie is set. No localStorage script. Check how `Document` gets at the request (`getRequestEvent` or similar, see the skills).
4. **Fonts + base layer, demo cleanup**:
   - `@font-face` in `theme.css`: Instrument Sans variable latin (fontsource), Commit Mono subset per typography-decision Route A in `src/styles/fonts`; `font-synthesis: none`; `tabular-nums` for numbers; preload Instrument Sans in `Document.tsx`.
   - `base.css`: body bg/text from tokens, a global `:focus-visible` ring token, `prefers-reduced-motion` turns motion tokens to ~0, selection colour, `scrollbar-gutter: stable` (helps with the scroll-lock jump).
   - Delete `App.css`; restyle the demo nav with tokens (keep the demo routes until real pages replace them, per AGENTS.md).
5. **`/dev/ui` workbench** (see below): token swatches with contrast values, theme and radius toggles, empty component sections.
6. **Boundary lint rule** (see Layout).
7. **Brief as a skill**: `.claude/skills/phosmo-ui/SKILL.md` (hand-written; `skills:sync` only touches the Solid package skills, so it's safe). Short at first, grows with each correction. Covers: layout + boundary rules, tokens-only styling, `cn` + variant objects, radius rule, states checklist, where the solid-ui reference and design docs live. Plus a line in `apps/web/AGENTS.md` pointing to it.

### PR 2…n — one PR per component group

Which components get built, and which are skipped or left for later, is decided in `ui-component-inventory.md` (with the ui-sdk part and solid-ui file for each); the table below is the order.

Order: Basics → Forms → Overlays → Navigation → Disclosure → Data → (Composites). Overlays come before Navigation because the wallet menu, network filter, score tooltip and commit sheet all depend on them.

| Group      | Components (from the screens)                                                                                                                                                              |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Basics     | Button (primary/secondary/ghost/danger, sm/md/lg, loading), IconButton, Badge, ChainBadge, Spinner, Skeleton, Separator, Card, Alert                                                       |
| Forms      | Field (label/description/error), Input, AmountInput (tabular, max button, token suffix), Textarea, Checkbox, RadioGroup, SegmentedControl (stepped options e.g. MON split), Switch, Select |
| Overlays   | Dialog, Drawer/Sheet (mobile commit sheet), Popover, Tooltip (score info, hover + tap), DropdownMenu (wallet menu, network filter), Toast                                                  |
| Navigation | Tabs (Presale/Quick), NavLink, BottomTabBar (mobile), Pagination or "load more"                                                                                                            |
| Disclosure | Collapsible, Accordion (mobile seed sections)                                                                                                                                              |
| Data       | Progress (raise bar), ScoreBar (ui-sdk meter), Table, Avatar + AvatarStack ("and N more"), Address (mono, truncation with `…`, copy), Amount/Price (up/down), Countdown, EmptyState        |
| Composites | SeedCard, CommitBox, ScoreBreakdown — **app components** in `src/components/seed/…`, built from `components/ui`. Build them with the pages.                                                |

Note: NavLink wraps the router's `<A>`, which would break the "ui imports no router" rule. Either keep NavLink outside `components/ui` (e.g. `src/components/nav/`), or give the ui part a polymorphic `as`/render prop. Decide when Navigation comes up.

**Per component:**

- Wrapper in `src/components/ui/<name>.tsx` over ui-sdk (plain Solid if ui-sdk has nothing). Phosmo prop names (`open`/`onOpenChange`, `value`/`onValueChange`, `disabled`, `size`, `variant`). No ui-sdk types leak out of the wrapper's public props. A `class` prop is merged last via `cn`.
- Sources per the decision doc: ui-sdk docs (behaviour), solid-ui reference repo (structure, reference only), shadcn/ui (visual baseline), our tokens (look).
- Tests next to the component (Vitest + @solidjs/testing-library, the existing jsdom `client` project): keyboard, focus, ARIA. jsdom is weak for pointer/focus-trap/scroll-lock, so for overlays move to Vitest browser mode early instead of "later".
- Shown on `/dev/ui` with every variant × state (default, hover, active, focus-visible, disabled, loading, error), dark and light side by side.
- Visual review checklist from the decision doc (centering, cursors, focus ring, scroll lock/scrollbar, safe areas, touch drag, layering with toasts/dialogs).
- Done: the above + `vp run ready` passes + no Solid `[CODE]` warnings on `/dev/ui` + no page-level style hacks needed. Every visual correction goes back into tokens or the skill, not only into the component.
- A ui-sdk bug: note it, report upstream, check Kobalte for the same case. **Kobalte trigger:** a blocking a11y/keyboard bug or a breaking API change that the wrapper can't absorb, with no upstream fix in sight. Switch per component, not all at once.

## Workbench `/dev/ui`

- File `src/routes/dev/ui.tsx`; the page renders the 404 unless `import.meta.env.DEV`. Verify after `vp build` that none of the workbench code is in `dist/client` (grep for a marker string). If it is, exclude the folder in the `fileRoutes` config for production instead.
- Layout: one section per component, a sticky toolbar (theme dark/light/side-by-side, reduced motion on/off, size, **radius 8/9/10 px** as a temporary switch that sets `--radius`), the token scales shown at the top (swatches with contrast values).
- Loop: you look → say what to change → agent edits → HMR; the agent checks the page in the browser pane, including the console.

## Optional: visual exploration

No separate throwaway round: brand and accent are set, radius starts at 8px and gets tuned with the workbench switch once there are real components (Button, Input, Card-like surfaces) to judge it on. Density works the same way if it comes up.

## Later

- Screenshot regression (Vitest browser mode) once the look is settled.
- `cn build` Vite plugin if bundle size matters.
- Font optimisation pass once the Commit Mono and Instrument Sans alternates are chosen (`typography-decision.md`, "Optimisation pass").
- Extract to `packages/ui` when the trigger above hits.

## Open

- Final radius (8, 9 or 10 px), judged on real components.
- Score tint values: first values pass 3:1 against the track in both themes; still to judge with the colour-blindness switch on the workbench.
- `cv05/06/09/10`, `ss04` for Commit Mono (the workbench Address component is a good place to judge).
- NavLink: outside `components/ui` or polymorphic.
- Branch/PR flow: suggestion is one short-lived branch per PR above (`feat/ui-foundation`, `feat/ui-basics`, …), squash merge, the partner reviews visuals on the deployed preview or a screenshot.
