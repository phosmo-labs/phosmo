import Flame from "@lucide/solid/icons/flame";
import Gauge from "@lucide/solid/icons/gauge";
import LayoutGrid from "@lucide/solid/icons/layout-grid";
import List from "@lucide/solid/icons/list";
import Lock from "@lucide/solid/icons/lock";
import Sparkles from "@lucide/solid/icons/sparkles";
import Trophy from "@lucide/solid/icons/trophy";
import { For } from "solid-js";

import { SegmentedControl, SegmentedControlItem } from "~/components/ui/segmented-control";
import { Toggle, ToggleGroup } from "~/components/ui/toggle";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";
import { cn } from "~/lib/cn";
import type { TokenChip, TokenFilter, TokenView } from "~/lib/token";
import { chips } from "~/lib/tokens";

// Discover's chips: one list at a time, each with its own order (as on
// pools.xyz), so there is no separate sort. Each says what it lists in a tip
// on hover or focus; a tap just picks it. On a wide screen they sit in one
// row after the "Tokens" heading, as tall as the view switch beside them;
// on a phone they scroll sideways under a fade.

export type FilterChange = <K extends keyof TokenFilter>(key: K, value: TokenFilter[K]) => void;

const chipIcons = {
  trending: Flame,
  new: Sparkles,
  top: Trophy,
  strong: Gauge,
  locked: Lock,
} satisfies Record<TokenChip, typeof Flame>;

export function TokenFilters(props: {
  filter: TokenFilter;
  onChange: FilterChange;
  class?: string;
}) {
  return (
    // Scrolls under the fade on a phone; the padding keeps focus rings inside the scroller.
    // From 1024px it all fits, so no fade: Safari clips a mask to the row's
    // box (it lacks the mask's no-clip), which cut off a pressed chip's sink
    // and shadow once the padding goes.
    <ToggleGroup
      aria-label="Show"
      value={[props.filter.chip]}
      onValueChange={(value) => {
        if (value[0]) props.onChange("chip", value[0]);
      }}
      deselectable={false}
      class={cn(
        "-my-1 -mr-4 min-w-0 scroll-fade-x [scrollbar-width:none] flex-nowrap gap-1.5 overflow-x-auto py-1 pr-4 pl-0.5 lg:mr-0 lg:overflow-visible lg:p-0 lg:[mask:none]",
        props.class,
      )}
    >
      <For each={chips}>
        {(chip) => {
          const Icon = chipIcons[chip.value];
          return (
            <Tooltip>
              <TooltipTrigger
                render={(part) => (
                  <Toggle
                    {...part}
                    value={chip.value}
                    variant="chip"
                    size="sm"
                    class="h-7 shrink-0 gap-1.5 pl-2.5 text-sm lg:h-8 [&_svg]:size-3.5"
                  >
                    <Icon aria-hidden="true" />
                    {chip.label}
                  </Toggle>
                )}
              />
              <TooltipContent>{chip.tip}</TooltipContent>
            </Tooltip>
          );
        }}
      </For>
    </ToggleGroup>
  );
}

/**
 * Cards or the table; on a phone the table is a list. Bordered like the
 * controls beside it, so the chosen view is a grey fill (`surface-active`)
 * with no shadow, as a pressed outline toggle tints: the segmented control's
 * raised white pill all but vanishes on a pale surface in light.
 */
export function ViewSwitch(props: {
  view: TokenView;
  onChange: (view: TokenView) => void;
  class?: string;
}) {
  return (
    <SegmentedControl
      aria-label="View"
      size="sm"
      value={props.view}
      onValueChange={(value) => {
        if (value === "cards" || value === "table") props.onChange(value);
      }}
      class={cn(
        "border border-border-button bg-surface *:data-[slot=segmented-control-indicator]:bg-surface-active *:data-[slot=segmented-control-indicator]:shadow-none *:data-[slot=segmented-control-item]:size-6.5 *:data-[slot=segmented-control-item]:px-0 [&:not(:has(>[data-visible]))>[data-checked]]:bg-surface-active [&:not(:has(>[data-visible]))>[data-checked]]:shadow-none",
        props.class,
      )}
    >
      <SegmentedControlItem value="cards" aria-label="Cards">
        <LayoutGrid aria-hidden="true" />
      </SegmentedControlItem>
      <SegmentedControlItem value="table" aria-label="Table">
        <List aria-hidden="true" />
      </SegmentedControlItem>
    </SegmentedControl>
  );
}
