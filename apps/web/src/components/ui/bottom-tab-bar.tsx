import type { ComponentProps, JSX } from "@solidjs/web";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

// A main nav on a phone, along the bottom edge. Phosmo's app has none for now
// (its header carries the nav); this stays as a building block, on /dev/ui.
// Each item is a page, so this is a <nav> of links (marked by the router,
// like NavLink), not tabs. Hidden from 768px, where a header nav takes over. While it shows, `--bottom-bar-offset` (base.css) is its height,
// so toasts, a sticky commit bar or the page's end can clear it. The page
// shows through it, blurred; with less transparency, or `solid`, it doesn't.
//
// Pinned, it touches the bottom edge, so iPhone Safari (iOS 26) ends the page
// above its own toolbar and fills the strip behind that toolbar with the
// bar's background colour, at full strength: the two read as one surface.
// Safari skips an element with a backdrop-filter and falls back to the page
// colour, so the blur sits on a layer behind the items (`before:`), never on
// the <nav>. Nothing a page does makes that strip see-through; don't try.

export type BottomTabBarProps = ComponentProps<"nav"> & {
  /** Fixed to the bottom of a phone screen; off to show it in place, as on /dev/ui. */
  pinned?: boolean;
  /**
   * A solid surface instead of the blurred, see-through one. On a phone the
   * strip below the bar, behind Safari's toolbar, is always solid in the
   * bar's colour; a solid bar matches it, so the bottom of the screen looks
   * uniform. Without it, content scrolling under the bar tints the bar but
   * not that strip.
   */
  solid?: boolean;
};

/** Name it with `aria-label`, like "Main". */
export function BottomTabBar(props: BottomTabBarProps) {
  const rest = omit(props, "class", "pinned", "solid");
  const pinned = () => props.pinned ?? true;
  return (
    <nav
      data-slot="bottom-tab-bar"
      data-pinned={pinned() ? "" : undefined}
      data-solid={props.solid ? "" : undefined}
      {...rest}
      class={cn(
        "relative isolate grid auto-cols-fr grid-flow-col border-t border-border pb-[env(safe-area-inset-bottom)]",
        props.solid
          ? "bg-surface"
          : "bg-surface/80 before:absolute before:inset-0 before:-z-10 before:backdrop-blur-(--bar-blur) transparency-reduce:bg-surface transparency-reduce:before:hidden",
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
        "flex h-14 min-w-0 flex-col items-center justify-center gap-0.5 text-xs font-medium text-text-muted transition-colors duration-fast focus-visible:-outline-offset-2 data-active:text-accent-text [&_svg]:size-5 [&_svg]:shrink-0",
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
