# UI library decision: ui-sdk (Kobalte as fallback)

Decided 2026-11-19, confirmed 2026-11-29 after comparing ui-sdk, Kobalte stable and solid-ui.

## Decision

Use **ui-sdk** (`@ui-sdk/solid`, repo `vercel-labs/ui`, docs ui-sdk.dev/docs/solid) as the headless component layer for Phosmo. Build **our own wrappers from scratch** (Tailwind, own tokens). Use **solid-ui** only as a separately installed reference, never via its CLI or copied files. Keep **Kobalte** (2.0 stable, Solid 2 compatible) as the fallback.

## Why

- Built for Solid 2: setup requires `solid-js` and `@solidjs/web` 2.0.0 or newer.
- Wide component set (about 55), including the form pieces (Field, Input, Textarea, Checkbox, Radio) and a forms guide.
- Manual spike (Timothy, 2026-11-19): no significant issues in keyboard, focus or forms; VoiceOver works; Lighthouse accessibility 100.
- Production build (Lighthouse 13.9.1, 2026-12-22, local server, one run each on phone and desktop): Discover, its table and the score page score 97 to 100 in performance and accessibility and 100 in best practices. The table's 97 in accessibility is a false alarm: the audit measures a token's name, but the whole row is its link.
- Behavior, keyboard and accessibility compared with Kobalte: about equal.
- Docs components look high quality. ui-sdk has an Agents section in its docs, which fits agent-built wrappers.
- Extensive upstream test suite. License: Apache-2.0 (checked by Timothy).

## Rules

- Status is beta, so APIs may change. **Pin the exact version** and bump it deliberately.
- Wrap ui-sdk in local components in **`apps/web/src/components/ui/`**, with tokens and theme in `apps/web/src/styles/` (decided 2026-12-04, see `docs/design/ui-components-plan.md`). Use Phosmo's own prop names (`open`, `onOpenChange`, `value`, ...). Only `components/ui` may import ui-sdk (enforced by a lint rule); pages never use ui-sdk's API directly. This keeps a switch to Kobalte limited to the wrappers. The folder stays self-contained so it can move to a `packages/ui` workspace package once a second consumer needs it.
- Styling: Tailwind v4 in the wrappers, design tokens in the theme, plain CSS for animations and complex selectors. Class merging with the `cn` package only; variants as plain objects (no cva). Agent-built, human-reviewed.
- Per component, the agent rebuilds from: ui-sdk docs (behavior), solid-ui (Tailwind structure and scaffolding, reference only, via the `phosmo-labs/solid-ui-reference` repo, see `tech/solid-ui-reference-plan.md`), our tokens (look). shadcn/ui is the visual baseline for what "right" looks like.
- Every component gets a visual review by eye (compared on the Drawer, 2026-11-29): centering, cursors (grab and grabbing on drag handles), focus ring, scroll lock and scrollbar overlap, mobile safe areas, touch dragging, light and dark, layering with toasts and dialogs.
- Icons: `@lucide/solid` for UI icons, imported per icon; Web3 Icons for chain and wallet logos, wrapped as components in `src/lib/web3-icons.tsx`.
- Note issues as they appear in real screens. If one comes from ui-sdk, report it upstream and check whether Kobalte handles the same case.

## Why not solid-ui directly

Unofficial shadcn port, just rebuilt (Kobalte to ui-sdk, Solid 2, Tailwind v4) with heavy AI assistance. Useful scaffolding, but polish is uneven: off-center drawer handle, wrong cursor on the handle. Fine as a reference, not as a dependency.

## Fallback

Kobalte 2.0 stable. Timothy contributed Accordion and Breadcrumbs to the solid2 branch (merged), so he knows the codebase. Before relying on it, re-check: console warnings on the stable release, whether all form components shipped, and scroll lock behavior (its drawer overlaps the scrollbar area on the docs site). Terracotta is out (smaller, still in development).

## Open items

Open items are tracked in `docs/open-tasks.md`. Pinned: `@ui-sdk/solid` and `@ui-sdk/core` `0.1.0-beta.24` (2026-12-05), exempt from the two-day release age in `bunfig.toml` while ui-sdk is in beta. Its docs reach agents through the synced `ui-sdk` skill.
