# Style pass (after the component groups)

One review of the look across all components, once Basics through Data are on `/dev/ui`. Until then, components ship with a plain baseline, and findings collect here instead of being fixed one component at a time. Each finding says what was seen, the options, and where it applies.

Done means: each item below is decided, the decision lives in `tokens.css`, a component's variant classes or the `phosmo-ui` skill, and the item is deleted from this file.

## Disclosure

- **Accordion rows.** Hovering a row dims its text, and the rows are split by a line. Alternative: a light fill on hover, or rows as separate cards on a phone. `components/ui/accordion.tsx`.

## Everywhere

- **Radius.** 8 to 12 px (the Radius switch on `/dev/ui`), judged with Button, Input and Card together (also in `open-tasks.md`).
