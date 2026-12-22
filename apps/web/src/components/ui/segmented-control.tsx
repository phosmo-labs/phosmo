import type { ComponentProps } from "@solidjs/web";
import {
  SegmentedControlIndicator as SdkSegmentedControlIndicator,
  SegmentedControlItem as SdkSegmentedControlItem,
  SegmentedControl as SdkSegmentedControl,
} from "@ui-sdk/solid/segmented-control";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

export type SegmentedControlSize = "sm" | "md";
export type SegmentedControlTone = "neutral" | "up" | "down";

export type SegmentedControlProps = Omit<
  ComponentProps<typeof SdkSegmentedControl>,
  "class" | "orientation"
> & {
  size?: SegmentedControlSize;
  /** What the checked item sits on: `up` and `down` tint it like a price, for buy and sell. */
  tone?: SegmentedControlTone;
  class?: string;
};

// Heights match the controls' sm and md; the radius is the item's plus the gap.
const sizes = {
  sm: "h-8 gap-0.5 rounded-[calc(var(--radius-md)+--spacing(0.5))] p-0.5 *:data-[slot=segmented-control-item]:h-7 *:data-[slot=segmented-control-item]:px-2.5",
  md: "h-10 gap-1 rounded-[calc(var(--radius-md)+--spacing(1))] p-1 *:data-[slot=segmented-control-item]:h-8 *:data-[slot=segmented-control-item]:px-3",
} satisfies Record<SegmentedControlSize, string>;

const tones = {
  neutral: "bg-surface-raised",
  up: "bg-price-up-raised",
  down: "bg-price-down-raised",
} satisfies Record<SegmentedControlTone, string>;

// Until the indicator is placed (server render, first frame), the checked
// item draws its own background.
const unplacedTones = {
  neutral: "[&:not(:has(>[data-visible]))>[data-checked]]:bg-surface-raised",
  up: "[&:not(:has(>[data-visible]))>[data-checked]]:bg-price-up-raised",
  down: "[&:not(:has(>[data-visible]))>[data-checked]]:bg-price-down-raised",
} satisfies Record<SegmentedControlTone, string>;

/**
 * One choice from a short row of options, like the MON split steps or status
 * chips. Name it with a FieldLabel or `aria-label`.
 */
export function SegmentedControl(props: SegmentedControlProps) {
  const rest = omit(props, "class", "size", "tone", "children");
  return (
    <SdkSegmentedControl
      {...rest}
      data-size={props.size ?? "md"}
      class={cn(
        "relative inline-flex w-fit items-center bg-surface-2 data-disabled:opacity-50 [&:not(:has(>[data-visible]))>[data-checked]]:shadow-xs",
        sizes[props.size ?? "md"],
        unplacedTones[props.tone ?? "neutral"],
        props.class,
      )}
    >
      {/* Moved with translate, which the compositor animates; left would
          lay the page out again on every frame. */}
      <SdkSegmentedControlIndicator
        class={cn(
          "absolute top-0 left-0 h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width) translate-x-(--segmented-control-indicator-left) translate-y-(--segmented-control-indicator-top) rounded-md shadow-xs transition-[translate,width,background-color] duration-normal ease-out not-data-visible:hidden",
          tones[props.tone ?? "neutral"],
        )}
      />
      {props.children}
    </SdkSegmentedControl>
  );
}

export type SegmentedControlItemProps = Omit<
  ComponentProps<typeof SdkSegmentedControlItem>,
  "class"
> & {
  class?: string;
};

export function SegmentedControlItem(props: SegmentedControlItemProps) {
  const rest = omit(props, "class");
  return (
    <SdkSegmentedControlItem
      {...rest}
      class={cn(
        "relative inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md text-sm font-medium whitespace-nowrap text-text-muted transition-colors duration-fast ease-out select-none not-data-disabled:hover:text-text data-checked:text-text data-disabled:cursor-not-allowed data-disabled:opacity-50 [&>svg]:size-4",
        props.class,
      )}
    />
  );
}
