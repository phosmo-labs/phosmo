import { Title } from "@solidjs/meta";
import { type RouteDefinition, useLocation, useSearchParams } from "@solidjs/router";
import { createMemo, Loading, Show } from "solid-js";

import { DiscoverHero } from "~/components/discover/discover-hero";
import { LaneSlot } from "~/components/discover/lane-slot";
import {
  ChipCaption,
  type FilterChange,
  LaunchMenu,
  SortMenu,
  TokenFilters,
  ViewSwitch,
} from "~/components/discover/token-filters";
import { ListUrl } from "~/components/discover/token-link";
import { TokenList } from "~/components/discover/token-list";
import { Skeleton } from "~/components/ui/skeleton";
import { showsCountdowns } from "~/lib/features";
import { formatCount } from "~/lib/format";
import { sortOf, type TokenFilter, type TokenSort, type TokenView } from "~/lib/token";
import {
  defaultFilter,
  filterFromQuery,
  getLaunchingSoon,
  getTokens,
  getTopTokens,
  queryFor,
  queryForSort,
  queryForView,
  queryFromSearch,
  viewFromQuery,
} from "~/lib/tokens";
import { showsHero } from "~/lib/wallet";

// Discover, the home page: the hero for visitors without a wallet, the lane
// (tokens launching soon, or the top tokens while countdowns are off; in
// development `?lane=top` or `?lane=soon` picks one), then
// every token as cards or as a table. The filter, the view and the table's
// sort live in the URL (lib/tokens.ts), so a shared link or Back shows the
// same list.

export const route = {
  preload: ({ location }) => {
    void (showsCountdowns(location.search) ? getLaunchingSoon() : getTopTokens());
    void getTokens(filterFromSearch(location.search));
  },
} satisfies RouteDefinition;

/** The filter in the URL. Without countdowns there is one kind of launch, and no menu to pick it. */
function filterFromSearch(search: string): TokenFilter {
  const filter = filterFromQuery(queryFromSearch(search));
  return showsCountdowns(search) ? filter : { ...filter, launch: defaultFilter.launch };
}

export default function Discover() {
  const location = useLocation();
  const [, setParams] = useSearchParams();
  const filter = createMemo(() => filterFromSearch(location.search));
  const view = createMemo(() => viewFromQuery(queryFromSearch(location.search)));

  // Each change replaces the history entry and keeps the scroll: Back leaves
  // Discover instead of stepping through every chip.
  const change: FilterChange = (key, value) => {
    setParams(queryFor(key, value), { replace: true, scroll: false });
  };
  const changeView = (next: TokenView) =>
    setParams(queryForView(next), { replace: true, scroll: false });
  const changeSort = (sort: TokenSort) =>
    setParams(queryForSort(sort, filter().chip), { replace: true, scroll: false });
  const clearFilters = () =>
    setParams(
      {
        ...queryFor("chip", defaultFilter.chip),
        ...queryFor("launch", defaultFilter.launch),
        ...queryFor("q", defaultFilter.q),
      },
      { replace: true, scroll: false },
    );

  return (
    <main class="mx-auto flex w-full max-w-[83rem] flex-col px-4 pt-4 pb-16 md:px-6 md:pt-7">
      <Title>Discover - Phosmo</Title>
      <Show when={showsHero()} fallback={<h1 class="sr-only">Discover</h1>}>
        <DiscoverHero exploreHref="#tokens" class="mb-4 md:mb-7" />
      </Show>
      <ListUrl value={() => location.pathname + location.search}>
        <div class="pt-2">
          <LaneSlot countdowns={showsCountdowns(location.search)} />
        </div>
        <section
          id="tokens"
          class="mt-10 flex scroll-mt-18 flex-col gap-4 md:mt-14 md:scroll-mt-20 md:gap-5"
        >
          {/* One row on a wide screen: heading, chips, launch type, view. On a
            phone the heading shares a row with the launch type and the view
            (and the table's sort menu), and the chips go below. On touch,
            which can't hover for the chips' tips, a line under it all says
            what the pressed chip lists. */}
          <div class="flex flex-col gap-2.5">
            <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-2">
              {/* Wraps on the narrowest phones, where the table's controls need a row. */}
              <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 lg:contents">
                <TokensHeading filter={filter()} />
                <div class="flex shrink-0 items-center gap-2 lg:order-3">
                  <Show when={view() === "table"}>
                    <SortMenu sort={sortOf(filter())} onChange={changeSort} class="lg:hidden" />
                  </Show>
                  <Show when={showsCountdowns(location.search)}>
                    <LaunchMenu
                      launch={filter().launch}
                      onChange={(launch) => change("launch", launch)}
                      compact={view() === "table"}
                    />
                  </Show>
                  <ViewSwitch view={view()} onChange={changeView} />
                </div>
              </div>
              <TokenFilters filter={filter()} onChange={change} class="lg:order-2 lg:ml-auto" />
            </div>
            <ChipCaption filter={filter()} class="pointer-fine:hidden" />
          </div>
          <TokenList
            filter={filter()}
            view={view()}
            onChip={(chip) => change("chip", chip)}
            onAllLaunches={() => change("launch", defaultFilter.launch)}
            onClear={clearFilters}
            onSort={changeSort}
          />
        </section>
      </ListUrl>
    </main>
  );
}

/** "Tokens" and how many match the filter. */
function TokensHeading(props: { filter: TokenFilter }) {
  const page = createMemo(() => getTokens(props.filter));
  return (
    <h2 class="flex items-baseline gap-2">
      <span class="text-lg font-semibold md:text-xl">Tokens</span>
      <Loading fallback={<Skeleton class="h-3 w-6 rounded-full" />}>
        <span class="text-[0.875rem] text-text-muted tabular-nums md:text-base">
          {formatCount(page().total)}
          <span class="sr-only"> {page().total === 1 ? "token" : "tokens"}</span>
        </span>
      </Loading>
    </h2>
  );
}
