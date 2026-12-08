---
name: phosmo-ui
description: "Phosmo's UI rules for apps/web: the components/ui wrappers over ui-sdk, design tokens, Tailwind class conventions and the /dev/ui workbench. Use when building, styling or reviewing a UI component, a page's markup or a design token."
---

<!-- Hand-written, not synced: grows with every correction from review. -->

# Phosmo UI

Plan and decisions: `docs/design/` (`ui-components-plan.md` first). Write Solid from the `solid-2.0` skills, never from memory.

## Where things live

- `apps/web/src/components/ui/<name>.tsx`: one wrapper per component, test beside it (`<name>.test.tsx`). `~/lib/cn` is the only class helper.
- `apps/web/src/components/workbench/<group>.tsx`: the `/dev/ui` demos per component group (`basics.tsx`, …), listed in `componentGroups` in `routes/dev/ui.tsx`. Only that dev-only page imports them, so production drops them.
- `apps/web/src/styles/`: `tokens.css` (scales and semantic tokens), `theme.css` (dark/light), `fonts.css`, `base.css`, entry `app.css`.
- `components/ui` holds building blocks that know nothing of Phosmo's pages or data: BottomTabBar takes its items, ScoreBar a number. What knows the app lives in `src/components/<area>/`, outside `ui`: SeedCard, CommitBox, ScoreBreakdown, and the app's own nav (which pages, which icons) around BottomTabBar and NavLink.
- `apps/web/src/lib/format.ts`: number and time formatting for `ui` and pages alike.
- **Boundary** (oxlint `no-restricted-imports` in the root `vite.config.ts`): only `components/ui` imports `@ui-sdk/*`, and only `lib/web3-icons.tsx` imports `@web3icons/*`; `components/ui` imports only from itself, `src/styles`, `~/lib/cn`, `~/lib/format` and `~/lib/web3-icons`. Pages import `~/components/ui/<name>`. Links are plain `<a>` that the router marks itself, so `ui` never imports the router.

## Building a component

Four sources, each for one thing:

1. **Behaviour**: the `ui-sdk` skill and the installed docs it points to (`apps/web/node_modules/@ui-sdk/solid/docs/llms.txt` first).
2. **Structure**: `../solid-ui-reference/src/components/ui/<name>.tsx` (parts, `data-slot`s, state selectors). Read its `AGENTS.md` translation table; never copy files.
3. **Visual baseline**: shadcn/ui.
4. **Look**: Phosmo tokens only.

The wrapper's public API:

- Phosmo prop names (`open`/`onOpenChange`, `value`/`onValueChange`, `disabled`, `size`, `variant`); no ui-sdk type in the public props.
- Busy state: an `onClick` that returns a Promise makes a ui-sdk Button pending by itself (`data-pending`, `aria-busy`). A `loading` prop covers busy from outside (a form submit): it sets `disabled` + `focusableWhenDisabled`, so focus stays. Style both with `in-data-pending:` / `in-data-loading:`, and keep the label in the accessible name (`opacity-0`, never `invisible`).
- State styles go on ui-sdk's attributes (`data-disabled`, `data-pending`, `data-open`, …); guard hover and active with `not-unavailable:` (`tokens.css`: `data-disabled` or `aria-disabled="true"`).
- Variants are typed objects joined with `cn`: `const variants = { primary: "…", ghost: "…" } satisfies Record<Variant, string>`. A `class` prop merges last: `cn(base, variants[props.variant], props.class)`.

## Styling

- **Semantic tokens only**: `bg`, `surface`, `surface-2`, `surface-hover`, `surface-active`, `surface-raised`, `skeleton`, `border`, `border-button`, `border-strong`, `track`, `text`, `text-muted`, `text-disabled`, `accent*`, `focus-ring`, `focus-halo`, `danger-halo`, `danger*`, `success*`, `price-up/down*`, `score-*`, `overlay` (e.g. `bg-surface`, `text-text-muted`, `border-border`). The scales (`--accent-1…12`, `--neutral-1…12`) have no utilities on purpose; a missing shade becomes a new semantic token in `tokens.css`, matched in Figma ("Phosmo / Product").
- **Full class names in source**: Tailwind generates a utility, and emits its theme variable, only for complete class names it finds. Map props to literal classes (`{ sm: "text-sm", lg: "text-lg" }`); `` `text-${size}` `` and `var(--radius-lg)` in a style silently render nothing.
- Sizes: Tailwind's names (`text-xs`…`text-5xl`, `rounded-xs`…`rounded-2xl`, `shadow-xs`…`shadow-xl`, `z-dropdown`…`z-tooltip`, `duration-fast/normal/slow`). Radius derives from `--radius` (10px); pills and avatars use `rounded-full`.
- **Nested corners**: outer radius = inner radius + the gap between them, so the corners look concentric. A component bakes this in only as a default where its corner content is known (Card: `rounded-lg` button + `--card-spacing`); when a corner holds something else (a flush image, a pill, plain text), judge it by eye and override with a `rounded-*` class. Something button-shaped in a card's corner, like a loading Skeleton, pulls out with `my-(--card-pull) mr-(--card-pull)` as buttons do.
- **Icons** stay tree-shaken as long as each one is a static import of its own module; lint rejects the package roots.
  - Lucide, used directly: `import Copy from "@lucide/solid/icons/copy"` (the root is a barrel that dev loads in full, ~2,500 modules).
  - Logos (chains, wallets, tokens, exchanges) are components in `~/lib/web3-icons`: `<NetworkMonad class="size-5" />`. A missing logo is a few lines there, as its header says: one import per variant module that exists on disk (not every logo has `mono` or `background`), exported through `/* @__PURE__ */ web3Icon(…)`. `variant` is then typed to what was passed; `mono` paints `currentColor`.
  - A map from a string to icons (ChainBadge's `chains`) bundles every icon in it wherever it is used: list only what the feature shows. A lookup by computed name (`icons[name]` on a namespace import, `import()` of a built path) keeps every icon it could reach.
  - Icons are decorative unless given an `aria-label` (Lucide) or `label` (logos). An icon-only control is an `IconButton` with a `label`.
- **Motion**: animate `translate`/`transform`, `opacity` and colours, which run smoothly. `left`/`top` lay the page out on every frame, so ui-sdk's position variables go into `translate-x-(…)`; outline width and offset snap to whole pixels and step visibly. A size that must follow its content (the segmented indicator's width) may animate on an absolutely positioned element.
- Theme: tokens switch by themselves (`light-dark()`), so a component needs `dark:` only for a real structural difference.
- Numbers (amounts, scores, prices) use Phosmo Sans with `tabular-nums`; its tabular figures keep the normal space, so `tabular-nums` can cover a whole cell, symbol and all. `font-mono` (Commit Mono) is for addresses, hashes, contracts and code.
- **Focus**, two styles, both fading in with `animate-focus` (colour only: outline width and offset snap to whole pixels, so animating them stutters):
  - Bordered fields (inputs, textarea, select trigger, checkbox, radio) add `focusHalo` from `components/ui/focus.ts`: the border turns `focus-ring` and a soft `focus-halo` appears around it; invalid fields do it in `danger`. The halo alone is under 3:1, so it never goes on an element without a border.
  - Everything else (buttons, switch, segments, links) keeps the crisp 2px ring from `base.css`; add an offset or inset variant only when the ring is clipped.
- **Forms**:
  - Every control sits in a `Field`: its `FieldLabel` names the control, `FieldDescription` and `FieldError` describe it. Vertical (label above) for text, selects and groups; `orientation="horizontal"` with the control first and a `FieldContent` beside it for a checkbox, radio with a description or switch (switch last). A checkbox or radio with only a line of text goes in a `Label`.
  - Text-like controls share `controlBase` and `controlSizes` from `input.tsx` (sm/md/lg match the button heights). Inputs keep `border-strong`, since their edge needs 3:1. Touch screens get 16px text, because iOS zooms into smaller inputs on focus.
  - Errors use native constraints (`required`, `pattern`) and show after a submit attempt; an error from code is `invalid` on the Field plus `<FieldError match>`.
  - Token amounts are decimal strings in `AmountInput`, never JS numbers; parse to a bigint where they leave the UI.
- **Buttons** (style pass): `font-medium` (500) at every size. Disabled is 50 % opacity on every variant, so each keeps its colour. Secondary (a filled neutral) and outline (bordered) both stay: secondary for a quiet action beside a primary, outline as the default trigger. A press sinks the button 1px (`translate`, never `scale`, which blurs text on 1× screens) and keeps the hover fill, so touch, which has no hover, still sees it; under reduced motion it stays put and the fill darkens instead. `press="fill"` turns the sink off for one button and only darkens the fill. Link buttons sit inline with text and don't sink. Every filled button has an edge: a faint ring with a light line inside the top, on the row below the ring, so the top reads as the button's edge and the line as 1px (in dark the top row takes more black, or the line shows through). A button gets the line unless its border already is the light edge: outline takes only the line: in dark it sits right under the lighter border, so it stays faint (4 %), hover or not, enough that the button isn't flat; brighter, the two read as a 2px border. Its top border is a touch lighter than its sides, lit from above: brighter in dark, softer in light (halfway to `neutral-6`, since the light steps sit closer). The edge never changes on hover: a moving top edge makes the button seem to shrink. Ghost has none at rest and takes secondary's edge on hover, press and an open popup, so a hovered ghost looks like a secondary (IconButton included). `flat` drops the edge. Danger's focus ring is danger too, like an invalid field's.
  - The edge lives in `utilities.css` (`edge`, `edge-neutral`, `edge-outline`) with its colours as `--color-edge-*` tokens: `light-dark()` covers both themes, so no `dark:` copies. It sets Tailwind's `--tw-inset-shadow`, so a `shadow-xs` adds to it rather than replacing it, and inset shadows never change a button's size. A repeated look moves into a `@utility` like these when it is long, needs per-theme values or composes with Tailwind's own variables; keep variants and state in the component's classes, where `cn` can override them, never in one `@apply`'d button class.
  - A drop shadow is for a button whose edge doesn't separate cleanly from what's behind it, like a secondary row on a Dialog's surface in dark, where the two greys sit close: add a subtle `shadow-xs` there, judged in both themes. Never on the page background, where the edge is enough.
- **Overlays** (Dialog, Drawer, Popover, Tooltip, Menu, Toast, and Select's list) render in the browser's top layer: no portal, no `z-*`, the last one opened is on top. The `z-*` layers are for page elements like a sticky header.
  - Triggers and Close parts are a Phosmo `Button` (`variant`, `size`; outline by default). Anything else goes through `render={(part) => <IconButton {...part} label="…">…</IconButton>}`; spread `part` first, it carries the behaviour. A wrapper passes through ARIA a part sets: never overwrite a prop with `undefined` (Button's `aria-busy` did).
  - Shared looks live in `components/ui/popup.tsx`: `floating` and `floatingMotion` for popups beside a trigger (scale and fade from `--transform-origin`), `item` for Select and Menu rows, `sheet` for bottom sheets.
  - **Backdrop**: a Dialog or Drawer blurs the page by `--overlay-blur` (4px, the least that reads as blur: it repaints while a sheet moves) under `bg-overlay` (30 % black), through `backdrop` in `popup.tsx`. A Menu, Select or Popover sheet only dims, with ui-sdk's 20 %: it's a quick pick from a control, so the page stays readable. One blur per modal: a second blur under a fading one stutters. The blur stays fixed on the way out and fades with the dim: in iOS Safari, a `backdrop-filter` that changes while the opacity fades brings the full dim back until the backdrop is removed. With less transparency (`transparency-reduce:`, the system setting or the `/dev/ui` switch) it's a 50 % dim without blur.
  - **Sheets**: a per-use choice through `presentation`. Dialog defaults to `"auto"`, a bottom sheet on a small touch screen; Menu, Select and Popover stay beside their trigger, as native menus do. Override the default where the other fits better, like `"auto"` for a long list. The `sheet:` variant (`tokens.css`) styles that state and a bottom Drawer alike. Check one on desktop with `presentation="sheet"`. ui-sdk owns a sheet's `translate` and the Drawer backdrop's opacity: animate neither. ui-sdk puts a sheet on its own layer, where text at a half pixel blurs: centre it with `round()`, never `mx-auto`. Pulled past open, a sheet stretches off its edge: the cover there is a shadow, not an `::after`, which would add to a scrolling popup's scroll height. A Drawer with `snapPoints` puts a `DrawerHandle` first: the grip becomes a button that steps through them. How a sheet or drawer sits is a per-use choice too, through `sheetLook` on its content (`SheetLook` in `popup.tsx`): `detached`, off its edges and rounded all round (the app default, `data-sheets` on `<html>` sets another); `anchored`, the same with tighter corners on the side it comes from; `edge`, on its edge. Style a new look with the `detached:` and `anchored:` variants (`tokens.css`).
  - Tooltip: a few words of plain text. Touch has no hover, so a tip that matters there is an `InfoTip` (an info icon that looks plain but is a button underneath, so keyboard and touch reach it) or a Popover. A trigger that can't be used yet and says why gets `aria-disabled="true"`, not `disabled` (which swallows the press), plus `toggleable`, and its own action checks the state. An action button (copy) answers a tap with a toast, not its tip.
  - Toast: `toast()`, `toast.success`, `toast.promise` from `components/ui/toast` (solid-sonner) anywhere; the one `<Toaster />` sits in `App.tsx`, in a persistent top-layer wrapper so it shows above modals. `toast-sdk.tsx` is ui-sdk's toast, imported only by `/dev/ui` for comparison.
  - A trigger keeps its hover fill while a popup opens beside it (`popup-open:` in `tokens.css`, on the Button variants and the Select trigger), so it reads as the popup's source. Not for a Dialog, a Drawer or a popup shown as a sheet: they sit away from the trigger. Not `data-open:`, which Dialog and Drawer triggers get too.
  - An X in a corner is an `IconButton` (square), never a Button holding an icon. It belongs to the overlay and lines up with the corner (`--dialog-spacing`); everything else is content and lines up with the text and fields (`--dialog-inset`). Footer buttons are content too, so full-width ones line up with the field above; only the gap below a Drawer's or a sheet's footer shrinks to the container's spacing (`--drawer-spacing`, `--dialog-spacing`). Footer buttons go primary first in the code, so Tab reaches it first; the footer puts it on top when stacked and on the right side by side. Never reorder them with `flex-*-reverse` alone: Tab follows the code, not the look.
  - Side drawers are square: they span the screen's height. While a modal locks scrolling, ui-sdk keeps the page's scrollbar gutter (`scrollbar-gutter: stable`), so neither the page nor a `fixed` bar moves. Leave it: ui-sdk's `--scrollbar-width` is wrong on phones (it measured 112px with no scrollbar), so never pad by it.
- **Navigation**: a link is a plain `<a href={paths…}>`; the router marks it, so style `aria-[current=page]:` for the exact page and `data-active:` for the section. `NavLink` (header) and `BottomTabBarItem` (phone) carry that look. Tabs are for sections of one page, never for pages: an underline list for a page's sections, `variant="segmented"` (SegmentedControl's look, still tabs with panels) for its main split. An underline list too long for the screen scrolls sideways, its scrollbar hidden, and fades at an edge with more tabs beyond it (`scroll-fade-x` in `utilities.css`).
  - Anything fixed to the bottom of a phone screen (a sticky commit bar, the page's last content) clears the BottomTabBar with `--bottom-bar-offset` (`base.css`); the Toaster already does.
  - A bar fixed over scrolling content, like the BottomTabBar, lets the page show through: an 80 % surface blurred by `--bar-blur` (12px), solid under `transparency-reduce:`.
- **Disclosure**: one panel that shows more ("and 2 more") is a `Collapsible`; a set of sections is an `Accordion`, one open at a time unless `multiple`. A closed panel isn't in the DOM, so nothing in it is found by search or by a test until it opens.
  - `AccordionHeader` is an h3: pass `render` for the level that fits under the page's headings. The trigger's name is its text; the chevron is hidden.
  - An Accordion's rows are split by lines (default), or with `variant="cards"` each section is a card, for a phone screen where they should read apart. A row fills on hover and press, like a Menu item; between lines the fill reaches past the text, which stays in line with the page.
  - The height animates through `panelMotion` (`collapsible.tsx`) from the panel's measured height. Padding goes on an inner box, as `AccordionPanel` does, so the measured height includes it.
- **Data**: values on screen go through `lib/format.ts` (`formatAmount`, `formatPrice`, `formatChange`, `formatDuration`), or the `Amount`, `Price`, `PriceChange` and `Countdown` components that use it: one locale, so the server and the browser print the same text.
  - Token amounts stay `bigint` until shown; never `Number()` one. An amount is cut, never rounded up, so a balance never reads as more than it is; a price rounds. The exact value goes in a `<data value>`.
  - Mono (`font-mono`) is for addresses, hashes and code only, through `Address`; amounts, scores and prices use the sans with `tabular-nums`.
  - Up and down never rely on colour alone: `PriceChange` adds an arrow and a sign.
  - A reading in a range (the score) is a Meter, `ScoreBar`; a way toward a goal (the raise) is `Progress`. Both draw their empty part in `bg-track`.
  - An avatar without a picture shows squares from the address by default: they tell lookalike addresses apart, and a wallet may have no name for initials. `look="gradient"` is the calmer option, with initials when there's a name.
  - An avatar ring takes the colour behind it: set `--avatar-ring` on a container that isn't `surface`.
  - Anything that depends on the reader's clock or time zone (a countdown's full date) waits for the browser (`onSettled`), so the server markup never disagrees.

## Done for a component

- Shown on `/dev/ui` with every variant × state (default, hover, active, focus-visible, disabled, loading, error), checked side by side in dark and light.
- Visual review: centering, cursors (grab/grabbing on drag handles), focus ring, scroll lock and scrollbar gutter, mobile safe areas, touch drag, layering with toasts and dialogs, contrast values on the workbench.
- Tests: keyboard, focus and ARIA in jsdom; overlays (focus trap, scroll lock, pointer) in Vitest browser mode.
- `vp run ready` passes and the browser console shows no Solid `[CODE]` warning.
- A correction from review lands in `tokens.css` or this skill, so the next component starts from it.

## Gotchas

- Dev-only UI: decide at module level (`const X = import.meta.env.DEV ? () => <…/> : () => null`). Inside JSX, `{import.meta.env.DEV && …}` is wrapped in a memo and ships in the production bundle.
- Lucide renamed some icons (`circle-alert` is now `circle-exclamation-point`). The per-icon path has types only for current names: look the name up in `apps/web/node_modules/@lucide/solid/dist/types/icons/`.
- A live region announces on every page load: a static banner (Alert) or badge gets no `role="alert"`/`"status"`; only something that appears after an action does (`<Alert announce>`).
- `ref` is reserved on components: name a prop that carries a colour or element something else.
- Enumerated ARIA attributes take strings: `aria-pressed={on ? "true" : "false"}`.
- Tests query through `screen` (`screen.getByRole`), not a destructured `getByRole`, which trips `unbound-method`. Call `flush()` from `solid-js` after each event before asserting: Solid 2 batches updates. Type with `fireEvent.input(el, { target: { value } })` (setting `el.value` first hides the change from ui-sdk), and submit with `form.requestSubmit()`, which runs validation; a bare `submit` event doesn't. The setup (`apps/web/vitest-setup.ts`) turns on ui-sdk strict mode and fills the jsdom gaps overlays need.
- Each read of a JSX prop (`icon`, `children`, a logo) builds it again. One read in a `<Show when>` and one in the slot builds it twice, and the second copy's hydration keys miss the server markup ("Hydration key miss"). Resolve it once, `const icon = children(() => props.icon)`, and use `icon()` in both; test it with a component that counts its builds.
- `<For>` (keyed, the default) passes each item as a plain value, not an accessor. A `<Show>` function child gets an accessor, and calling it in the callback body (not in JSX) warns `STRICT_READ_UNTRACKED`.
- A Solid library that ships source under the `solid` export condition (solid-sonner) goes in `ssr.noExternal` in `apps/web/vite.config.ts`, or SSR loads its browser build and throws "Client-only API called on the server side".
- ui-sdk links some ARIA after it mounts (a menu group's label): find it with `await screen.findByRole(...)`.
- The formatter sorts the arguments of `cn(...)`, test files included: assert on class sets, not strings.
- A ui-sdk bug: note it, report upstream, check Kobalte for the same case; switch a single component to Kobalte only for a blocking a11y/keyboard bug or an API break the wrapper cannot absorb.
