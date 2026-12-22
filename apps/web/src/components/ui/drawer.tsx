import type { ComponentProps } from "@solidjs/web";
import {
  DrawerBackdrop as SdkDrawerBackdrop,
  DrawerClose as SdkDrawerClose,
  DrawerContent as SdkDrawerContent,
  DrawerDescription as SdkDrawerDescription,
  DrawerHandle as SdkDrawerHandle,
  DrawerTitle as SdkDrawerTitle,
  DrawerTrigger as SdkDrawerTrigger,
  Drawer as SdkDrawer,
  createDrawerController,
} from "@ui-sdk/solid/drawer";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

import { asButton, backdrop, sheet, type SheetLook, type TriggerStyle } from "./popup";
import { snapBackRef } from "./snap-back"; // snap-back
import { swipeCloseRoot, swipeCloseRef } from "./swipe-close"; // swipe-close

// A sheet from an edge that can be dragged away, like the commit sheet on a
// phone. Drawer > DrawerTrigger + DrawerContent > DrawerHeader (DrawerTitle,
// DrawerDescription), the body, DrawerFooter (DrawerClose buttons). For a task
// that is a dialog on a wide screen and a sheet on a phone, use Dialog: it
// becomes this sheet by itself.

export { createDrawerController };

const SwipeCloseRoot = swipeCloseRoot(createDrawerController); // swipe-close

export type DrawerProps = ComponentProps<typeof SdkDrawer>;

/** `open`/`onOpenChange`, `side` ("bottom" by default), `snapPoints`. */
export function Drawer(props: DrawerProps) {
  // swipe-close: without it, `export const Drawer = SdkDrawer;`.
  return (
    <SwipeCloseRoot controller={props.controller} dismissible={props.dismissible}>
      {(controller) => <SdkDrawer {...props} controller={controller()} />}
    </SwipeCloseRoot>
  );
}

export type DrawerTriggerProps = Omit<ComponentProps<typeof SdkDrawerTrigger>, "class"> &
  TriggerStyle & { class?: string };

/** A Button (outline by default); `render` puts the trigger on another element. */
export function DrawerTrigger(props: DrawerTriggerProps) {
  const rest = omit(props, "variant", "size", "render");
  return <SdkDrawerTrigger {...rest} render={props.render ?? asButton(props)} />;
}

export type DrawerContentProps = Omit<ComponentProps<typeof SdkDrawerContent>, "class"> & {
  class?: string;
  /** How it sits: off the screen's edges by default. */
  sheetLook?: SheetLook;
};

// `detached:` (the default look, see SheetLook and `sheet` in popup.tsx): every side floats
// --sheet-gap off the screen's edges, rounded and bordered all round, with no
// cover past its edge. A floating card keeps its side inset at the bottom
// too, footer or not, and stays clear of the home indicator. `anchored:`
// tightens the corners on the side it comes from; a
// bottom one is padded like an edge drawer, less the home indicator. A top
// one keeps its padding, which clears the Dynamic Island.
const detachedSides = [
  "detached:rounded-2xl detached:border detached:shadow-xl",
  "detached:sheet:pb-[max(var(--drawer-inset),calc(env(safe-area-inset-bottom)-var(--sheet-gap)))]",
  "detached:data-[side=top]:mt-(--sheet-gap) detached:data-[side=top]:ml-[round(down,calc((100%-min(100%-2*var(--sheet-gap),var(--container-lg)))/2),1px)] detached:data-[side=top]:w-[calc(100%-2*var(--sheet-gap))] detached:data-[side=top]:pt-[max(var(--drawer-inset),calc(env(safe-area-inset-top)-var(--sheet-gap)))]",
  "detached:data-[side=left]:m-(--sheet-gap) detached:data-[side=left]:h-[calc(100%-2*var(--sheet-gap))]",
  "detached:data-[side=right]:m-(--sheet-gap) detached:data-[side=right]:h-[calc(100%-2*var(--sheet-gap))]",
  "anchored:sheet:pb-(--drawer-bottom) anchored:data-[side=top]:rounded-t-lg anchored:data-[side=left]:rounded-l-lg anchored:data-[side=right]:rounded-r-lg",
].join(" ");

// ui-sdk positions the sheet and slides it with `translate`; only its size
// and look are set here. A bottom drawer takes the shared sheet look; a side
// drawer is the full height of the screen, so only a top one is rounded. Each
// carries a cover past its edge as a shadow, like the sheet (popup.tsx).
// Content, footer buttons included, sits --drawer-inset from the sides, so
// full-width buttons line up with the fields above them. Below a footer the
// gap shrinks to --drawer-spacing: it closes the drawer off.
export function DrawerContent(props: DrawerContentProps) {
  const rest = omit(props, "class", "sheetLook");
  const swipeClose = swipeCloseRef(); // swipe-close
  const snapBack = snapBackRef(); // snap-back
  return (
    <>
      <SdkDrawerBackdrop class={backdrop} />
      <SdkDrawerContent
        {...rest}
        data-sheet-look={props.sheetLook}
        ref={[swipeClose, snapBack, props.ref]} // swipe-close, snap-back: without both, no ref here
        class={cn(
          "relative flex flex-col gap-4 border-border bg-surface px-(--drawer-inset) pb-(--drawer-bottom) text-text shadow-xl outline-none [--drawer-bottom:var(--drawer-inset)] [--drawer-inset:--spacing(6)] [--drawer-spacing:--spacing(4)] has-[>[data-slot=drawer-footer]]:[--drawer-bottom:var(--drawer-spacing)]",
          "data-[side=top]:mr-auto data-[side=top]:ml-[round(down,calc((100%-min(100%,var(--container-lg)))/2),1px)] data-[side=top]:w-full data-[side=top]:max-w-lg data-[side=top]:rounded-b-[calc(var(--radius-lg)+var(--drawer-spacing))] data-[side=top]:border-x data-[side=top]:border-b data-[side=top]:pt-[max(var(--drawer-inset),env(safe-area-inset-top))] data-[side=top]:shadow-[0_-6rem_0_-1px_var(--color-surface),0_-6rem_0_var(--color-border),var(--shadow-xl)]",
          "data-[side=left]:h-full data-[side=left]:w-80 data-[side=left]:max-w-[85vw] data-[side=left]:border-r data-[side=left]:pt-(--drawer-inset) data-[side=left]:shadow-[-6rem_0_0_var(--color-surface),var(--shadow-xl)]",
          "data-[side=right]:h-full data-[side=right]:w-80 data-[side=right]:max-w-[85vw] data-[side=right]:border-l data-[side=right]:pt-(--drawer-inset) data-[side=right]:shadow-[6rem_0_0_var(--color-surface),var(--shadow-xl)]",
          sheet,
          "sheet:pb-[calc(var(--drawer-bottom)+env(safe-area-inset-bottom))] sheet:has-[>[data-slot=drawer-handle]]:before:hidden",
          detachedSides,
          props.class,
        )}
      />
    </>
  );
}

/**
 * The grip as a button, for a drawer with `snapPoints`: a press steps to the
 * next one, arrow keys, Home and End pick one. First in DrawerContent; it
 * takes the place of the sheet's plain grip.
 */
export function DrawerHandle(
  props: Omit<ComponentProps<typeof SdkDrawerHandle>, "class"> & { class?: string },
) {
  const rest = omit(props, "class");
  return (
    <SdkDrawerHandle
      aria-label="Resize"
      {...rest}
      class={cn(
        "mx-auto -mb-1 flex h-5 w-16 shrink-0 cursor-grab items-center justify-center rounded-full outline-offset-0 before:h-1 before:w-10 before:rounded-full before:bg-border-strong before:transition-colors before:content-[''] hover:before:bg-text-muted active:cursor-grabbing",
        props.class,
      )}
    />
  );
}

export function DrawerHeader(props: ComponentProps<"div">) {
  const rest = omit(props, "class");
  return (
    <div data-slot="drawer-header" {...rest} class={cn("flex flex-col gap-1.5", props.class)} />
  );
}

/** The buttons, primary first: stacked full width, in the order Tab reaches them. */
export function DrawerFooter(props: ComponentProps<"div">) {
  const rest = omit(props, "class");
  return (
    <div
      data-slot="drawer-footer"
      {...rest}
      class={cn("mt-auto flex flex-col gap-2", props.class)}
    />
  );
}

export function DrawerTitle(
  props: Omit<ComponentProps<typeof SdkDrawerTitle>, "class"> & { class?: string },
) {
  const rest = omit(props, "class");
  return (
    <SdkDrawerTitle {...rest} class={cn("text-lg leading-tight font-semibold", props.class)} />
  );
}

export function DrawerDescription(
  props: Omit<ComponentProps<typeof SdkDrawerDescription>, "class"> & { class?: string },
) {
  const rest = omit(props, "class");
  return <SdkDrawerDescription {...rest} class={cn("text-sm text-text-muted", props.class)} />;
}

export type DrawerCloseProps = Omit<ComponentProps<typeof SdkDrawerClose>, "class"> &
  TriggerStyle & { class?: string };

/** Closes the drawer: a Button. A Promise from `action` keeps it open and the button pending. */
export function DrawerClose(props: DrawerCloseProps) {
  const rest = omit(props, "variant", "size", "render");
  return <SdkDrawerClose {...rest} render={props.render ?? asButton(props)} />;
}
