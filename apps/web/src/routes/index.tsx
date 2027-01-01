import { type RouteDefinition, useLocation } from "@solidjs/router";
import { createMemo, Loading } from "solid-js";

import { PageMeta } from "~/components/app/page-meta";
import { DiscoverHero } from "~/components/discover/discover-hero";
import { LaneSlot } from "~/components/discover/lane-slot";
import { createListParams, discoverFilter } from "~/components/discover/list-params";
import { TokenList } from "~/components/discover/token-list";
import { TokenToolbar } from "~/components/discover/token-toolbar";
import { Skeleton } from "~/components/ui/skeleton";
import { showsAuctions } from "~/lib/features";
import { formatCount } from "~/lib/format";
import { allTokensHref, type DiscoverFilter } from "~/lib/token";
import {
  allOfListUrl,
  defaultFilter,
  discoverUrl,
  discoverView,
  getOpenAuctions,
  getTokens,
  getTopTokens,
  queryForMore,
} from "~/lib/tokens";

// Discover, the home page: the hero, the lane (open auctions, or the
// top tokens while auctions are off; in development `?lane=top` or
// `?lane=auctions` picks one), then the first tokens of a list, as cards or as
// a table. "Show more" adds as many again, once; then a link leads to all of
// them (./tokens.tsx). The filter, the view, the table's sort and "Show more"
// live in the URL (lib/tokens.ts), so a shared link or Back
// shows the same list. A search opens on the page of every token.

export const route = {
  preload: ({ location }) => {
    void (showsAuctions(location.search) ? getOpenAuctions() : getTopTokens());
    void getTokens(discoverFilter(location.search));
  },
} satisfies RouteDefinition;

export default function Discover() {
  const location = useLocation();
  const list = createListParams(discoverFilter, discoverView);
  return (
    <main class="mx-auto flex w-full max-w-[83rem] flex-col px-4 pt-4 pb-16 md:px-6 md:pt-7">
      <PageMeta title="Discover" />
      <DiscoverHero class="mb-4 md:mb-7" />
      <div class="pt-2">
        <LaneSlot auctions={list.auctions()} />
      </div>
      <section class="mt-10 flex flex-col gap-4 md:mt-14 md:gap-5">
        <TokenToolbar heading={<TokensHeading filter={list.filter()} />} list={list} />
        <TokenList
          filter={list.filter()}
          view={list.view()}
          onChip={(chip) => list.change("chip", chip)}
          onAllLaunches={() => list.change("launch", defaultFilter.launch)}
          onClear={list.clear}
          onSort={list.changeSort}
          moreHref={discoverUrl(location.search, queryForMore(true))}
          allHref={(goesOn) => (goesOn ? allOfListUrl(location.search) : allTokensHref)}
        />
      </section>
    </main>
  );
}

/** "Tokens" and how many match the filter. */
function TokensHeading(props: { filter: DiscoverFilter }) {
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
