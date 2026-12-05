import type { ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

// A surface for one piece of content: a seed card, the commit box, a stat.
// Parts share their padding through --card-spacing, so `size` sets it once.

export type CardProps = ComponentProps<"div"> & {
  size?: "sm" | "md";
};

export function Card(props: CardProps) {
  const rest = omit(props, "class", "size");
  return (
    <div
      data-slot="card"
      data-size={props.size ?? "md"}
      {...rest}
      class={cn(
        "group/card flex flex-col gap-(--card-spacing) overflow-hidden rounded-xl border border-border bg-surface py-(--card-spacing) text-sm text-text [--card-spacing:--spacing(5)] has-data-[slot=card-footer]:pb-0 data-[size=sm]:[--card-spacing:--spacing(3)]",
        props.class,
      )}
    />
  );
}

export function CardHeader(props: ComponentProps<"div">) {
  const rest = omit(props, "class");
  return (
    <div
      data-slot="card-header"
      {...rest}
      class={cn(
        "grid auto-rows-min items-start gap-1 px-(--card-spacing) has-data-[slot=card-action]:grid-cols-[1fr_auto]",
        props.class,
      )}
    />
  );
}

/** The card's title. Pass `role="heading"` and `aria-level` when it heads a section. */
export function CardTitle(props: ComponentProps<"div">) {
  const rest = omit(props, "class");
  return (
    <div
      data-slot="card-title"
      {...rest}
      class={cn(
        "text-base leading-snug font-semibold group-data-[size=sm]/card:text-sm",
        props.class,
      )}
    />
  );
}

export function CardDescription(props: ComponentProps<"div">) {
  const rest = omit(props, "class");
  return (
    <div
      data-slot="card-description"
      {...rest}
      class={cn("text-sm text-text-muted", props.class)}
    />
  );
}

/** Sits top right in the header, like a menu or an info button. */
export function CardAction(props: ComponentProps<"div">) {
  const rest = omit(props, "class");
  return (
    <div
      data-slot="card-action"
      {...rest}
      class={cn("col-start-2 row-span-2 row-start-1 self-start justify-self-end", props.class)}
    />
  );
}

export function CardContent(props: ComponentProps<"div">) {
  const rest = omit(props, "class");
  return <div data-slot="card-content" {...rest} class={cn("px-(--card-spacing)", props.class)} />;
}

export function CardFooter(props: ComponentProps<"div">) {
  const rest = omit(props, "class");
  return (
    <div
      data-slot="card-footer"
      {...rest}
      class={cn(
        "flex items-center gap-2 border-t border-border bg-surface-2 px-(--card-spacing) py-3",
        props.class,
      )}
    />
  );
}
