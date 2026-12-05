import type { ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

// A surface for one piece of content: a seed card, the commit box, a stat.
// `size` sets the insets once for every part: text sits --card-inset from each
// edge; a button in a corner (header action, footer) pulls out to the smaller
// --card-spacing. The default radius is a button's (lg) plus that gap, so they
// sit concentric; a card with other content in its corners may override it.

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
        "group/card flex flex-col gap-(--card-spacing) overflow-hidden rounded-[calc(var(--radius-lg)+var(--card-spacing))] border border-border bg-surface py-(--card-inset) text-sm text-text [--card-inset:--spacing(4)] [--card-pull:calc(var(--card-spacing)-var(--card-inset))] [--card-spacing:--spacing(3)] has-data-[slot=card-footer]:pb-0 data-[size=sm]:[--card-inset:--spacing(3)] data-[size=sm]:[--card-spacing:--spacing(2)]",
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
        "grid auto-rows-min items-start gap-1 px-(--card-inset) has-data-[slot=card-action]:grid-cols-[1fr_auto]",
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
      class={cn(
        "col-start-2 row-span-2 row-start-1 mt-(--card-pull) mr-(--card-pull) self-start justify-self-end",
        props.class,
      )}
    />
  );
}

export function CardContent(props: ComponentProps<"div">) {
  const rest = omit(props, "class");
  return <div data-slot="card-content" {...rest} class={cn("px-(--card-inset)", props.class)} />;
}

export function CardFooter(props: ComponentProps<"div">) {
  const rest = omit(props, "class");
  return (
    <div
      data-slot="card-footer"
      {...rest}
      class={cn(
        "flex items-center gap-2 border-t border-border bg-surface-2 p-(--card-inset) *:data-[slot=button]:my-(--card-pull) *:data-[slot=button]:first:ml-(--card-pull) *:data-[slot=button]:last:mr-(--card-pull)",
        props.class,
      )}
    />
  );
}
