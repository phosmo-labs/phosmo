import type { ComponentProps } from "@solidjs/web";
import {
  ToggleGroup as SdkToggleGroup,
  ToggleIcon as SdkToggleIcon,
  Toggle as SdkToggle,
} from "@ui-sdk/solid/toggle";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

import { buttonBase, type ButtonSize, buttonSizes } from "./button";
import { iconButtonSizes } from "./icon-button";

export type ToggleVariant = "ghost" | "outline" | "chip";

export type ToggleProps = Omit<ComponentProps<typeof SdkToggle>, "class" | "aria-label"> & {
  variant?: ToggleVariant;
  size?: ButtonSize;
  /** Makes it icon-only and square: the accessible name, which stays the same pressed or not. */
  label?: string;
  class?: string;
};

// Pressed reads from the fill, never from the border: ghost takes
// a quiet fill and secondary's edge, outline keeps its border and only tints. A
// hovered toggle, pressed or not, steps one shade further. chip is a pill
// for one choice from a row of filters (Discover's status), raised like a
// button: unpressed it has the outline button's edge; pressed it turns solid
// and inverted with the colour buttons' edge (`chip-on`, utilities.css).
const variants = {
  ghost:
    "text-text not-unavailable:hover:bg-secondary not-unavailable:hover:edge-neutral data-pressed:bg-surface-2 data-pressed:edge-neutral data-pressed:not-unavailable:hover:bg-surface-hover data-pressed:not-unavailable:hover:edge-hover",
  outline:
    "edge-outline border border-border-button bg-surface text-text not-unavailable:hover:bg-surface-hover not-unavailable:hover:edge-hover data-pressed:bg-surface-hover data-pressed:edge-hover data-pressed:not-unavailable:hover:bg-surface-active",
  chip: "edge-outline rounded-full border border-border-button bg-surface px-3 text-text not-unavailable:hover:bg-surface-hover not-unavailable:hover:edge-hover data-pressed:chip-on data-pressed:not-unavailable:hover:bg-chip-on",
} satisfies Record<ToggleVariant, string>;

// Text toggles size their icon here; icon-only ones take IconButton's sizes.
const iconSizes = {
  sm: "[&_svg]:size-4",
  md: "[&_svg]:size-4.5",
  lg: "[&_svg]:size-5",
} satisfies Record<ButtonSize, string>;

// Sinks a pixel like a Button; under reduced motion the fill darkens instead.
const press =
  "motion-safe:not-unavailable:active:translate-y-px motion-reduce:not-unavailable:active:bg-surface-active";

/**
 * A button that stays pressed until pressed again, like Watch or Bookmark.
 * Always show its icon, in both states: pressed reads from the fill (and a
 * `ToggleIcon fill` icon), so nothing shifts. One of a few options is a
 * SegmentedControl; a setting that applies at once is a Switch.
 */
export function Toggle(props: ToggleProps) {
  const rest = omit(props, "variant", "size", "label", "class");
  const size = () => props.size ?? "md";
  return (
    <SdkToggle
      {...rest}
      aria-label={props.label}
      data-variant={props.variant ?? "outline"}
      data-size={size()}
      class={cn(
        buttonBase,
        buttonSizes[size()],
        props.label ? iconButtonSizes[size()] : iconSizes[size()],
        variants[props.variant ?? "outline"],
        press,
        props.class,
      )}
    />
  );
}

export type ToggleIconProps = Omit<ComponentProps<typeof SdkToggleIcon>, "class"> & {
  /** Fills a closed shape (star, bookmark, heart) while pressed. */
  fill?: boolean;
  class?: string;
};

/** The toggle's icon, hidden from screen readers: the text or `label` names it. */
export function ToggleIcon(props: ToggleIconProps) {
  const rest = omit(props, "fill", "class");
  return (
    <SdkToggleIcon
      {...rest}
      data-fill={props.fill ? "" : undefined}
      class={cn(
        "inline-flex shrink-0",
        props.fill && "in-data-pressed:[&>svg]:fill-current",
        props.class,
      )}
    />
  );
}

export type ToggleGroupProps<T extends string = string> = Omit<
  ComponentProps<typeof SdkToggleGroup<T>>,
  "class"
> & {
  class?: string;
};

/**
 * Toggles that share one value: `multiple` for a filter where several stay
 * on, else one at a time (a view switch). One tab stop, arrow keys between
 * them. Name it with `aria-label`.
 */
export function ToggleGroup<T extends string = string>(props: ToggleGroupProps<T>) {
  const rest = omit(props, "class");
  return (
    <SdkToggleGroup<T>
      {...rest}
      class={cn(
        "inline-flex flex-wrap items-center gap-1.5 data-[orientation=vertical]:flex-col",
        props.class,
      )}
    />
  );
}
