import type { ComponentProps, JSX } from "@solidjs/web";
import { Button as SdkButton } from "@ui-sdk/solid/button";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

import { Spinner } from "./spinner";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "link";
export type ButtonSize = "sm" | "md" | "lg";

export type ButtonProps = Omit<
  ComponentProps<typeof SdkButton>,
  "class" | "render" | "children"
> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /**
   * Busy from outside, like a form submit. An `onClick` that returns a Promise
   * needs no flag: the button is pending until it settles.
   */
  loading?: boolean;
  /** Renders a link that looks like a button. */
  href?: string;
  /** How a press shows: "sink" (default) moves it down a pixel, "fill" only darkens it. */
  press?: ButtonPress;
  /** The plain fill, without the edge and highlight. */
  flat?: boolean;
  class?: string;
  children?: JSX.Element;
};

const base =
  "relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg font-medium whitespace-nowrap transition-[color,background-color,border-color,translate] duration-fast ease-out select-none unavailable:cursor-not-allowed unavailable:not-data-loading:opacity-50 data-loading:cursor-progress data-pending:cursor-progress";

// popup-open (tokens.css): the trigger of a Menu, Popover or Select open beside
// it keeps its hover look, so it reads as the popup's source.
const variants = {
  primary:
    "bg-accent text-accent-fg popup-open:bg-accent-hover not-unavailable:hover:bg-accent-hover",
  secondary:
    "bg-surface-2 text-text popup-open:bg-surface-hover not-unavailable:hover:bg-surface-hover",
  outline:
    "border border-border-button bg-surface text-text popup-open:bg-surface-hover not-unavailable:hover:bg-surface-hover",
  ghost: "text-text popup-open:bg-surface-hover not-unavailable:hover:bg-surface-hover",
  danger:
    "bg-danger text-danger-fg popup-open:bg-danger-hover not-unavailable:hover:bg-danger-hover",
  // Text only: no height or padding, so it sits inline with text.
  link: "h-auto px-0 text-accent-text underline-offset-4 not-unavailable:hover:underline",
} satisfies Record<ButtonVariant, string>;

// The edge: a faint ring on every side over a light line inside the top. The
// ring covers the top row and the line shows on the row below, so the top
// reads as the button's edge, never the page. In dark the top row takes more
// black, or the line shows through and looks 2px tall. Outline's border is its
// edge, so it only takes the line: in light it matches the near-white fill and
// shows once hover darkens it; in dark it would read as a thicker border, so it
// only shows on hover, press and while its popup is open. It sinks with the
// button on press.
const edges = {
  primary:
    "shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1),inset_0_2px_0_rgb(255_255_255/0.2)] dark:shadow-[inset_0_1px_0_rgb(0_0_0/0.25),inset_0_0_0_1px_rgb(0_0_0/0.15),inset_0_2px_0_rgb(255_255_255/0.2)]",
  secondary:
    "shadow-[inset_0_0_0_1px_rgb(0_0_0/0.06),inset_0_2px_0_rgb(255_255_255/0.7)] dark:shadow-[inset_0_1px_0_rgb(0_0_0/0.35),inset_0_0_0_1px_rgb(0_0_0/0.12),inset_0_2px_0_rgb(255_255_255/0.06)]",
  outline:
    "shadow-[inset_0_1px_0_rgb(255_255_255/0.7)] dark:shadow-none dark:popup-open:shadow-[inset_0_1px_0_rgb(255_255_255/0.06)] dark:not-unavailable:hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.06)] dark:not-unavailable:active:shadow-[inset_0_1px_0_rgb(255_255_255/0.06)]",
  ghost: "",
  danger:
    "shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1),inset_0_2px_0_rgb(255_255_255/0.2)] dark:shadow-[inset_0_1px_0_rgb(0_0_0/0.25),inset_0_0_0_1px_rgb(0_0_0/0.15),inset_0_2px_0_rgb(255_255_255/0.2)]",
  link: "",
} satisfies Record<ButtonVariant, string>;

export type ButtonPress = "sink" | "fill";

// sink: the button drops a whole pixel (never blurry, unlike a scale) and
// keeps the hover fill, which shows the press on touch, where there's no
// hover. Under reduced motion it stays put and the fill darkens instead.
// fill: no motion; the fill darkens. A link takes neither.
const presses = {
  sink: {
    primary:
      "motion-safe:not-unavailable:active:bg-accent-hover motion-reduce:not-unavailable:active:bg-accent-pressed motion-safe:not-unavailable:not-data-pending:active:translate-y-px",
    secondary:
      "motion-safe:not-unavailable:active:bg-surface-hover motion-reduce:not-unavailable:active:bg-surface-active motion-safe:not-unavailable:not-data-pending:active:translate-y-px",
    outline:
      "motion-safe:not-unavailable:active:bg-surface-hover motion-reduce:not-unavailable:active:bg-surface-active motion-safe:not-unavailable:not-data-pending:active:translate-y-px",
    ghost:
      "motion-safe:not-unavailable:active:bg-surface-hover motion-reduce:not-unavailable:active:bg-surface-active motion-safe:not-unavailable:not-data-pending:active:translate-y-px",
    danger:
      "motion-safe:not-unavailable:active:bg-danger-hover motion-reduce:not-unavailable:active:bg-danger-pressed motion-safe:not-unavailable:not-data-pending:active:translate-y-px",
    link: "",
  },
  fill: {
    primary: "not-unavailable:active:bg-accent-pressed",
    secondary: "not-unavailable:active:bg-surface-active",
    outline: "not-unavailable:active:bg-surface-active",
    ghost: "not-unavailable:active:bg-surface-active",
    danger: "not-unavailable:active:bg-danger-pressed",
    link: "",
  },
} satisfies Record<ButtonPress, Record<ButtonVariant, string>>;

const sizes = {
  sm: "h-8 gap-1.5 px-3 text-sm",
  md: "h-10 gap-2 px-4 text-base",
  lg: "h-12 gap-2 px-5 text-lg",
} satisfies Record<ButtonSize, string>;

export function Button(props: ButtonProps) {
  const rest = omit(
    props,
    "variant",
    "size",
    "loading",
    "href",
    "press",
    "flat",
    "class",
    "children",
    "disabled",
    "focusableWhenDisabled",
  );
  return (
    <SdkButton
      {...rest}
      disabled={props.disabled || props.loading}
      focusableWhenDisabled={props.focusableWhenDisabled || props.loading}
      aria-busy={props.loading ? "true" : props["aria-busy"]}
      data-loading={props.loading ? "" : undefined}
      data-variant={props.variant ?? "primary"}
      data-size={props.size ?? "md"}
      data-press={props.press ?? "sink"}
      data-flat={props.flat ? "" : undefined}
      class={cn(
        base,
        sizes[props.size ?? "md"],
        variants[props.variant ?? "primary"],
        !props.flat && edges[props.variant ?? "primary"],
        presses[props.press ?? "sink"][props.variant ?? "primary"],
        props.class,
      )}
      render={props.href ? (part) => <a {...part} href={props.href} /> : undefined}
    >
      {/* The label stays in the accessible name while the spinner shows, and
          keeps the width, so the button doesn't jump. */}
      <span class="inline-flex items-center gap-[inherit] in-data-loading:opacity-0 in-data-pending:opacity-0">
        {props.children}
      </span>
      <Spinner
        aria-hidden="true"
        class="absolute hidden in-data-loading:block in-data-pending:block"
      />
    </SdkButton>
  );
}
