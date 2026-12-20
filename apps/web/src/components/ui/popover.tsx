import Info from "@lucide/solid/icons/info";
import type { ComponentProps } from "@solidjs/web";
import {
  PopoverClose as SdkPopoverClose,
  PopoverContent as SdkPopoverContent,
  PopoverDescription as SdkPopoverDescription,
  PopoverTitle as SdkPopoverTitle,
  PopoverTrigger as SdkPopoverTrigger,
  Popover as SdkPopover,
} from "@ui-sdk/solid/popover";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

import {
  asButton,
  floating,
  floatingMotion,
  infoIcon,
  sheet,
  type SheetLook,
  type TriggerStyle,
} from "./popup";

// Rich content beside its trigger that can hold controls, like the score
// breakdown. Popover > PopoverTrigger (or PopoverInfoTrigger) +
// PopoverContent > PopoverTitle, PopoverDescription, anything else. A few
// words of plain text are a Tooltip.

export { createPopoverController } from "@ui-sdk/solid/popover";

/** `open`/`onOpenChange`, `openOnHover`, `presentation` ("sheet" or "auto" for a phone sheet). */
export const Popover = SdkPopover;

export type PopoverTriggerProps = Omit<ComponentProps<typeof SdkPopoverTrigger>, "class"> &
  TriggerStyle & { class?: string };

/** A Button (outline by default); `render` puts the trigger on another element. */
export function PopoverTrigger(props: PopoverTriggerProps) {
  const rest = omit(props, "variant", "size", "render");
  return <SdkPopoverTrigger {...rest} render={props.render ?? asButton(props)} />;
}

export type PopoverInfoTriggerProps = {
  /** What screen readers hear for the icon, like "About countdowns". */
  label: string;
  class?: string;
};

/**
 * An info icon that opens the popover, as InfoTip opens a tip: for an
 * explanation too long for a tip, or one that holds a link.
 */
export function PopoverInfoTrigger(props: PopoverInfoTriggerProps) {
  return (
    <SdkPopoverTrigger
      render={(part) => (
        <button {...part} type="button" aria-label={props.label} class={cn(infoIcon, props.class)}>
          <Info aria-hidden="true" />
        </button>
      )}
    />
  );
}

export type PopoverContentProps = Omit<ComponentProps<typeof SdkPopoverContent>, "class"> & {
  class?: string;
  /** How it sits when shown as a sheet. */
  sheetLook?: SheetLook;
};

export function PopoverContent(props: PopoverContentProps) {
  const rest = omit(props, "class", "sideOffset", "sheetLook");
  return (
    <SdkPopoverContent
      {...rest}
      data-sheet-look={props.sheetLook}
      sideOffset={props.sideOffset ?? 6}
      class={cn(
        floating,
        floatingMotion,
        "flex max-h-(--available-height) w-72 max-w-[calc(100vw-2rem)] flex-col gap-2 overflow-y-auto rounded-xl p-4",
        sheet,
        "sheet:max-w-lg sheet:px-6 sheet:pt-0",
        props.class,
      )}
    />
  );
}

export function PopoverTitle(
  props: Omit<ComponentProps<typeof SdkPopoverTitle>, "class"> & { class?: string },
) {
  const rest = omit(props, "class");
  return <SdkPopoverTitle {...rest} class={cn("text-sm font-semibold", props.class)} />;
}

export function PopoverDescription(
  props: Omit<ComponentProps<typeof SdkPopoverDescription>, "class"> & { class?: string },
) {
  const rest = omit(props, "class");
  return <SdkPopoverDescription {...rest} class={cn("text-sm text-text-muted", props.class)} />;
}

export type PopoverCloseProps = Omit<ComponentProps<typeof SdkPopoverClose>, "class"> &
  TriggerStyle & { class?: string };

/** Closes the popover: a Button. */
export function PopoverClose(props: PopoverCloseProps) {
  const rest = omit(props, "variant", "size", "render");
  return <SdkPopoverClose {...rest} render={props.render ?? asButton(props)} />;
}
