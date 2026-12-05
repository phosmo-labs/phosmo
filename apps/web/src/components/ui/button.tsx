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
  class?: string;
  children?: JSX.Element;
};

const base =
  "relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg font-medium whitespace-nowrap transition-colors duration-fast ease-out select-none data-disabled:cursor-not-allowed data-disabled:not-data-loading:opacity-50 data-loading:cursor-progress data-pending:cursor-progress";

// popup-open (tokens.css): the trigger of a Menu, Popover or Select open beside
// it keeps its hover look, so it reads as the popup's source.
const variants = {
  primary:
    "bg-accent text-accent-fg popup-open:bg-accent-hover not-data-disabled:hover:bg-accent-hover not-data-disabled:active:bg-accent-pressed",
  secondary:
    "bg-surface-2 text-text popup-open:bg-surface-hover not-data-disabled:hover:bg-surface-hover not-data-disabled:active:bg-surface-active",
  outline:
    "border border-border-button bg-surface text-text popup-open:bg-surface-hover not-data-disabled:hover:bg-surface-hover not-data-disabled:active:bg-surface-active",
  ghost:
    "text-text popup-open:bg-surface-hover not-data-disabled:hover:bg-surface-hover not-data-disabled:active:bg-surface-active",
  danger:
    "bg-danger text-danger-fg popup-open:bg-danger-hover not-data-disabled:hover:bg-danger-hover not-data-disabled:active:bg-danger-pressed",
  // Text only: no height or padding, so it sits inline with text.
  link: "h-auto px-0 text-accent-text underline-offset-4 not-data-disabled:hover:underline",
} satisfies Record<ButtonVariant, string>;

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
      class={cn(base, sizes[props.size ?? "md"], variants[props.variant ?? "primary"], props.class)}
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
