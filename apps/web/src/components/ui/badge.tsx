import type { ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

export type BadgeVariant = "neutral" | "accent" | "success" | "danger" | "outline";

export type BadgeProps = ComponentProps<"span"> & {
  variant?: BadgeVariant;
};

export const badgeBase =
  "inline-flex h-6 w-fit shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-medium whitespace-nowrap [&>svg]:size-3.5 [&>svg]:shrink-0";

const variants = {
  neutral: "bg-surface-2 text-text-muted",
  accent: "bg-accent-subtle text-accent-text",
  success: "bg-success-subtle text-success",
  danger: "bg-danger-subtle text-danger-text",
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
