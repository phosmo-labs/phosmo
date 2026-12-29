import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";

import { cn } from "~/lib/cn";

/** One line of a `<dl>`: what it is, its value, and a smaller line under that. */
export function TermRow(props: {
  label: JSX.Element;
  children: JSX.Element;
  sub?: JSX.Element;
  class?: string;
}) {
  // Resolved once: `Show`'s check and the slot would each build it again.
  const sub = children(() => props.sub);
  return (
    <div class={cn("flex items-baseline justify-between gap-4", props.class)}>
      <dt class="shrink-0 text-text-muted">{props.label}</dt>
      <dd class="min-w-0 text-right font-medium tabular-nums">
        {props.children}
        <Show when={sub()}>
          <span class="block text-xs font-normal text-pretty text-text-muted">{sub()}</span>
        </Show>
      </dd>
    </div>
  );
}
