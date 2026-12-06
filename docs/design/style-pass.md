# Style pass (after the component groups)

One review of the look across all components, once Basics through Data are on `/dev/ui`. Until then, components ship with a plain baseline, and findings collect here instead of being fixed one component at a time. Each finding says what was seen, the options, and where it applies.

Done means: each item below is decided, the decision lives in `tokens.css`, a component's variant classes or the `phosmo-ui` skill, and the item is deleted from this file.

## Navigation

- **Tabs.** Two looks: an underline, and `variant="segmented"`, the filled switch of SegmentedControl. Pick which Presale/Quick uses on Discover. A long underline list scrolls sideways with no hint at its edge; a fade there would show there's more. `components/ui/tabs.tsx`.
- **BottomTabBar.** A solid surface. It could blur what scrolls behind it, by `--overlay-blur` like a Dialog's backdrop.

## Disclosure

- **Accordion rows.** Hovering a row dims its text, and the rows are split by a line. Alternative: a light fill on hover, or rows as separate cards on a phone. `components/ui/accordion.tsx`.

## Data

- **Avatar without a picture.** A gradient from the address, with initials when there's a name, or a mirrored 4 × 4 square pattern in three shades of the address's hue (`look="squares"`, no initials). Squares tell wallets apart better, which helps spot a lookalike address; the gradient is calmer in stacks and tables and carries initials. Compare with the switch in the Avatar demo on `/dev/ui`, then keep one and drop `look`. `components/ui/avatar.tsx`.

## Everywhere

- **Radius.** 8, 9 or 10 px, judged with Button, Input and Card together (also in `open-tasks.md`).
