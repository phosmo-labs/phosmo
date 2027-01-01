import type { ComponentProps, JSX } from "@solidjs/web";
import { Button as SdkButton } from "@ui-sdk/solid/button";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

import { Spinner } from "./spinner";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "tinted"
  | "outline"
  | "ghost"
  | "ghost-danger"
  | "danger"
  | "link";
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
  /**
   * How a press shows: "sink" (default) moves it down a pixel, "fill" only
   * darkens it, "still" keeps the hover fill, for a menu's trigger.
   */
  press?: ButtonPress;
  /** The plain fill, without the edge and highlight. */
  flat?: boolean;
  class?: string;
  children?: JSX.Element;
};

export const buttonBase =
  "relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow,translate] duration-fast ease-out select-none unavailable:not-data-loading:not-data-pending:cursor-not-allowed unavailable:not-data-loading:opacity-50 data-loading:cursor-progress data-pending:cursor-progress";

// popup-open (tokens.css): the trigger of an open Menu, Popover or Select
// keeps its hover look, so it reads as the popup's source.
const variants = {
  primary:
    "bg-accent text-accent-fg popup-open:bg-accent-hover not-unavailable:hover:bg-accent-hover",
  secondary:
    "bg-secondary text-text popup-open:bg-secondary-hover not-unavailable:hover:bg-secondary-hover",
  // The accent, softly: for an action that stays in view, like the header's
  // Launch, where a primary would compete with the page's own.
  tinted:
    "bg-accent-subtle text-accent-text popup-open:bg-accent-subtle-hover not-unavailable:hover:bg-accent-subtle-hover",
  outline:
    "border border-border-button bg-surface text-text popup-open:bg-surface-hover not-unavailable:hover:bg-surface-hover",
  ghost: "text-text popup-open:bg-secondary not-unavailable:hover:bg-secondary",
  // A ghost that turns red under the pointer, for taking something away that
  // can still be had back: an X in a row, with an Undo toast.
  "ghost-danger":
    "text-text popup-open:bg-danger-subtle popup-open:text-danger-text not-unavailable:hover:bg-danger-subtle not-unavailable:hover:text-danger-text not-unavailable:active:text-danger-text focus-visible:outline-danger",
  // The focus ring turns danger too, like an invalid field's.
  danger:
    "bg-danger text-danger-fg popup-open:bg-danger-hover not-unavailable:hover:bg-danger-hover focus-visible:outline-danger",
  // Text only: no height or padding, so it sits inline with text.
  link: "h-auto px-0 text-accent-text underline-offset-4 not-unavailable:hover:underline",
} satisfies Record<ButtonVariant, string>;

// The edge and its highlight (utilities.css). Both go along with the hover fill.
const edges = {
  primary:
    "edge popup-open:edge-hover not-unavailable:hover:edge-hover not-unavailable:active:edge-hover",
  secondary:
    "edge-neutral popup-open:edge-hover not-unavailable:hover:edge-hover not-unavailable:active:edge-hover",
  tinted:
    "edge-tinted popup-open:edge-hover not-unavailable:hover:edge-hover not-unavailable:active:edge-hover",
  outline:
    "edge-outline popup-open:edge-hover not-unavailable:hover:edge-hover not-unavailable:active:edge-hover",
  // A hovered ghost looks like a secondary: same fill, same edge.
  ghost:
    "popup-open:edge-neutral not-unavailable:hover:edge-neutral not-unavailable:active:edge-neutral",
  "ghost-danger":
    "popup-open:edge-tinted-danger not-unavailable:hover:edge-tinted-danger not-unavailable:active:edge-tinted-danger",
  danger:
    "edge popup-open:edge-hover not-unavailable:hover:edge-hover not-unavailable:active:edge-hover",
  link: "",
} satisfies Record<ButtonVariant, string>;

export type ButtonPress = "sink" | "fill" | "still";

// sink: the button drops a whole pixel (never blurry, unlike a scale) and
// keeps the hover fill, which shows the press on touch, where there's no
// hover. Under reduced motion it stays put and the fill darkens instead.
// fill: no motion; the fill darkens.
// still: no motion, the hover fill. A menu opens on the press itself, so its
// trigger would sink only sometimes: Chromium ends the press as the menu
// opens, Safari doesn't, and the press that closes it sinks in both.
// A link takes none of them.
const presses = {
  sink: {
    primary:
      "motion-safe:not-unavailable:active:bg-accent-hover motion-reduce:not-unavailable:active:bg-accent-pressed motion-safe:not-unavailable:not-data-pending:active:translate-y-px",
    secondary:
      "motion-safe:not-unavailable:active:bg-secondary-hover motion-reduce:not-unavailable:active:bg-secondary-pressed motion-safe:not-unavailable:not-data-pending:active:translate-y-px",
    tinted:
      "motion-safe:not-unavailable:active:bg-accent-subtle-hover motion-reduce:not-unavailable:active:bg-accent-subtle-pressed motion-safe:not-unavailable:not-data-pending:active:translate-y-px",
    outline:
      "motion-safe:not-unavailable:active:bg-surface-hover motion-reduce:not-unavailable:active:bg-surface-active motion-safe:not-unavailable:not-data-pending:active:translate-y-px",
    ghost:
      "motion-safe:not-unavailable:active:bg-secondary motion-reduce:not-unavailable:active:bg-secondary-hover motion-safe:not-unavailable:not-data-pending:active:translate-y-px",
    "ghost-danger":
      "motion-safe:not-unavailable:active:bg-danger-subtle motion-reduce:not-unavailable:active:bg-danger-subtle-pressed motion-safe:not-unavailable:not-data-pending:active:translate-y-px",
    danger:
      "motion-safe:not-unavailable:active:bg-danger-hover motion-reduce:not-unavailable:active:bg-danger-pressed motion-safe:not-unavailable:not-data-pending:active:translate-y-px",
    link: "",
  },
  fill: {
    primary: "not-unavailable:active:bg-accent-pressed",
    secondary: "not-unavailable:active:bg-secondary-pressed",
    tinted: "not-unavailable:active:bg-accent-subtle-pressed",
    outline: "not-unavailable:active:bg-surface-active",
    ghost: "not-unavailable:active:bg-secondary-hover",
    "ghost-danger": "not-unavailable:active:bg-danger-subtle-pressed",
    danger: "not-unavailable:active:bg-danger-pressed",
    link: "",
  },
  still: {
    primary: "not-unavailable:active:bg-accent-hover",
    secondary: "not-unavailable:active:bg-secondary-hover",
    tinted: "not-unavailable:active:bg-accent-subtle-hover",
    outline: "not-unavailable:active:bg-surface-hover",
    ghost: "not-unavailable:active:bg-secondary",
    "ghost-danger": "not-unavailable:active:bg-danger-subtle",
    danger: "not-unavailable:active:bg-danger-hover",
    link: "",
  },
} satisfies Record<ButtonPress, Record<ButtonVariant, string>>;

export const buttonSizes = {
  sm: "h-8 gap-1.5 px-3 text-sm",
  md: "h-10 gap-2 px-4 text-base",
  lg: "h-12 gap-2 px-5 text-lg",
} satisfies Record<ButtonSize, string>;

/** A button's classes, for a part of another component that looks like one, such as a page link. */
export function buttonLook(
  variant: ButtonVariant,
  size: ButtonSize = "md",
  options: { press?: ButtonPress; flat?: boolean } = {},
): string {
  return cn(
    buttonBase,
    buttonSizes[size],
    variants[variant],
    !options.flat && edges[variant],
    presses[options.press ?? "sink"][variant],
  );
}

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
        buttonLook(props.variant ?? "primary", props.size, {
          press: props.press,
          flat: props.flat,
        }),
        props.class,
      )}
      render={props.href ? (part) => <a {...part} href={props.href} /> : undefined}
    >
      {/* The label stays in the accessible name while the spinner shows, and
          keeps the width, so the button doesn't jump. An underline doesn't
          reach into an inline-flex box, so the label takes the button's own
          (a link's) and draws it. */}
      <span class="inline-flex items-center gap-[inherit] [text-decoration:inherit] in-data-loading:opacity-0 in-data-pending:opacity-0">
        {props.children}
      </span>
      <Spinner
        aria-hidden="true"
        class="absolute hidden in-data-loading:block in-data-pending:block"
      />
    </SdkButton>
  );
}
