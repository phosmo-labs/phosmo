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
} from "@ui-sdk/solid/dialog";
import { omit, Show } from "solid-js";

import { cn } from "~/lib/cn";

import { IconButton } from "./icon-button";
import { asButton, backdrop, backdropFade, sheet, type TriggerStyle } from "./popup";

// A focused task over the page, like connecting a wallet. Dialog >
// DialogTrigger + DialogContent > DialogHeader (DialogTitle, DialogDescription),
// the body, DialogFooter (DialogClose buttons). On a phone it is a bottom sheet.

export { createDialogController } from "@ui-sdk/solid/dialog";

export type DialogProps = ComponentProps<typeof SdkDialog>;

/** `open`/`defaultOpen`/`onOpenChange`; `presentation` "auto" by default. */
export function Dialog(props: DialogProps) {
  return <SdkDialog presentation="auto" {...props} />;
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
};

// The X belongs to the dialog itself: it sits --dialog-spacing from the
// corner, and the radius is its own plus that gap. Everything else, footer
// buttons included, is content and lines up at --dialog-inset, like a field.
// As a sheet, the footer closes it off at the bottom of the screen and moves
// out to --dialog-spacing too.
export function DialogContent(props: DialogContentProps) {
  const rest = omit(props, "class", "children", "showClose", "closeLabel");
  return (
    <>
      <SdkDialogBackdrop class={cn(backdrop, backdropFade)} />
      <SdkDialogContent
        {...rest}
        class={cn(
          "fixed inset-0 m-auto flex h-fit max-h-[calc(100dvh-2rem)] w-[min(28rem,calc(100%-2rem))] flex-col gap-4 overflow-y-auto overscroll-contain rounded-[calc(var(--radius-lg)+var(--dialog-spacing))] border border-border bg-surface p-(--dialog-inset) text-text shadow-xl outline-none [--dialog-inset:--spacing(6)] [--dialog-pull:calc(var(--dialog-spacing)-var(--dialog-inset))] [--dialog-spacing:--spacing(4)]",
          "not-sheet:transition-[opacity,scale] not-sheet:duration-normal not-sheet:ease-out not-sheet:data-ending-style:scale-95 not-sheet:data-ending-style:opacity-0 not-sheet:data-starting-style:scale-95 not-sheet:data-starting-style:opacity-0",
          // ui-sdk places a sheet by its top, so the centring comes off.
          "sheet:inset-auto sheet:my-0 sheet:pt-0",
          sheet,
          "sheet:pb-[calc(var(--dialog-inset)+env(safe-area-inset-bottom))] sheet:has-[>[data-slot=dialog-footer]]:pb-[calc(var(--dialog-spacing)+env(safe-area-inset-bottom))]",
          props.class,
        )}
      >
        {props.children}
        <Show when={props.showClose ?? true}>
          <SdkDialogClose
            class="absolute top-(--dialog-spacing) right-(--dialog-spacing)"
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
      class={cn("flex flex-col gap-1.5 pr-6", props.class)}
    />
  );
}

/** The buttons, primary last: side by side, stacked on a narrow screen with the primary on top. */
export function DialogFooter(props: ComponentProps<"div">) {
  const rest = omit(props, "class");
  return (
    <div
      data-slot="dialog-footer"
      {...rest}
      class={cn(
        "flex flex-col-reverse gap-2 in-sheet:mx-(--dialog-pull) sm:flex-row sm:justify-end",
        props.class,
      )}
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
