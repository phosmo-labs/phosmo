import type { ComponentProps } from "@solidjs/web";
import {
  TabsIndicator as SdkTabsIndicator,
  TabsList as SdkTabsList,
  TabsPanel as SdkTabsPanel,
  TabsTab as SdkTabsTab,
  Tabs as SdkTabs,
} from "@ui-sdk/solid/tabs";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

// Sections of one page, like Presale and Quick on Discover, or a seed page's
// sections. Tabs > TabsList (named) > TabsTab, then a TabsPanel per tab with
// the same `value`. Pages of their own are links: NavLink or BottomTabBar. A
// TabsList is an underline or, with `variant="segmented"`, a filled switch.

export { createTabsController } from "@ui-sdk/solid/tabs";

export type TabsProps = Omit<ComponentProps<typeof SdkTabs>, "class" | "orientation"> & {
  class?: string;
};

/** `value`/`defaultValue`/`onValueChange`. Horizontal only: no screen has vertical tabs. */
export function Tabs(props: TabsProps) {
  const rest = omit(props, "class");
  return <SdkTabs {...rest} class={cn("flex flex-col gap-4", props.class)} />;
}

export type TabsVariant = "underline" | "segmented";
export type TabsSize = "sm" | "md";

export type TabsListProps = Omit<ComponentProps<typeof SdkTabsList>, "class"> & {
  /** underline: a seed page's sections. segmented: a filled switch like SegmentedControl, for a page's main split. */
  variant?: TabsVariant;
  /** segmented only: the controls' sm or md height. */
  size?: TabsSize;
  class?: string;
};

// underline: the line is an inset shadow and the indicator sits inside the
// list, since a list that scrolls sideways clips anything below its edge.
// With its scrollbar hidden, a fade marks an edge with more tabs beyond it.
// segmented: SegmentedControl's look; until the indicator is placed (server
// render, first frame), the selected tab draws its own fill.
const lists = {
  underline:
    "scroll-fade-x gap-1 overflow-x-auto shadow-[inset_0_-1px_0_var(--color-border)] [scrollbar-width:none] *:data-[slot=tabs-tab]:h-10 *:data-[slot=tabs-tab]:px-3 *:data-[slot=tabs-tab]:focus-visible:outline-offset-[-2px]",
  segmented:
    "w-fit items-center bg-surface-2 *:data-[slot=tabs-tab]:flex-1 [&:not(:has(>[data-visible]))>[data-selected]]:bg-surface-raised [&:not(:has(>[data-visible]))>[data-selected]]:shadow-xs",
} satisfies Record<TabsVariant, string>;

// Heights match the controls' sm and md; the radius is the tab's plus the gap.
const segmentedSizes = {
  sm: "h-8 gap-0.5 rounded-[calc(var(--radius-md)+--spacing(0.5))] p-0.5 *:data-[slot=tabs-tab]:h-7 *:data-[slot=tabs-tab]:px-2.5",
  md: "h-10 gap-1 rounded-[calc(var(--radius-md)+--spacing(1))] p-1 *:data-[slot=tabs-tab]:h-8 *:data-[slot=tabs-tab]:px-3",
} satisfies Record<TabsSize, string>;

// Moved with translate, which the compositor animates, like SegmentedControl's.
const indicators = {
  underline:
    "bottom-0 left-0 h-0.5 w-(--active-tab-width) translate-x-(--active-tab-left) rounded-full bg-accent",
  segmented:
    "top-0 left-0 h-(--active-tab-height) w-(--active-tab-width) translate-x-(--active-tab-left) translate-y-(--active-tab-top) rounded-md bg-surface-raised shadow-xs",
} satisfies Record<TabsVariant, string>;

/** Name it with `aria-label`. An underline list scrolls sideways when the tabs don't fit. */
export function TabsList(props: TabsListProps) {
  const rest = omit(props, "class", "children", "variant", "size");
  const variant = () => props.variant ?? "underline";
  return (
    <SdkTabsList
      {...rest}
      data-variant={variant()}
      class={cn(
        "relative flex",
        lists[variant()],
        variant() === "segmented" && segmentedSizes[props.size ?? "md"],
        props.class,
      )}
    >
      <SdkTabsIndicator
        class={cn(
          "absolute transition-[translate,width] duration-normal ease-out not-data-visible:hidden data-[activation-direction=none]:transition-none",
          indicators[variant()],
        )}
      />
      {props.children}
    </SdkTabsList>
  );
}

export type TabsTabProps = Omit<ComponentProps<typeof SdkTabsTab>, "class"> & {
  class?: string;
};

export function TabsTab(props: TabsTabProps) {
  const rest = omit(props, "class");
  return (
    <SdkTabsTab
      {...rest}
      class={cn(
        "relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap text-text-muted transition-colors duration-fast select-none not-data-disabled:hover:text-text data-disabled:cursor-not-allowed data-disabled:opacity-50 data-selected:text-text [&_svg]:size-4 [&_svg]:shrink-0",
        props.class,
      )}
    />
  );
}

export type TabsPanelProps = Omit<ComponentProps<typeof SdkTabsPanel>, "class"> & {
  class?: string;
};

export function TabsPanel(props: TabsPanelProps) {
  const rest = omit(props, "class");
  return <SdkTabsPanel {...rest} class={cn("rounded-md", props.class)} />;
}
