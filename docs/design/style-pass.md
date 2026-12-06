# Style pass (after the component groups)

One review of the look across all components, once Basics through Data are on `/dev/ui`. Until then, components ship with a plain baseline, and findings collect here instead of being fixed one component at a time. Each finding says what was seen, the options, and where it applies.

Done means: each item below is decided, the decision lives in `tokens.css`, a component's variant classes or the `phosmo-ui` skill, and the item is deleted from this file.

## Overlays

- **Backdrop, dim only.** Blur is now the default (`--overlay-blur`, 4px, under a 30 % dim). The old look, a 50 % dim without blur, stays behind the Backdrop switch on `/dev/ui` (`dim-only:` in `tokens.css`) until it's dropped. Menu, Select and Popover sheets still dim with ui-sdk's 20 % (`--sheet-backdrop`, unset): decide whether they match the 30 %.
- **Sheet looks.** Settled: each sheet and drawer picks how it sits with `sheetLook` (`SheetLook` in `components/ui/popup.tsx`), and detached is the app's default. Detached floats `--sheet-gap` (8px) off its edges, rounded and bordered all round, like a card. Anchored is the same card with tighter corners (`--radius-lg`) on the side it comes from and a bottom padded like an edge sheet, the home indicator in the gap below: it suits some sheets. Edge, on its edge and square there, stays in code for a general UI library (`open-tasks.md`). The Sheets switch on `/dev/ui` changes the default (`data-sheets` on `<html>`).

## Navigation

- **Tabs.** Two looks: an underline, and `variant="segmented"`, the filled switch of SegmentedControl. Pick which Presale/Quick uses on Discover. A long underline list scrolls sideways with no hint at its edge; a fade there would show there's more. `components/ui/tabs.tsx`.
- **BottomTabBar.** A solid surface. It could blur what scrolls behind it, together with the backdrop decision above.

## Disclosure

- **Accordion rows.** Hovering a row dims its text, and the rows are split by a line. Alternative: a light fill on hover, or rows as separate cards on a phone. `components/ui/accordion.tsx`.

## Data

- **Avatar without a picture.** A gradient from the address, with initials when there's a name, or a mirrored 4 × 4 square pattern in three shades of the address's hue (`look="squares"`, no initials). Squares tell wallets apart better, which helps spot a lookalike address; the gradient is calmer in stacks and tables and carries initials. Compare with the switch in the Avatar demo on `/dev/ui`, then keep one and drop `look`. `components/ui/avatar.tsx`.

## Everywhere

- **Radius.** 8, 9 or 10 px, judged with Button, Input and Card together (also in `open-tasks.md`).
