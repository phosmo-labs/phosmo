import LayoutGrid from "@lucide/solid/icons/layout-grid";
import List from "@lucide/solid/icons/list";
import { For, Show } from "solid-js";

import { SegmentedControl, SegmentedControlItem } from "~/components/ui/segmented-control";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Toggle, ToggleGroup } from "~/components/ui/toggle";
import { cn } from "~/lib/cn";
import { multiNetwork } from "~/lib/features";
import type { SeedFilter, SeedView } from "~/lib/seed";
import { networks, sorts, statuses } from "~/lib/seeds";

// Presale's filters (direction D): status chips, one at a time, the network
// (behind the multi-network flag) and the sort. On a wide screen they sit in
// one row after the tabs; on a phone the sort comes first, short and small,
// and the chips scroll sideways after it under a fade.

export type FilterChange = <K extends keyof SeedFilter>(key: K, value: SeedFilter[K]) => void;

const sortLabel = (sort: SeedFilter["sort"]) => sorts.find((option) => option.value === sort);

export function SeedFilters(props: { filter: SeedFilter; onChange: FilterChange; class?: string }) {
  return (
    <div class={cn("flex min-w-0 items-center gap-2 lg:gap-1.5", props.class)}>
      {/* Scrolls under the fade on a phone; the padding keeps focus rings inside the scroller. */}
      <ToggleGroup
        aria-label="Status"
        value={[props.filter.status]}
        onValueChange={(value) => {
          if (value[0]) props.onChange("status", value[0]);
        }}
        deselectable={false}
        class="order-2 -my-1 -mr-4 min-w-0 flex-1 scroll-fade-x [scrollbar-width:none] flex-nowrap gap-1.5 overflow-x-auto py-1 pr-4 pl-0.5 lg:order-1 lg:mr-0 lg:flex-none lg:overflow-visible lg:p-0"
      >
        <For each={statuses}>
          {(status) => (
            <Toggle value={status.value} variant="chip" size="sm" class="h-7 text-sm">
              {status.label}
            </Toggle>
          )}
        </For>
      </ToggleGroup>
      <Show when={multiNetwork}>
        <Select
          items={networks}
          value={props.filter.chain}
          onValueChange={(value) => {
            if (value) props.onChange("chain", value);
          }}
        >
          <SelectTrigger
            size="sm"
            aria-label="Network"
            class="order-1 w-auto shrink-0 gap-1.5 border-border-button max-lg:h-7 lg:order-2 pointer-coarse:text-sm"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <For each={networks}>
              {(network) => <SelectItem value={network.value}>{network.label}</SelectItem>}
            </For>
          </SelectContent>
        </Select>
      </Show>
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

/** Cards or the table; on a phone the table is a list. */
export function ViewSwitch(props: {
  view: SeedView;
  onChange: (view: SeedView) => void;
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
        "border border-border-button bg-surface *:data-[slot=segmented-control-item]:size-6.5 *:data-[slot=segmented-control-item]:px-0",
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
