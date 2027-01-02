import { useLocation, useSearchParams } from "@solidjs/router";
import { createMemo } from "solid-js";

import {
  type AuctionList,
  auctionListFromSearch,
  auctionsView,
  queryForAuctionList,
} from "~/lib/auctions";
import { showsAuctions } from "~/lib/features";
import type {
  AllTokensFilter,
  DiscoverFilter,
  TokenFilter,
  TokenSort,
  TokenView,
} from "~/lib/token";
import {
  allTokensFilterFromQuery,
  defaultFilter,
  discoverFilterFromQuery,
  firstPage,
  queryFor,
  queryForMore,
  queryForSort,
  queryForView,
  queryFromSearch,
  viewFromQuery,
} from "~/lib/tokens";

import type { FilterChange } from "./token-filters";

// A list's filter, view and sort, read from the URL and written back to it: the
// same on Discover and on the page of every token, and the view and the list of
// the auctions page. Each change replaces the history entry and keeps the
// scroll, so Back leaves the page instead of stepping through every chip. It
// also starts a list with pages at its first one.

/** Without auctions there is one kind of launch, and no menu to pick it. */
const launchIn = (search: string, filter: TokenFilter) =>
  showsAuctions(search) ? filter.launch : defaultFilter.launch;

export function discoverFilter(search: string): DiscoverFilter {
  const filter = discoverFilterFromQuery(queryFromSearch(search));
  return { ...filter, launch: launchIn(search, filter) };
}

/** The filter and the page of the list of every token. */
export function allTokensFilter(search: string): AllTokensFilter {
  const filter = allTokensFilterFromQuery(queryFromSearch(search));
  return { ...filter, launch: launchIn(search, filter) };
}

/** The view in the URL, and how a list writes to it. `ownView` is how the page opens, which its URL leaves out. */
function createUrlView(ownView: TokenView) {
  const location = useLocation();
  const [, setParams] = useSearchParams();
  const view = createMemo(() => viewFromQuery(queryFromSearch(location.search), ownView));
  const write = (change: Record<string, string | undefined>) =>
    setParams(change, { replace: true, scroll: false });
  return { location, view, write };
}

/** The auctions page: cards or the table, of the open ones in an order or those that just ended. */
export function createAuctionParams() {
  const { location, view, write } = createUrlView(auctionsView);
  const list = createMemo(() => auctionListFromSearch(location.search));
  return {
    view,
    list,
    changeView: (next: TokenView) => write(queryForView(next, auctionsView)),
    changeList: (next: AuctionList) => write(queryForAuctionList(next)),
  };
}

export function createListParams<T extends TokenFilter>(
  read: (search: string) => T,
  ownView: TokenView,
) {
  const { location, view, write } = createUrlView(ownView);
  const filter = createMemo(() => read(location.search));

  // Another list starts short again on Discover; another order or view of the same one doesn't.
  const change: FilterChange = (key, value) =>
    write({ ...queryFor(key, value), ...firstPage, ...queryForMore(false) });
  return {
    filter,
    view,
    /** The launch menu shows, and a search looks through the open auctions. */
    auctions: () => showsAuctions(location.search),
    change,
    // The cards drop the table's sort, which puts other tokens on each page.
    changeView: (next: TokenView) =>
      write({ ...queryForView(next, ownView), ...(filter().sort ? firstPage : {}) }),
    changeSort: (sort: TokenSort) => write({ ...queryForSort(sort, filter().chip), ...firstPage }),
    clear: () =>
      write({
        ...queryFor("chip", defaultFilter.chip),
        ...queryFor("launch", defaultFilter.launch),
        ...queryFor("q", defaultFilter.q),
        ...firstPage,
        ...queryForMore(false),
      }),
  };
}

export type ListParams<T extends TokenFilter = TokenFilter> = ReturnType<
  typeof createListParams<T>
>;
