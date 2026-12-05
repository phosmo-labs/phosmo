import type { ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

// A link in the header nav. The router has no link component: it claims plain
// <a> elements and marks them itself, `aria-current="page"` on the page it
// shows and `data-active` on every page under it (the root only on itself).
// So this is a styled <a>, and components/ui still never imports the router.

export type NavLinkProps = ComponentProps<"a">;

/** `href` from the typed `paths` in src/router.ts. */
export function NavLink(props: NavLinkProps) {
  const rest = omit(props, "class");
  return (
    <a
      data-slot="nav-link"
      {...rest}
      class={cn(
        "inline-flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium text-text-muted transition-colors duration-fast hover:bg-surface-hover hover:text-text data-active:text-text [&_svg]:size-4 [&_svg]:shrink-0",
        props.class,
      )}
    />
  );
}
