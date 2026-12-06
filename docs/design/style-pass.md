# Style pass (after the component groups)

One review of the look across all components, once Basics through Data are on `/dev/ui`. Until then, components ship with a plain baseline, and findings collect here instead of being fixed one component at a time. Each finding says what was seen, the options, and where it applies.

Done means: each item below is decided, the decision lives in `tokens.css`, a component's variant classes or the `phosmo-ui` skill, and the item is deleted from this file.

## Buttons

- **Font weight.** The larger sizes feel light at `font-medium` (500). Options: `lg` at `font-semibold` (600), `md` a little heavier than now. Instrument Sans is variable (400–700), so in-between weights like `font-[550]` are possible. Judge with real labels ("Commit", "Switch to Monad") in both themes, since text on a dark fill looks heavier than on a light one.
- **Press feedback.** A physical click while the pointer is down. Options to try on the workbench:
  - Shrink from all sides: `active:scale-[0.97]` (0.96–0.98), centred.
  - Move down: `active:translate-y-px`, optionally with the shadow shrinking, as if the button sinks.
  - Both together, or only the darker pressed fill as now.

  For any of them: `transform` doesn't move the layout; keep it to `duration-fast`; skip it on disabled, loading and pending buttons (`not-data-disabled:`, `not-data-pending:`); and leave it out under reduced motion (`motion-safe:`). Use the same effect on everything pressable (IconButton, Toggle, SegmentedControl, menu triggers).

- **Disabled look.** Now 50 % opacity. Alternative: `text-disabled` on a neutral fill, which reads the same on every variant.
- **Secondary.** Now a filled neutral with no border. Compare with the outline variant once both are on the page, and keep the two clearly different.

## Overlays

- **Backdrop.** Dialogs and sheets now dim the page (`bg-overlay`, 50 % black). Alternative: blur it as well, `backdrop-blur-sm` or so with a lighter dim. Blur costs paint on low-end phones while a sheet is dragged, so try it on a real phone. Applies to `backdrop` in `components/ui/popup.tsx` and the sheet dim (`--sheet-backdrop`) together.
- **Side drawers.** Left and right drawers are square, full height, with a border only on the inner side, so that border just stops at the top and bottom of the screen. Alternative: inset them a little and round the inner corners, with the border running along the top and bottom too. `DrawerContent` in `components/ui/drawer.tsx`.

## Navigation

- **Tabs.** Two looks: an underline, and `variant="segmented"`, the filled switch of SegmentedControl. Pick which Presale/Quick uses on Discover. A long underline list scrolls sideways with no hint at its edge; a fade there would show there's more. `components/ui/tabs.tsx`.
- **BottomTabBar.** A solid surface. It could blur what scrolls behind it, together with the backdrop decision above.

## Disclosure

- **Accordion rows.** Hovering a row dims its text, and the rows are split by a line. Alternative: a light fill on hover, or rows as separate cards on a phone. `components/ui/accordion.tsx`.

## Data

- **Avatar without a picture.** A gradient from the address, with initials when there's a name, or a mirrored 4 × 4 square pattern in three shades of the address's hue (`look="squares"`, no initials). Squares tell wallets apart better, which helps spot a lookalike address; the gradient is calmer in stacks and tables and carries initials. Compare with the switch in the Avatar demo on `/dev/ui`, then keep one and drop `look`. `components/ui/avatar.tsx`.

## Everywhere

- **Radius.** 8, 9 or 10 px, judged with Button, Input and Card together (also in `open-tasks.md`).
