import type { ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

export type BadgeVariant = "neutral" | "accent" | "success" | "danger" | "outline";

export type BadgeProps = ComponentProps<"span"> & {
  variant?: BadgeVariant;
};

export const badgeBase =
  "inline-flex h-6 w-fit shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-medium whitespace-nowrap [&>svg]:size-3.5 [&>svg]:shrink-0";

// The fills are faint, so an edge in the text's colour sets each off from
// whatever is behind it.
const variants = {
  neutral: "bg-surface-2 text-text-muted inset-ring inset-ring-border",
  accent: "bg-accent-subtle text-accent-text inset-ring inset-ring-current/25",
  success: "bg-success-subtle text-success inset-ring inset-ring-current/25",
  danger: "bg-danger-subtle text-danger-text inset-ring inset-ring-current/25",
  outline: "border border-border text-text-muted",
} satisfies Record<BadgeVariant, string>;

/** A short status or label, like a seed's state. Not interactive. */
export function Badge(props: BadgeProps) {
  const rest = omit(props, "variant", "class");
  return (
    <span
      data-slot="badge"
      data-variant={props.variant ?? "neutral"}
      {...rest}
      class={cn(badgeBase, variants[props.variant ?? "neutral"], props.class)}
    />
  );
}
