import type { ComponentProps, JSX } from "@solidjs/web";
import { children, omit, Show } from "solid-js";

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
  // Resolved once: Show's check and the slot below would each build a JSX prop
  // again, and the copies' hydration keys miss the server's.
  const icon = children(() => props.icon);
  const description = children(() => props.description);
  const actions = children(() => props.children);
  return (
    <div
      data-slot="empty-state"
      {...rest}
      class={cn(
        "flex w-full min-w-0 flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-border px-6 py-10 text-center text-balance",
        props.class,
      )}
    >
      <Show when={icon()}>
        <div
          aria-hidden="true"
          class="flex size-10 items-center justify-center rounded-lg bg-surface-2 text-text-muted [&>svg]:size-5"
        >
          {icon()}
        </div>
      </Show>
      <div class="flex max-w-sm flex-col items-center gap-1.5">
        <p class="font-medium">{props.title}</p>
        <Show when={description()}>
          <p class="text-sm text-text-muted">{description()}</p>
        </Show>
      </div>
      <Show when={actions()}>
        <div class="flex flex-wrap items-center justify-center gap-2">{actions()}</div>
      </Show>
    </div>
  );
}
