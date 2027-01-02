// What the overlays share. Every one renders in the browser's top layer, so
// none needs a portal or a z-index: the last one opened is on top.

import { Button, type ButtonPress, type ButtonSize, type ButtonVariant } from "./button";

export type TriggerStyle = { variant?: ButtonVariant; size?: ButtonSize };

/**
 * How a sheet or drawer sits: off its edge (`detached`, the app's default),
 * the same with tighter corners on the side it comes from (`anchored`), or
 * on its edge (`edge`). Unset, it takes the app's default.
 */
export type SheetLook = "detached" | "anchored" | "edge";

/** A trigger's default element: a Phosmo Button. A `render` prop replaces it. */
export const asButton =
  (style: TriggerStyle, press?: ButtonPress) => (part: Record<string, unknown>) => (
    <Button {...part} variant={style.variant ?? "outline"} size={style.size} press={press} />
  );

// A popup beside its trigger: Select, Menu, Popover, Tooltip. Items inside
// are rounded-md one spacing step in, so the corners nest. Popups render in
// place, so they reset what a table cell sets on its text: a tip in a
// `nowrap` cell would run out of its box.
export const floating =
  "rounded-[calc(var(--radius-md)+--spacing(1))] border border-border bg-surface text-start font-normal whitespace-normal text-text shadow-lg outline-none";

// An info icon that opens a tip (InfoTip) or a popover (PopoverInfoTrigger):
// it looks like a plain icon, but it is a button underneath, 24px square so a
// finger finds it, with the 16px icon inside. It stays lit while its popup is open,
// and the help cursor says that there is something to read.
export const infoIcon =
  "inline-flex size-6 shrink-0 cursor-help items-center justify-center rounded-full text-text-muted transition-colors duration-fast hover:text-text aria-expanded:text-text [&_svg]:size-4";

// Grows out of its trigger. A popup shown as a sheet moves itself, so it
// skips this.
export const floatingMotion =
  "not-sheet:origin-(--transform-origin) not-sheet:transition-[opacity,scale] not-sheet:duration-fast not-sheet:ease-out not-sheet:data-starting-style:scale-95 not-sheet:data-starting-style:opacity-0 not-sheet:data-ending-style:scale-95 not-sheet:data-ending-style:opacity-0";

// `detached:` (the default look, see SheetLook): the sheet floats --sheet-gap off the bottom and
// sides, rounded and bordered all round, with no cover below. Pulled up, it
// lifts off with a gap under it. The home indicator's inset goes inside, less
// the gap. The scroll-snap driver places the sheet with an inline `top`, where
// only a margin above it moves it. `anchored:` tightens
// the bottom corners and pads the bottom like the top: the home indicator
// sits in the gap and the sheet's bottom edge.
const detachedSheet =
  "anchored:sheet:rounded-b-lg anchored:sheet:pb-4 detached:sheet:mb-(--sheet-gap) detached:sheet:data-[driver=scroll-snap]:-mt-(--sheet-gap) detached:sheet:ml-[round(down,calc((100%-min(100%-2*var(--sheet-gap),var(--container-lg)))/2),1px)] detached:sheet:w-[calc(100%-2*var(--sheet-gap))] detached:sheet:rounded-2xl detached:sheet:border detached:sheet:pb-[max(--spacing(4),calc(env(safe-area-inset-bottom)-var(--sheet-gap)))] detached:sheet:shadow-xl";

// A bottom sheet (the `sheet:` variant in tokens.css): the Drawer, and Dialog,
// Select, Menu or Popover with `presentation` "sheet", or "auto" on a phone.
// The grip (a ::before) shows it can be swiped down; ui-sdk places and moves it.
// --sheet-grip is the height it takes at the top, its margins included.
// - Centred on a whole pixel: ui-sdk gives the sheet its own layer, and text
//   on a layer at a half pixel blurs.
// - The first two shadows are more sheet, borders and all, below its edge:
//   pulled up past open, it stretches before springing back. A shadow adds no
//   scroll height, which an ::after would in a sheet that scrolls.
export const sheet = [
  "sheet:relative sheet:mr-auto sheet:ml-[round(down,calc((100%-min(100%,var(--container-lg)))/2),1px)] sheet:max-h-[85dvh] sheet:w-full sheet:max-w-lg sheet:rounded-t-2xl sheet:rounded-b-none sheet:border-x sheet:border-t sheet:border-b-0 sheet:border-border sheet:bg-surface sheet:pb-[max(--spacing(4),env(safe-area-inset-bottom))] sheet:shadow-[0_6rem_0_-1px_var(--color-surface),0_6rem_0_var(--color-border),var(--shadow-xl)] sheet:[--sheet-grip:--spacing(4)] sheet:before:mx-auto sheet:before:mt-2 sheet:before:mb-1 sheet:before:block sheet:before:h-1 sheet:before:w-10 sheet:before:shrink-0 sheet:before:rounded-full sheet:before:bg-border-strong sheet:before:content-['']",
  detachedSheet,
].join(" ");

// A row in a Select or Menu. Taller in a sheet, where a finger picks it.
// ui-sdk highlights a row under the mouse or keyboard focus, not under a
// finger, so a press fills it too: a tap shows what was picked.
export const item =
  "relative flex h-9 cursor-pointer items-center gap-2 rounded-md px-2 text-base outline-none select-none in-sheet:h-11 data-disabled:cursor-not-allowed data-disabled:opacity-50 data-highlighted:bg-surface-hover not-data-disabled:active:bg-surface-active [&_svg]:size-4 [&_svg]:shrink-0";

// Dims and blurs the page behind a modal Dialog or Drawer. The Drawer sets the
// opacity itself as it is dragged, so only the Dialog fades it. A Menu,
// Select or Popover sheet keeps ui-sdk's lighter dim, unblurred. With less
// transparency (`transparency-reduce:`), the blur gives way to a 50 % dim.
// Safari (iOS): a backdrop-filter that changes while the opacity fades makes
// Safari paint the full dim and blur from the end of that change until the
// backdrop is removed. So the blur never changes on the way out: it fades
// with the dim.
// WORKAROUND for a ui-sdk bug (0.1.0-beta.24): when a sheet's exit ends,
// ui-sdk cancels the fade and clears the inline opacity before it removes
// the backdrop, and Safari paints one frame at full dim in between.
// `data-closed:opacity-0` covers only that frame: the fade animation and the
// inline opacity both outrank it. Remove it once ui-sdk fixes this.
export const backdrop =
  "data-closed:opacity-0 fixed inset-0 bg-overlay backdrop-blur-(--overlay-blur) transparency-reduce:bg-[oklch(0%_0_0/50%)] transparency-reduce:backdrop-blur-none";
export const backdropFade =
  "transition-opacity duration-normal ease-out data-ending-style:opacity-0 data-starting-style:opacity-0";
