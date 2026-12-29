import type { ComponentProps } from "@solidjs/web";
import {
  AlertDialog as SdkAlertDialog,
  AlertDialogBackdrop as SdkAlertDialogBackdrop,
  AlertDialogClose as SdkAlertDialogClose,
  AlertDialogContent as SdkAlertDialogContent,
  AlertDialogDescription as SdkAlertDialogDescription,
  AlertDialogTitle as SdkAlertDialogTitle,
  AlertDialogTrigger as SdkAlertDialogTrigger,
} from "@ui-sdk/solid/alert-dialog";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

import { asButton, backdrop, backdropFade, type TriggerStyle } from "./popup";

// A question that has to be answered before something is lost for good.
// AlertDialog > AlertDialogTrigger + AlertDialogContent > AlertDialogHeader
// (AlertDialogTitle, AlertDialogDescription), AlertDialogFooter with one
// AlertDialogClose per answer. Unlike a Dialog it has no X, a press outside
// leaves it open, and it stays a small box in the middle on a phone, so no
// swipe answers it by accident. Escape is a no.

export type AlertDialogProps = ComponentProps<typeof SdkAlertDialog>;

/** `open`/`defaultOpen`/`onOpenChange`. */
export function AlertDialog(props: AlertDialogProps) {
  return <SdkAlertDialog {...props} />;
}

export type AlertDialogTriggerProps = Omit<ComponentProps<typeof SdkAlertDialogTrigger>, "class"> &
  TriggerStyle & { class?: string };

/** A Button (outline by default); `render` puts the trigger on another element. */
export function AlertDialogTrigger(props: AlertDialogTriggerProps) {
  const rest = omit(props, "variant", "size", "render");
  return <SdkAlertDialogTrigger {...rest} render={props.render ?? asButton(props)} />;
}

export function AlertDialogContent(
  props: Omit<ComponentProps<typeof SdkAlertDialogContent>, "class"> & { class?: string },
) {
  const rest = omit(props, "class");
  return (
    <>
      <SdkAlertDialogBackdrop class={cn(backdrop, backdropFade)} />
      <SdkAlertDialogContent
        {...rest}
        class={cn(
          "fixed inset-0 m-auto flex h-fit max-h-[calc(100dvh-2rem)] w-[min(24rem,calc(100%-2rem))] flex-col gap-5 overflow-y-auto overscroll-contain rounded-[calc(var(--radius-lg)+--spacing(4))] border border-border bg-surface p-5 text-text shadow-xl outline-none",
          "transition-[opacity,scale] duration-normal ease-out data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
          props.class,
        )}
      />
    </>
  );
}

export function AlertDialogHeader(props: ComponentProps<"div">) {
  const rest = omit(props, "class");
  return (
    <div
      data-slot="alert-dialog-header"
      {...rest}
      class={cn("flex flex-col gap-1.5", props.class)}
    />
  );
}

/**
 * The answers, the safe one first: it has the focus when the dialog opens and
 * stands left of the one that goes through with it. On a phone they share the row.
 */
export function AlertDialogFooter(props: ComponentProps<"div">) {
  const rest = omit(props, "class");
  return (
    <div
      data-slot="alert-dialog-footer"
      {...rest}
      class={cn("flex flex-wrap gap-2 max-sm:*:flex-1 sm:justify-end", props.class)}
    />
  );
}

/** The question. */
export function AlertDialogTitle(
  props: Omit<ComponentProps<typeof SdkAlertDialogTitle>, "class"> & { class?: string },
) {
  const rest = omit(props, "class");
  return (
    <SdkAlertDialogTitle {...rest} class={cn("text-lg leading-tight font-semibold", props.class)} />
  );
}

/** What is lost. */
export function AlertDialogDescription(
  props: Omit<ComponentProps<typeof SdkAlertDialogDescription>, "class"> & { class?: string },
) {
  const rest = omit(props, "class");
  return (
    <SdkAlertDialogDescription
      {...rest}
      class={cn("text-sm text-pretty text-text-muted", props.class)}
    />
  );
}

export type AlertDialogCloseProps = Omit<ComponentProps<typeof SdkAlertDialogClose>, "class"> &
  TriggerStyle & { class?: string };

/**
 * An answer: a Button, secondary by default for the safe one. The other gets
 * `value="confirm"` and `variant="danger"`. A Promise from its `action` keeps
 * the dialog open and the button pending; one that rejects leaves it open.
 */
export function AlertDialogClose(props: AlertDialogCloseProps) {
  const rest = omit(props, "variant", "size", "render");
  return (
    <SdkAlertDialogClose
      {...rest}
      render={props.render ?? asButton({ variant: props.variant ?? "secondary", size: props.size })}
    />
  );
}
