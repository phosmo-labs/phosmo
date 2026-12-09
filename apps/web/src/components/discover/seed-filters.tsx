import { For, Show } from "solid-js";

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
import type { SeedFilter } from "~/lib/seed";
import { networks, sorts, statuses } from "~/lib/seeds";

// Presale's filters (wireframe "Discover"): status chips, one at a time, then
// the network (behind the multi-network flag) and the sort. On a phone the
// chips scroll sideways and the two selects sit borderless below them.

export type FilterChange = <K extends keyof SeedFilter>(key: K, value: SeedFilter[K]) => void;

// Borderless on a phone, its text lined up with the page edge; a small field from md.
const selectLook = "w-auto gap-1.5 max-md:border-transparent max-md:bg-transparent max-md:px-1";

export function SeedFilters(props: { filter: SeedFilter; onChange: FilterChange }) {
  return (
    <div class="flex min-w-0 flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:justify-end">
      {/* Scrolls under the fade on a phone; the padding keeps focus rings inside the scroller. */}
      <ToggleGroup
        aria-label="Status"
        value={[props.filter.status]}
        onValueChange={(value) => {
          if (value[0]) props.onChange("status", value[0]);
        }}
        deselectable={false}
        class="-mx-4 -my-1 scroll-fade-x [scrollbar-width:none] flex-nowrap overflow-x-auto px-4 py-1 md:mx-0 md:px-0 lg:overflow-visible"
      >
        <For each={statuses}>
          {(status) => (
            <Toggle value={status.value} variant="chip" size="sm">
              {status.label}
            </Toggle>
          )}
        </For>
      </ToggleGroup>
      <div class="flex items-center justify-between gap-2">
        <Show when={multiNetwork}>
          <Select
            items={networks}
            value={props.filter.chain}
            onValueChange={(value) => {
              if (value) props.onChange("chain", value);
            }}
          >
            <SelectTrigger size="sm" aria-label="Network" class={cn(selectLook, "max-md:-ml-1")}>
              <span aria-hidden="true" class="text-text-muted">
                Network:
              </span>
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
          <SelectTrigger size="sm" aria-label="Sort" class={cn(selectLook, "ml-auto max-md:-mr-1")}>
            <span aria-hidden="true" class="text-text-muted">
              Sort:
            </span>
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            <For each={sorts}>
              {(sort) => <SelectItem value={sort.value}>{sort.label}</SelectItem>}
            </For>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
