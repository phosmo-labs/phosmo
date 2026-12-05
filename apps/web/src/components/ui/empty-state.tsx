import type { ComponentProps, JSX } from "@solidjs/web";
import { omit, Show } from "solid-js";

import { cn } from "~/lib/cn";

// What a list shows when it has nothing yet, like no commitments in the
// Portfolio: an icon, a title, a line on why, and what to do next.

export type EmptyStateProps = Omit<ComponentProps<"div">, "title"> & {
  /** A lucide icon, drawn muted in a tile. */
  icon?: JSX.Element;
  title: JSX.Element;
  description?: JSX.Element;
  /** Buttons or links, as children. */
  children?: JSX.Element;
};

export function EmptyState(props: EmptyStateProps) {
  const rest = omit(props, "class", "icon", "title", "description", "children");
  return (
    <div
      data-slot="empty-state"
      {...rest}
      class={cn(
        "flex w-full min-w-0 flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-border px-6 py-10 text-center text-balance",
        props.class,
      )}
    >
      <Show when={props.icon}>
        <div
          aria-hidden="true"
          class="flex size-10 items-center justify-center rounded-lg bg-surface-2 text-text-muted [&>svg]:size-5"
        >
          {props.icon}
        </div>
      </Show>
      <div class="flex max-w-sm flex-col items-center gap-1.5">
        <p class="font-medium">{props.title}</p>
        <Show when={props.description}>
          <p class="text-sm text-text-muted">{props.description}</p>
        </Show>
      </div>
      <Show when={props.children}>
        <div class="flex flex-wrap items-center justify-center gap-2">{props.children}</div>
      </Show>
    </div>
  );
}
