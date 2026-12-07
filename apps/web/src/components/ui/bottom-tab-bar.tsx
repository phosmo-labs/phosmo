import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

// The main nav on a phone: Discover, Create, Portfolio, Profile along the
// bottom edge. Each item is a page, so this is a <nav> of links (marked by the
// router, like NavLink), not tabs. Hidden from 768px, where the header nav
// takes over. While it shows, `--bottom-bar-offset` (base.css) is its height,
// so toasts, a sticky commit bar or the page's end can clear it. The page
// shows through it, blurred; with less transparency it's solid.

export type BottomTabBarProps = ComponentProps<"nav"> & {
  /** Fixed to the bottom of a phone screen; off to show it in place, as on /dev/ui. */
  pinned?: boolean;
};

/** Name it with `aria-label`, like "Main". */
export function BottomTabBar(props: BottomTabBarProps) {
  const rest = omit(props, "class", "pinned");
  const pinned = () => props.pinned ?? true;
  return (
    <nav
      data-slot="bottom-tab-bar"
      data-pinned={pinned() ? "" : undefined}
      {...rest}
      class={cn(
        "grid auto-cols-fr grid-flow-col border-t border-border bg-surface/80 pb-[env(safe-area-inset-bottom)] backdrop-blur-(--bar-blur) transparency-reduce:bg-surface transparency-reduce:backdrop-blur-none",
        pinned() && "fixed inset-x-0 bottom-0 z-sticky md:hidden",
        props.class,
      )}
    />
  );
}

export type BottomTabBarItemProps = ComponentProps<"a"> & {
  /** A lucide icon. */
  icon: JSX.Element;
};

export function BottomTabBarItem(props: BottomTabBarItemProps) {
  const rest = omit(props, "class", "icon", "children");
  return (
    <a
      data-slot="bottom-tab-bar-item"
      {...rest}
      class={cn(
        "flex h-16 min-w-0 flex-col items-center justify-center gap-1 text-xs font-medium text-text-muted transition-colors duration-fast focus-visible:outline-offset-[-2px] data-active:text-accent-text [&_svg]:size-6 [&_svg]:shrink-0",
        props.class,
      )}
    >
      <span aria-hidden="true" class="contents">
        {props.icon}
      </span>
      <span class="max-w-full truncate px-1">{props.children}</span>
    </a>
  );
}
