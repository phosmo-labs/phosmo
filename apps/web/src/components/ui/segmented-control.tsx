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
  class?: string;
};

// Heights match the controls' sm and md; the radius is the item's plus the gap.
const sizes = {
  sm: "h-8 gap-0.5 rounded-[calc(var(--radius-md)+--spacing(0.5))] p-0.5 *:data-[slot=segmented-control-item]:h-7 *:data-[slot=segmented-control-item]:px-2.5",
  md: "h-10 gap-1 rounded-[calc(var(--radius-md)+--spacing(1))] p-1 *:data-[slot=segmented-control-item]:h-8 *:data-[slot=segmented-control-item]:px-3",
} satisfies Record<SegmentedControlSize, string>;

/**
 * One choice from a short row of options, like the MON split steps or status
 * chips. Name it with a FieldLabel or `aria-label`. `--segment-fill` and
 * `--segment-ring` colour the checked item's shape, for options that have a
 * colour of their own.
 */
export function SegmentedControl(props: SegmentedControlProps) {
  const rest = omit(props, "class", "size", "children");
  return (
    <SdkSegmentedControl
      {...rest}
      data-size={props.size ?? "md"}
      class={cn(
        // Until the indicator is placed (server render, first frame), the
        // checked item draws its own background.
        "relative inline-flex w-fit items-center bg-surface-2 aria-invalid:ring-1 aria-invalid:ring-danger data-disabled:opacity-50 [&:not(:has(>[data-visible]))>[data-checked]]:bg-(--segment-fill,var(--color-surface-raised)) [&:not(:has(>[data-visible]))>[data-checked]]:shadow-xs",
        sizes[props.size ?? "md"],
        props.class,
      )}
    >
      {/* Moved with translate, which the compositor animates; left would
          lay the page out again on every frame. */}
      <SdkSegmentedControlIndicator class="absolute top-0 left-0 h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width) translate-x-(--segmented-control-indicator-left) translate-y-(--segmented-control-indicator-top) rounded-md bg-(--segment-fill,var(--color-surface-raised)) shadow-xs inset-ring inset-ring-[color:var(--segment-ring,transparent)] transition-[translate,width] duration-normal ease-out not-data-visible:hidden" />
      {props.children}
    </SdkSegmentedControl>
  );
}

export type SegmentedControlItemProps = Omit<
  ComponentProps<typeof SdkSegmentedControlItem>,
  "class"
> & {
  /** Its text while checked: `up` and `down` colour it like a price, for buy and sell. */
  tone?: SegmentedControlTone;
  class?: string;
};

// The checked text keeps its colour under the pointer.
const tones = {
  neutral: "data-checked:text-text",
  up: "data-checked:text-price-up data-checked:not-data-disabled:hover:text-price-up",
  down: "data-checked:text-price-down data-checked:not-data-disabled:hover:text-price-down",
} satisfies Record<SegmentedControlTone, string>;

export function SegmentedControlItem(props: SegmentedControlItemProps) {
  const rest = omit(props, "class", "tone");
  return (
    <SdkSegmentedControlItem
      {...rest}
      class={cn(
        "relative inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md text-sm font-medium whitespace-nowrap text-text-muted transition-colors duration-fast ease-out select-none not-data-disabled:hover:text-text data-disabled:cursor-not-allowed data-disabled:opacity-50 [&>svg]:size-4",
        tones[props.tone ?? "neutral"],
        props.class,
      )}
    />
  );
}
