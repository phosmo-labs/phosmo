import Info from "@lucide/solid/icons/info";
import type { ComponentProps, JSX } from "@solidjs/web";
import {
  TooltipContent as SdkTooltipContent,
  TooltipTrigger as SdkTooltipTrigger,
  Tooltip as SdkTooltip,
} from "@ui-sdk/solid/tooltip";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

import { asButton, floating, type TriggerStyle } from "./popup";

// A few words of plain text on hover and keyboard focus. Touch has no hover,
// so a tip that matters there goes on an info button with `toggleable`, or in
// a Popover. Tooltip > TooltipTrigger + TooltipContent.

export type TooltipProps = ComponentProps<typeof SdkTooltip>;

/** `toggleable` for an info button that only shows the tip; `disabled` turns it off. */
export function Tooltip(props: TooltipProps) {
  // One delay for the whole app. Once a tooltip is open, the next opens at once.
  return <SdkTooltip delay={400} {...props} />;
}

export type TooltipTriggerProps = Omit<ComponentProps<typeof SdkTooltipTrigger>, "class"> &
  TriggerStyle & { class?: string };

/** A Button (outline by default); `render` puts the tip on an IconButton or other element. */
export function TooltipTrigger(props: TooltipTriggerProps) {
  const rest = omit(props, "variant", "size", "render");
  return <SdkTooltipTrigger {...rest} render={props.render ?? asButton(props)} />;
}

export type TooltipContentProps = Omit<ComponentProps<typeof SdkTooltipContent>, "class"> & {
  class?: string;
};

export function TooltipContent(props: TooltipContentProps) {
  const rest = omit(props, "class", "sideOffset");
  return (
    <SdkTooltipContent
      {...rest}
      sideOffset={props.sideOffset ?? 6}
      class={cn(
        floating,
        "max-w-64 origin-(--transform-origin) rounded-md px-2.5 py-1.5 text-sm shadow-md transition-[opacity,scale] duration-fast ease-out data-ending-style:scale-95 data-ending-style:opacity-0 data-instant:transition-none data-starting-style:scale-95 data-starting-style:opacity-0",
        props.class,
      )}
    />
  );
}

export type InfoTipProps = {
  /** What screen readers hear for the icon, like "About the score". */
  label: string;
  /** The tip. */
  children: JSX.Element;
  side?: TooltipContentProps["side"];
  class?: string;
};

/**
 * An info icon that shows a tip on hover, focus or a tap. It looks like a
 * plain icon, not a button: pressing it does nothing else. It stays a real
 * button underneath so keyboard and touch reach the tip.
 */
export function InfoTip(props: InfoTipProps) {
  return (
    <SdkTooltip delay={400} toggleable>
      <SdkTooltipTrigger
        render={(part) => (
          <button
            {...part}
            type="button"
            aria-label={props.label}
            class={cn(
              "inline-flex size-6 shrink-0 cursor-help items-center justify-center rounded-full text-text-muted transition-colors duration-fast hover:text-text [&_svg]:size-4",
              props.class,
            )}
          >
            <Info aria-hidden="true" />
          </button>
        )}
      />
      <TooltipContent side={props.side}>{props.children}</TooltipContent>
    </SdkTooltip>
  );
}
