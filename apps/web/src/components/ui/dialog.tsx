import X from "@lucide/solid/icons/x";
import type { ComponentProps } from "@solidjs/web";
import {
  DialogBackdrop as SdkDialogBackdrop,
  DialogClose as SdkDialogClose,
  DialogContent as SdkDialogContent,
  DialogDescription as SdkDialogDescription,
  DialogTitle as SdkDialogTitle,
  DialogTrigger as SdkDialogTrigger,
  Dialog as SdkDialog,
  createDialogController,
} from "@ui-sdk/solid/dialog";
import { omit, Show } from "solid-js";

import { cn } from "~/lib/cn";

import { IconButton } from "./icon-button";
import {
  asButton,
  backdrop,
  backdropFade,
  sheet,
  type SheetLook,
  type TriggerStyle,
} from "./popup";
import { snapBackRef } from "./snap-back"; // snap-back
import { swipeCloseRoot, swipeCloseRef } from "./swipe-close"; // swipe-close

// A focused task over the page, like connecting a wallet. Dialog >
// DialogTrigger + DialogContent > DialogHeader (DialogTitle, DialogDescription),
// the body, DialogFooter (DialogClose buttons). On a phone it is a bottom sheet.

export { createDialogController };

const SwipeCloseRoot = swipeCloseRoot(createDialogController); // swipe-close

export type DialogProps = ComponentProps<typeof SdkDialog>;

/** `open`/`defaultOpen`/`onOpenChange`; `presentation` "auto" by default. */
export function Dialog(props: DialogProps) {
  // swipe-close: without it, `return <SdkDialog presentation="auto" {...props} />;`.
  return (
    <SwipeCloseRoot controller={props.controller} dismissible={props.dismissible}>
      {(controller) => <SdkDialog presentation="auto" {...props} controller={controller()} />}
    </SwipeCloseRoot>
  );
}

export type DialogTriggerProps = Omit<ComponentProps<typeof SdkDialogTrigger>, "class"> &
  TriggerStyle & { class?: string };

/** A Button (outline by default); `render` puts the trigger on another element. */
export function DialogTrigger(props: DialogTriggerProps) {
  const rest = omit(props, "variant", "size", "render");
  return <SdkDialogTrigger {...rest} render={props.render ?? asButton(props)} />;
}

export type DialogContentProps = Omit<ComponentProps<typeof SdkDialogContent>, "class"> & {
  class?: string;
  /** The X in the corner. Leave it on unless the footer has the only way out. */
  showClose?: boolean;
  /** What screen readers hear for the X. */
  closeLabel?: string;
  /** How it sits when shown as a sheet. */
  sheetLook?: SheetLook;
};

// The X belongs to the dialog itself: it sits --dialog-spacing from the
// corner, and the radius is its own plus that gap. Everything else, footer
// buttons included, is content and lines up at --dialog-inset, like a field.
// As a sheet, the gap below a footer shrinks to --dialog-spacing.
// There the X is larger, for a finger, and the grip pushes the title down. So
// its middle stands on the title's first line, and its icon ends where the
// content does: 12px of its 44 reach past it. That holds for content that
// starts with the title, as LastLook's does. --dialog-close-room is what of
// the X lies over the content, which a title keeps clear.
export function DialogContent(props: DialogContentProps) {
  const rest = omit(props, "class", "children", "showClose", "closeLabel", "sheetLook");
  const swipeClose = swipeCloseRef(); // swipe-close
  const snapBack = snapBackRef(); // snap-back
  return (
    <>
      <SdkDialogBackdrop class={cn(backdrop, backdropFade)} />
      <SdkDialogContent
        {...rest}
        data-sheet-look={props.sheetLook}
        ref={[swipeClose, snapBack, props.ref]} // swipe-close, snap-back: without both, no ref here
        class={cn(
          "fixed inset-0 m-auto flex h-fit max-h-[calc(100dvh-2rem)] w-[min(28rem,calc(100%-2rem))] flex-col gap-(--dialog-gap) overflow-y-auto overscroll-contain rounded-[calc(var(--radius-lg)+var(--dialog-spacing))] border border-border bg-surface p-(--dialog-inset) text-text shadow-xl outline-none [--dialog-close-room:--spacing(6)] [--dialog-gap:--spacing(4)] [--dialog-inset:--spacing(6)] [--dialog-spacing:--spacing(4)]",
          "not-sheet:transition-[opacity,scale] not-sheet:duration-normal not-sheet:ease-out not-sheet:data-ending-style:scale-95 not-sheet:data-ending-style:opacity-0 not-sheet:data-starting-style:scale-95 not-sheet:data-starting-style:opacity-0",
          // ui-sdk places a sheet by its top, so the centring comes off.
          "sheet:inset-auto sheet:my-0 sheet:pt-0 sheet:[--dialog-close-room:--spacing(8)]",
          sheet,
          "sheet:pb-[calc(var(--dialog-inset)+env(safe-area-inset-bottom))] sheet:has-[>[data-slot=dialog-footer]]:pb-[calc(var(--dialog-spacing)+env(safe-area-inset-bottom))]",
          // Detached, the bottom matches the sides; anchored, it's padded like
          // an edge sheet, less the home indicator (drawer.tsx).
          "detached:sheet:pb-[max(var(--dialog-inset),calc(env(safe-area-inset-bottom)-var(--sheet-gap)))]",
          "anchored:sheet:pb-(--dialog-inset) anchored:sheet:has-[>[data-slot=dialog-footer]]:pb-(--dialog-spacing)",
          props.class,
        )}
      >
        {props.children}
        <Show when={props.showClose ?? true}>
          <SdkDialogClose
            class="absolute top-(--dialog-spacing) right-(--dialog-spacing) in-sheet:top-[calc(var(--sheet-grip)+var(--dialog-gap)+(var(--text-lg)*var(--leading-tight)---spacing(11))/2)] in-sheet:right-[calc(var(--dialog-inset)-(--spacing(11)-var(--dialog-close-room)))] in-sheet:size-11 in-sheet:[&_svg]:size-5"
            render={(part) => (
              <IconButton {...part} label={props.closeLabel ?? "Close"} variant="ghost" size="sm">
                <X aria-hidden="true" />
              </IconButton>
            )}
          />
        </Show>
      </SdkDialogContent>
    </>
  );
}

/** Title and description, clear of the X in the corner. */
export function DialogHeader(props: ComponentProps<"div">) {
  const rest = omit(props, "class");
  return (
    <div
      data-slot="dialog-header"
      {...rest}
      class={cn("flex flex-col gap-1.5 pr-(--dialog-close-room)", props.class)}
    />
  );
}

/**
 * The buttons, primary first, so Tab reaches it first: stacked on a narrow
 * screen with the primary on top, side by side with it on the right.
 */
export function DialogFooter(props: ComponentProps<"div">) {
  const rest = omit(props, "class");
  return (
    <div
      data-slot="dialog-footer"
      {...rest}
      class={cn("flex flex-col gap-2 sm:flex-row-reverse sm:justify-start", props.class)}
    />
  );
}

export function DialogTitle(
  props: Omit<ComponentProps<typeof SdkDialogTitle>, "class"> & { class?: string },
) {
  const rest = omit(props, "class");
  return (
    <SdkDialogTitle {...rest} class={cn("text-lg leading-tight font-semibold", props.class)} />
  );
}

export function DialogDescription(
  props: Omit<ComponentProps<typeof SdkDialogDescription>, "class"> & { class?: string },
) {
  const rest = omit(props, "class");
  return <SdkDialogDescription {...rest} class={cn("text-sm text-text-muted", props.class)} />;
}

export type DialogCloseProps = Omit<ComponentProps<typeof SdkDialogClose>, "class"> &
  TriggerStyle & { class?: string };

/** Closes the dialog: a Button. A Promise from `action` keeps it open and the button pending. */
export function DialogClose(props: DialogCloseProps) {
  const rest = omit(props, "variant", "size", "render");
  return <SdkDialogClose {...rest} render={props.render ?? asButton(props)} />;
}
