import SearchX from "@lucide/solid/icons/search-x";
import { createMemo, For, isPending, Loading, Show } from "solid-js";

import { SeedCard, SeedCardSkeleton } from "~/components/seed/seed-card";
import { Button } from "~/components/ui/button";
import { EmptyState } from "~/components/ui/empty-state";
import { formatCount } from "~/lib/format";
import type { SeedFilter } from "~/lib/seed";
import { getSeeds } from "~/lib/seeds";

// Discover's grid: four columns on a wide screen, one on a phone, a page of
// twelve at a time. A new filter or search shows skeletons; Load more keeps
// the cards and adds the next page under them.

const grid = "grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

/** A wide screen's row of placeholders. */
const SKELETONS = 4;

export type SeedListProps = {
  filter: SeedFilter;
  onLoadMore: () => void;
  /** Clears status, network and search, keeping the sort. */
  onClear: () => void;
};

export function SeedList(props: SeedListProps) {
  const page = createMemo(() => getSeeds(props.filter));
  // Everything but the page count: a change here re-arms the skeletons.
  const listKey = createMemo(() => {
    const { limit: _, ...rest } = props.filter;
    return JSON.stringify(rest);
  });
  return (
    <Loading on={listKey()} fallback={<SeedGridSkeleton />}>
      <Show when={page().total > 0} fallback={<NoMatches onClear={props.onClear} />}>
        <ul class={grid}>
          {/* Keyed by id: Load more keeps the cards already shown. */}
          <For each={page().seeds} keyed={(seed) => seed.id}>
            {(seed) => (
              <li class="flex">
                <SeedCard seed={seed()} class="flex-1" />
              </li>
            )}
          </For>
        </ul>
        <Show when={page().seeds.length < page().total}>
          <div class="mt-8 flex justify-center">
            <Button variant="outline" loading={isPending(() => page())} onClick={props.onLoadMore}>
              Load more
            </Button>
          </div>
        </Show>
      </Show>
      {/* Says what a filter or search found, without moving focus. */}
      <p role="status" class="sr-only">
        {page().total === 1 ? "1 seed" : `${formatCount(page().total)} seeds`}
      </p>
    </Loading>
  );
}

function NoMatches(props: { onClear: () => void }) {
  return (
    <EmptyState
      icon={<SearchX />}
      title="No seeds match"
      description="Try another status or search, or clear the filters to see every presale."
    >
      <Button variant="outline" onClick={props.onClear}>
        Clear filters
      </Button>
    </EmptyState>
  );
}

export function SeedGridSkeleton() {
  return (
    <div aria-busy="true" class={grid}>
      <For each={Array.from({ length: SKELETONS })}>{() => <SeedCardSkeleton />}</For>
    </div>
  );
}
