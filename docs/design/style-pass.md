# Style pass (after the component groups)

One review of the look across all components, once Basics through Data are on `/dev/ui`. Until then, components ship with a plain baseline, and findings collect here instead of being fixed one component at a time. Each finding says what was seen, the options, and where it applies.

Done means: each item below is decided, the decision lives in `tokens.css`, a component's variant classes or the `phosmo-ui` skill, and the item is deleted from this file.

## Overlays

- **Backdrop.** Dialogs and Drawers dim the page with `bg-overlay` (50 % black); a Menu, Select or Popover shown as a sheet gets ui-sdk's own dim (`--sheet-backdrop`, unset, so 20 % black). Alternative: blur the page (`--overlay-blur`, 3px) under a lighter dim, 30 % for Dialogs and Drawers. Compare with the Backdrop switch on `/dev/ui` (`blurred:` in `tokens.css`, `backdrop` in `components/ui/popup.tsx`, the viewport `::backdrop` rule in `base.css`). Blur costs paint on low-end phones while a sheet is dragged, so try it on a real phone. Either way, decide whether the two dims should match.
- **Sheets on their edge, or detached.** Now a bottom sheet sits on the bottom edge and a side drawer spans the screen's height, square, with a border only on its inner side. Alternative: every sheet and drawer floats `--sheet-gap` (8px) off its edges, rounded and bordered all round, like a card. Pulled past open, a detached sheet lifts off with a gap under it, which reads better than the stretch an edge sheet needs to hide that gap. It also settles the old side-drawer question (a border that stops at the screen's top and bottom). Compare with the Sheets switch on `/dev/ui` (`detached:` in `tokens.css`, `sheet` in `components/ui/popup.tsx`, `DrawerContent` in `components/ui/drawer.tsx`), on a phone too, then keep one look and drop the variant.

## Navigation

- **Tabs.** Two looks: an underline, and `variant="segmented"`, the filled switch of SegmentedControl. Pick which Presale/Quick uses on Discover. A long underline list scrolls sideways with no hint at its edge; a fade there would show there's more. `components/ui/tabs.tsx`.
- **BottomTabBar.** A solid surface. It could blur what scrolls behind it, together with the backdrop decision above.

## Disclosure

- **Accordion rows.** Hovering a row dims its text, and the rows are split by a line. Alternative: a light fill on hover, or rows as separate cards on a phone. `components/ui/accordion.tsx`.

## Data

- **Avatar without a picture.** A gradient from the address, with initials when there's a name, or a mirrored 4 × 4 square pattern in three shades of the address's hue (`look="squares"`, no initials). Squares tell wallets apart better, which helps spot a lookalike address; the gradient is calmer in stacks and tables and carries initials. Compare with the switch in the Avatar demo on `/dev/ui`, then keep one and drop `look`. `components/ui/avatar.tsx`.

## Everywhere

- **Radius.** 8, 9 or 10 px, judged with Button, Input and Card together (also in `open-tasks.md`).
