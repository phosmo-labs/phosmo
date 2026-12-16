import Clock from "@lucide/solid/icons/clock";
import Gauge from "@lucide/solid/icons/gauge";
import LayoutGrid from "@lucide/solid/icons/layout-grid";
import List from "@lucide/solid/icons/list";
import Lock from "@lucide/solid/icons/lock";
import { For } from "solid-js";

import { SegmentedControl, SegmentedControlItem } from "~/components/ui/segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger } from "~/components/ui/select";
import { Toggle, ToggleGroup } from "~/components/ui/toggle";
import { cn } from "~/lib/cn";
import type { TokenChip, TokenFilter, TokenView } from "~/lib/token";
import { chips, sorts } from "~/lib/tokens";

// Discover's filters for tokens: chips, one at a time, then the sort. On a
// wide screen they sit in one row after the "Tokens" heading; on a phone the
// sort comes first, short and small, and the chips scroll sideways after it
// under a fade. On a wide screen the chips are as tall as the sort and the
// view switch beside them, so the row reads as one line of controls.

export type FilterChange = <K extends keyof TokenFilter>(key: K, value: TokenFilter[K]) => void;

// Every chip but All says what it keeps with an icon.
const chipIcons: Record<TokenChip, typeof Clock | undefined> = {
  all: undefined,
  today: Clock,
  strong: Gauge,
  locked: Lock,
};

const sortLabel = (sort: TokenFilter["sort"]) => sorts.find((option) => option.value === sort);

export function TokenFilters(props: {
  filter: TokenFilter;
  onChange: FilterChange;
  class?: string;
}) {
  return (
    <div class={cn("flex min-w-0 items-center gap-2", props.class)}>
      {/* Scrolls under the fade on a phone; the padding keeps focus rings inside the scroller. */}
      <ToggleGroup
        aria-label="Show"
        value={[props.filter.chip]}
        onValueChange={(value) => {
          if (value[0]) props.onChange("chip", value[0]);
        }}
        deselectable={false}
        class="order-2 -my-1 -mr-4 min-w-0 flex-1 scroll-fade-x [scrollbar-width:none] flex-nowrap gap-1.5 overflow-x-auto py-1 pr-4 pl-0.5 lg:order-1 lg:mr-0 lg:flex-none lg:overflow-visible lg:p-0"
      >
        <For each={chips}>
          {(chip) => {
            const Icon = chipIcons[chip.value];
            return (
              <Toggle
                value={chip.value}
                variant="chip"
                size="sm"
                class={cn("h-7 shrink-0 gap-1.5 text-sm lg:h-8 [&_svg]:size-3.5", Icon && "pl-2.5")}
              >
                {Icon ? <Icon aria-hidden="true" /> : null}
                {chip.label}
              </Toggle>
            );
          }}
        </For>
      </ToggleGroup>
      <Select
        items={sorts}
        value={props.filter.sort}
        onValueChange={(value) => {
          if (value) props.onChange("sort", value);
        }}
      >
        <SelectTrigger
          size="sm"
          aria-label="Sort"
          class="order-1 w-auto shrink-0 gap-1.5 border-border-button max-lg:h-7 lg:order-2 pointer-coarse:text-sm"
        >
          {/* The phone's row is narrow: the short label, without "Sort:". */}
          <span class="lg:hidden">{sortLabel(props.filter.sort)?.short}</span>
          <span class="max-lg:hidden">
            <span aria-hidden="true" class="text-text-muted">
              Sort:{" "}
            </span>
            {sortLabel(props.filter.sort)?.label}
          </span>
        </SelectTrigger>
        <SelectContent align="end">
          <For each={sorts}>
            {(sort) => <SelectItem value={sort.value}>{sort.label}</SelectItem>}
          </For>
        </SelectContent>
      </Select>
    </div>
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
