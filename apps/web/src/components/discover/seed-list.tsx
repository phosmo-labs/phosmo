import FunnelX from "@lucide/solid/icons/funnel-x";
import SearchX from "@lucide/solid/icons/search-x";
import { createMemo, For, Loading, Match, Repeat, Show, Switch } from "solid-js";

import { SeedCard, SeedCardSkeleton } from "~/components/seed/seed-card";
import {
  SeedRows,
  SeedRowsSkeleton,
  SeedTable,
  SeedTableSkeleton,
} from "~/components/seed/seed-table";
import { Button } from "~/components/ui/button";
import { EmptyState } from "~/components/ui/empty-state";
import { formatCount } from "~/lib/format";
import { allSeedsHref, type SeedFilter, type SeedView, type StatusFilter } from "~/lib/seed";
import { getSeeds } from "~/lib/seeds";

// Discover's seeds (direction D): a page of cards, four across on a wide
// screen and one on a phone, or the same seeds as a table (a list on a
// phone). A new filter or search shows skeletons at the real sizes; the list
// ends in a link to every seed. Each status chip has its own empty state.

const grid = "grid gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3 xl:grid-cols-4";

/** Two rows of a wide screen's cards. */
const CARD_SKELETONS = 8;

export type SeedListProps = {
  filter: SeedFilter;
  view: SeedView;
  /** An empty state's way out: another status chip. */
  onStatus: (status: StatusFilter) => void;
  /** Clears status, network and search, keeping the sort. */
  onClear: () => void;
};

export function SeedList(props: SeedListProps) {
  const page = createMemo(() => getSeeds(props.filter));
  // The filter but not the view: switching views keeps the list as it is.
  const listKey = createMemo(() => JSON.stringify(props.filter));
  return (
    <Loading on={listKey()} fallback={<SeedListSkeleton view={props.view} />}>
      <Show
        when={page().total > 0}
        fallback={
          <NoSeeds filter={props.filter} onStatus={props.onStatus} onClear={props.onClear} />
        }
      >
        <Switch>
          <Match when={props.view === "cards"}>
            <ul class={grid}>
              <For each={page().seeds} keyed={(seed) => seed.id}>
                {(seed) => (
                  <li class="flex">
                    <SeedCard seed={seed()} sort={props.filter.sort} class="flex-1" />
                  </li>
                )}
              </For>
            </ul>
          </Match>
          <Match when>
            {/* The table needs a wide screen; a phone gets the short rows. */}
            <SeedTable seeds={page().seeds} sort={props.filter.sort} class="max-lg:hidden" />
            <SeedRows seeds={page().seeds} class="lg:hidden" />
          </Match>
        </Switch>
        <div class="mt-6 flex justify-center max-md:mt-4">
          <Button href={allSeedsHref} variant="outline" class="max-md:h-11 max-md:w-full">
            View all seeds
          </Button>
        </div>
      </Show>
      {/* Says what a filter or search found, without moving focus. */}
      <p role="status" class="sr-only">
        {page().total === 1 ? "1 seed" : `${formatCount(page().total)} seeds`}
      </p>
    </Loading>
  );
}

// What each status chip says when it has nothing, and where it points instead.
const empties = {
  all: {
    title: "No presales yet",
    description: "Presales show up here before their window opens.",
    action: undefined,
  },
  live: {
    title: "No presale is live right now",
    description: "Upcoming ones open soon.",
    action: { label: "Show upcoming", status: "upcoming" },
  },
  "past-minimum": {
    title: "No seed is past its minimum yet",
    description:
      "A live presale shows up here once it reaches its minimum. The ones still raising are under Live.",
    action: { label: "Show live seeds", status: "live" },
  },
  upcoming: {
    title: "Nothing is scheduled to open",
    description: "New presales show up here before their window opens.",
    action: { label: "Show live seeds", status: "live" },
  },
  launched: {
    title: "No seed has launched yet",
    description: "A presale launches its token when its window closes above the minimum.",
    action: { label: "Show live seeds", status: "live" },
  },
  failed: {
    title: "No seed has failed",
    description: "A presale that ends below its minimum refunds its backers and shows up here.",
    action: { label: "Show all seeds", status: "all" },
  },
} satisfies Record<
  StatusFilter,
  { title: string; description: string; action?: { label: string; status: StatusFilter } }
>;

function NoSeeds(props: {
  filter: SeedFilter;
  onStatus: (status: StatusFilter) => void;
  onClear: () => void;
}) {
  const empty = () => empties[props.filter.status];
  return (
    <Show
      when={!props.filter.q && props.filter.chain === "all"}
      fallback={
        <EmptyState
          icon={<SearchX />}
          title="No seeds match"
          description="Try another status or search, or clear the filters to see every presale."
        >
          <Button variant="outline" size="sm" onClick={props.onClear}>
            Clear filters
          </Button>
        </EmptyState>
      }
    >
      <EmptyState
        icon={<FunnelX />}
        title={empty().title}
        description={empty().description}
        class="min-h-58"
      >
        <Show when={empty().action}>
          {(action) => (
            <Button variant="outline" size="sm" onClick={() => props.onStatus(action().status)}>
              {action().label}
            </Button>
          )}
        </Show>
      </EmptyState>
    </Show>
  );
}

export function SeedListSkeleton(props: { view: SeedView }) {
  return (
    <Switch>
      <Match when={props.view === "cards"}>
        <div aria-busy="true" class={grid}>
          <Repeat count={CARD_SKELETONS}>
            {(index) => (
              // A phone shows two; the rest would only push the footer away.
              <SeedCardSkeleton class={index > 1 ? "max-sm:hidden" : undefined} />
            )}
          </Repeat>
        </div>
      </Match>
      <Match when>
        <SeedTableSkeleton class="max-lg:hidden" />
        <SeedRowsSkeleton class="lg:hidden" />
      </Match>
    </Switch>
  );
}
