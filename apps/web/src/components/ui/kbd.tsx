import type { ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

export type KbdProps = ComponentProps<"kbd">;

/**
 * A key, like the "/" in the search field that focuses it. Shown beside what
 * it does; the control itself names the shortcut (`aria-keyshortcuts`), so a
 * hint there is `aria-hidden`.
 */
export function Kbd(props: KbdProps) {
  const rest = omit(props, "class");
  return (
    <kbd
      data-slot="kbd"
      {...rest}
      class={cn(
        "inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-sm border border-border bg-surface-2 px-1 font-sans text-xs font-medium text-text-muted select-none",
        props.class,
      )}
    />
  );
}
