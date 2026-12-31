import type { ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

export type AlertVariant = "neutral" | "accent" | "warning" | "danger";

export type AlertProps = Omit<ComponentProps<"div">, "role"> & {
  variant?: AlertVariant;
  /**
   * Announce it the moment it appears (`role="alert"`), for an alert that
   * shows up after an action, like a failed transaction. Leave it off for a
   * banner that is part of the page, like a failed seed's state: screen
   * readers would interrupt the reader on every page load.
   */
  announce?: boolean;
};

const variants = {
  neutral: "border-border bg-surface text-text [&>svg]:text-text-muted",
  accent: "border-accent-subtle bg-accent-subtle text-text [&>svg]:text-accent-text",
  warning: "border-warning-border bg-warning-subtle text-text [&>svg]:text-warning-text",
  danger:
    "border-danger-subtle bg-danger-subtle text-danger-text *:data-[slot=alert-description]:text-danger-text",
} satisfies Record<AlertVariant, string>;

/** A message in the page: an optional leading icon, AlertTitle, AlertDescription. */
export function Alert(props: AlertProps) {
  const rest = omit(props, "class", "variant", "announce");
  return (
    <div
      data-slot="alert"
      data-variant={props.variant ?? "neutral"}
      role={props.announce ? "alert" : undefined}
      {...rest}
      class={cn(
        "grid gap-0.5 rounded-lg border px-4 py-3 text-sm has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-3 [&>svg]:row-span-2 [&>svg]:size-4 [&>svg]:translate-y-0.5",
        variants[props.variant ?? "neutral"],
        props.class,
      )}
    />
  );
}

export function AlertTitle(props: ComponentProps<"div">) {
  const rest = omit(props, "class");
  return <div data-slot="alert-title" {...rest} class={cn("font-semibold", props.class)} />;
}

export function AlertDescription(props: ComponentProps<"div">) {
  const rest = omit(props, "class");
  return (
    <div
      data-slot="alert-description"
      {...rest}
      class={cn("text-text-muted [&_p:not(:last-child)]:mb-2", props.class)}
    />
  );
}
