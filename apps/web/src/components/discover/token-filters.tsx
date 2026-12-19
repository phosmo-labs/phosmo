import ArrowDown from "@lucide/solid/icons/arrow-down";
import ArrowUp from "@lucide/solid/icons/arrow-up";
import Flame from "@lucide/solid/icons/flame";
import Gauge from "@lucide/solid/icons/gauge";
import LayoutGrid from "@lucide/solid/icons/layout-grid";
import List from "@lucide/solid/icons/list";
import Lock from "@lucide/solid/icons/lock";
import Sparkles from "@lucide/solid/icons/sparkles";
import Trophy from "@lucide/solid/icons/trophy";
import { For, Show } from "solid-js";

import {
  Menu,
  MenuContent,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "~/components/ui/menu";
import { SegmentedControl, SegmentedControlItem } from "~/components/ui/segmented-control";
import { Toggle, ToggleGroup } from "~/components/ui/toggle";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";
import { cn } from "~/lib/cn";
import {
  firstDirection,
  type SortDirection,
  type TokenChip,
  type TokenFilter,
  type TokenSort,
  type TokenView,
} from "~/lib/token";
import { chips, type FilterKey, sorts } from "~/lib/tokens";

// Discover's chips: one list at a time, each with its own order (as on
// pools.xyz). Each says what it lists in a tip on hover or focus; a tap just
// picks it. On a wide screen they sit in one row after the "Tokens" heading,
// as tall as the view switch beside them; on a phone they scroll sideways
// under a fade. The table can sort a chip's list by a column: by its headers
// on a wide screen, and by the sort menu beside the view switch on a phone.

export type FilterChange = <K extends FilterKey>(key: K, value: TokenFilter[K]) => void;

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

/**
 * The table's sort on a phone, where its headers don't show: the column and
 * which way, named on the button ("↓ New holders") and picked from a menu.
 */
export function SortMenu(props: {
  sort: TokenSort;
  onChange: (sort: TokenSort) => void;
  class?: string;
}) {
  const option = () => sorts.find((s) => s.value === props.sort.key) ?? sorts[0];
  // The column's first direction first: "Newest first" leads for Age.
  const directions = (): SortDirection[] =>
    firstDirection[props.sort.key] === "asc" ? ["asc", "desc"] : ["desc", "asc"];
  return (
    <Menu>
      {/* The name holds the visible label, so voice control finds it by what it shows. */}
      <MenuTrigger
        size="sm"
        aria-label={`Sort by ${option().short ?? option().label}, ${option().order[props.sort.dir].toLowerCase()}`}
        class={cn("gap-1.5 px-2.5 text-[0.8125rem]", props.class)}
      >
        <Show
          when={props.sort.dir === "asc"}
          fallback={<ArrowDown aria-hidden="true" class="size-3.5" />}
        >
          <ArrowUp aria-hidden="true" class="size-3.5" />
        </Show>
        {option().short ?? option().label}
      </MenuTrigger>
      <MenuContent align="end">
        <MenuRadioGroup
          name="sort"
          value={props.sort.key}
          onValueChange={(key) => {
            const picked = sorts.find((s) => s.value === key);
            if (picked) props.onChange({ key: picked.value, dir: firstDirection[picked.value] });
          }}
        >
          <MenuLabel>Sort by</MenuLabel>
          <For each={sorts}>
            {(s) => <MenuRadioItem value={s.value}>{s.menu ?? s.label}</MenuRadioItem>}
          </For>
        </MenuRadioGroup>
        <MenuSeparator />
        <MenuRadioGroup
          name="order"
          value={props.sort.dir}
          onValueChange={(dir) => {
            if (dir === "asc" || dir === "desc") props.onChange({ key: props.sort.key, dir });
          }}
        >
          <MenuLabel>Order</MenuLabel>
          <For each={directions()}>
            {(dir) => <MenuRadioItem value={dir}>{option().order[dir]}</MenuRadioItem>}
          </For>
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  );
}
