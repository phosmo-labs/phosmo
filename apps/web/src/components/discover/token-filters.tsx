import ArrowDown from "@lucide/solid/icons/arrow-down";
import ArrowUp from "@lucide/solid/icons/arrow-up";
import ChevronDown from "@lucide/solid/icons/chevron-down";
import Flame from "@lucide/solid/icons/flame";
import Gauge from "@lucide/solid/icons/gauge";
import Layers from "@lucide/solid/icons/layers";
import LayoutGrid from "@lucide/solid/icons/layout-grid";
import List from "@lucide/solid/icons/list";
import Lock from "@lucide/solid/icons/lock";
import Sparkles from "@lucide/solid/icons/sparkles";
import Timer from "@lucide/solid/icons/timer";
import Trophy from "@lucide/solid/icons/trophy";
import Zap from "@lucide/solid/icons/zap";
import { Dynamic } from "@solidjs/web";
import { For, Show } from "solid-js";

import {
  Menu,
  MenuContent,
  MenuItemIcon,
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
  type LaunchFilter,
  type SortDirection,
  type TokenChip,
  type TokenFilter,
  type TokenSort,
  type TokenView,
} from "~/lib/token";
import { chips, type FilterKey, launches, sortLabel, sorts } from "~/lib/tokens";

// Discover's chips: one list at a time, each with its own order. Each says
// what it lists in a tip on hover or focus; a tap just picks it, so on touch
// a line under them (ChipCaption) says what the pressed one lists. On a wide
// screen they sit in one row after the "Tokens" heading, as tall as the view
// switch beside them; on a phone they scroll sideways under a fade. The table
// can sort a chip's list by a column: by its headers on a wide screen, and by
// the sort menu beside the view switch on a phone. Pressing the pressed chip
// again goes back to its own order.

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
      // The pressed chip, pressed again, asks to clear the group: it stays
      // pressed, and its list drops the table's sort for its own order.
      onValueChange={(value, details) => {
        if (value[0]) return props.onChange("chip", value[0]);
        details.cancel();
        if (props.filter.sort) props.onChange("chip", props.filter.chip);
      }}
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
 * What the pressed chip lists, in a line under the chips, for touch: it has
 * no hover to show their tips. After the table re-sorts the chip's list, it
 * names the sort instead, and how to go back to the chip's own order.
 */
export function ChipCaption(props: { filter: TokenFilter; class?: string }) {
  const chip = () => chips.find((c) => c.value === props.filter.chip) ?? chips[0];
  const text = () => {
    const sort = props.filter.sort;
    if (!sort) return chip().tip;
    return `Sorted by ${sortLabel(sort).toLowerCase()}. Tap ${chip().label} again to reset.`;
  };
  return <p class={cn("text-sm text-text-muted", props.class)}>{text()}</p>;
}

/** The bolt and the timer, in the colours they have on every card and token page. */
const launchIcons = {
  all: { icon: Layers, color: "text-text-muted" },
  instant: { icon: Zap, color: "text-signal-instant" },
  countdown: { icon: Timer, color: "text-signal-countdown" },
} satisfies Record<LaunchFilter, { icon: typeof Zap; color: string }>;

function LaunchIcon(props: { launch: LaunchFilter }) {
  return (
    <Dynamic
      component={launchIcons[props.launch].icon}
      aria-hidden="true"
      class={cn("size-3.5", launchIcons[props.launch].color)}
    />
  );
}

/**
 * How the listed tokens launched: all of them, at once, or after a countdown.
 * A menu rather than more chips: a chip is a list with an order of its own,
 * while this narrows whichever list is open.
 */
export function LaunchMenu(props: {
  launch: LaunchFilter;
  onChange: (launch: LaunchFilter) => void;
  /** On a phone the icon stands alone, where the sort menu needs the room. */
  compact?: boolean;
  class?: string;
}) {
  const option = () => launches.find((l) => l.value === props.launch) ?? launches[0];
  return (
    <Menu>
      {/* The name holds the visible label, so voice control finds it by what it shows. */}
      <MenuTrigger
        size="sm"
        aria-label={`Launch type: ${option().label}`}
        class={cn("gap-1.5 px-2.5 text-[0.8125rem]", props.class)}
      >
        <LaunchIcon launch={option().value} />
        <span class={props.compact ? "max-sm:sr-only" : undefined}>{option().label}</span>
        <ChevronDown
          aria-hidden="true"
          class={cn("-mr-0.5 size-3.5 text-text-muted", props.compact && "max-sm:hidden")}
        />
      </MenuTrigger>
      <MenuContent align="end" class="min-w-44">
        <MenuRadioGroup
          name="launch"
          value={option().value}
          onValueChange={(value) => {
            const picked = launches.find((l) => l.value === value);
            if (picked) props.onChange(picked.value);
          }}
        >
          <MenuLabel>Launch type</MenuLabel>
          <For each={launches}>
            {(l) => (
              <MenuRadioItem value={l.value} closeOnSelect>
                <MenuItemIcon>
                  <LaunchIcon launch={l.value} />
                </MenuItemIcon>
                {l.label}
              </MenuRadioItem>
            )}
          </For>
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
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
