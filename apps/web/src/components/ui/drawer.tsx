import type { ComponentProps } from "@solidjs/web";
import {
  DrawerBackdrop as SdkDrawerBackdrop,
  DrawerClose as SdkDrawerClose,
  DrawerContent as SdkDrawerContent,
  DrawerDescription as SdkDrawerDescription,
  DrawerTitle as SdkDrawerTitle,
  DrawerTrigger as SdkDrawerTrigger,
  Drawer as SdkDrawer,
} from "@ui-sdk/solid/drawer";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

import { asButton, backdrop, sheet, type TriggerStyle } from "./popup";

// A sheet from an edge that can be dragged away, like the commit sheet on a
// phone. Drawer > DrawerTrigger + DrawerContent > DrawerHeader (DrawerTitle,
// DrawerDescription), the body, DrawerFooter (DrawerClose buttons). For a task
// that is a dialog on a wide screen and a sheet on a phone, use Dialog: it
// becomes this sheet by itself.

export { createDrawerController } from "@ui-sdk/solid/drawer";

/** `open`/`onOpenChange`, `side` ("bottom" by default), `snapPoints`. */
export const Drawer = SdkDrawer;

export type DrawerTriggerProps = Omit<ComponentProps<typeof SdkDrawerTrigger>, "class"> &
  TriggerStyle & { class?: string };

/** A Button (outline by default); `render` puts the trigger on another element. */
export function DrawerTrigger(props: DrawerTriggerProps) {
  const rest = omit(props, "variant", "size", "render");
  return <SdkDrawerTrigger {...rest} render={props.render ?? asButton(props)} />;
}

export type DrawerContentProps = Omit<ComponentProps<typeof SdkDrawerContent>, "class"> & {
  class?: string;
};

// ui-sdk positions the sheet and slides it with `translate`; only its size
// and look are set here. A bottom drawer takes the shared sheet look.
export function DrawerContent(props: DrawerContentProps) {
  const rest = omit(props, "class");
  return (
    <>
      <SdkDrawerBackdrop class={backdrop} />
      <SdkDrawerContent
        {...rest}
        class={cn(
          "relative flex flex-col gap-4 border-border bg-surface px-6 pb-6 text-text shadow-xl outline-none",
          "data-[side=top]:mx-auto data-[side=top]:w-full data-[side=top]:max-w-lg data-[side=top]:rounded-b-2xl data-[side=top]:border-x data-[side=top]:border-b data-[side=top]:pt-[max(--spacing(6),env(safe-area-inset-top))]",
          "data-[side=left]:h-full data-[side=left]:w-80 data-[side=left]:max-w-[85vw] data-[side=left]:rounded-r-2xl data-[side=left]:border-r data-[side=left]:pt-6",
          "data-[side=right]:h-full data-[side=right]:w-80 data-[side=right]:max-w-[85vw] data-[side=right]:rounded-l-2xl data-[side=right]:border-l data-[side=right]:pt-6",
          sheet,
          // Covers the gap a drag past the edge opens. Only here: in a popup
          // that scrolls, it would add to the scroll height.
          "sheet:pb-[calc(--spacing(6)+env(safe-area-inset-bottom))] sheet:after:absolute sheet:after:-inset-x-px sheet:after:top-full sheet:after:h-24 sheet:after:bg-inherit sheet:after:content-['']",
          props.class,
        )}
      />
    </>
  );
}

export function DrawerHeader(props: ComponentProps<"div">) {
  const rest = omit(props, "class");
  return (
    <div data-slot="drawer-header" {...rest} class={cn("flex flex-col gap-1.5", props.class)} />
  );
}

/** The buttons, stacked full width with the primary on top: thumbs reach them. */
export function DrawerFooter(props: ComponentProps<"div">) {
  const rest = omit(props, "class");
  return (
    <div
      data-slot="drawer-footer"
      {...rest}
      class={cn("mt-auto flex flex-col-reverse gap-2", props.class)}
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
