import type { ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

/**
 * A placeholder shaped like the content that is still loading. Size it with
 * classes. Hidden from screen readers: the loading region says it's busy.
 */
export function Skeleton(props: ComponentProps<"div">) {
  const rest = omit(props, "class");
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      {...rest}
      class={cn("animate-pulse rounded-md bg-surface-2", props.class)}
    />
  );
}
