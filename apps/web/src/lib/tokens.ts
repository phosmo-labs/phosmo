// The seam between the pages and their data: the filter that Discover and the
// page of every token keep in the URL, and the queries the pages read. Today
// they answer from mock data (src/server/tokens-mock.ts), later from the
// indexer. When it lands, only the query bodies change: the types in
// ./token.ts are the contract.

import { query } from "@solidjs/router";

import type { Portfolio } from "~/lib/portfolio";
import {
  allTokensHref,
  type AllTokensFilter,
  type AllTokensPage,
  LOCKED_FROM,
  type AuctionToken,
  type EndedAuction,
  type ChartRange,
  chipSort,
  type DiscoverFilter,
  firstDirection,
  type LaunchFilter,
  type PageToken,
  type SortDirection,
  STRONG_SCORE,
  type Token,
  type TokenChart,
  type TokenChip,
  type TokenFilter,
  type TokenPage,
  type TokenSort,
  type TokenSortKey,
  type TokenView,
  type WalletBalances,
  type WalletBid,
} from "~/lib/token";
import { walletPortfolio } from "~/server/portfolio-mock";
import {
  auctionDetails,
  listAllTokens,
  endedAuctions,
  listedAuctions,
  listTokens,
  missedDetails,
  tokenChart,
  tokenDetails,
  topTokens,
  walletBalances,
  walletBid,
} from "~/server/tokens-mock";

// ---------------------------------------------------------------------------
// The filter, kept in the URL so a link or Back restores the list. Discover
// and the page of every token share its keys, so a list keeps its filter from
// one to the other.

/** Discover: four rows of three. */
const PAGE_SIZE = 12;

/** A page of every token, eight rows of three, and Discover after "Show more". */
const ALL_PAGE_SIZE = 24;

export const defaultFilter = {
  chip: "trending",
  launch: "all",
  q: "",
} satisfies TokenFilter;

/** The longest search. Each token is compared with it, so a long one would keep the server busy. */
const SEARCH_LENGTH = 64;

type Option<T extends string> = { value: T; label: string };

/** The chips in order, each with its tip: what it lists, and in what order. */
export const chips: (Option<TokenChip> & { tip: string })[] = [
  { value: "trending", label: "Trending", tip: "Gaining the most holders in the last 24 hours." },
  { value: "new", label: "New", tip: "The latest launches first." },
  { value: "top", label: "Top", tip: "The largest by market cap." },
  {
    value: "strong",
    label: "Strong score",
    tip: `A score of ${STRONG_SCORE} or more, highest first.`,
  },
  {
    value: "locked",
    label: "Founders locked",
    tip: `Every founder's share is locked for ${LOCKED_FROM} days or more.`,
  },
];

/** How a token launched, for the menu beside the view switch. */
export const launches: Option<LaunchFilter>[] = [
  { value: "all", label: "All launches" },
  { value: "instant", label: "Instant" },
  { value: "auction", label: "Auction" },
];

/** The filter keys a control sets on its own; the table's sort has its own helpers. */
export type FilterKey = Exclude<keyof TokenFilter, "sort">;

// The URL keys, and the value each takes. A default leaves its key out.
const keys = {
  chip: "show",
  launch: "launch",
  q: "q",
} as const satisfies Record<FilterKey, string>;

type Query = Record<string, string | string[] | undefined>;
type QueryChange = Record<string, string | undefined>;

const first = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value) ?? "";

/**
 * A URL's search string ("?show=new") as a query record. Pages read the
 * filter from `location.search` rather than `location.query` or
 * `useSearchParams()`: those make a memo on the router's owner the first
 * time each key is read, which Solid flags (RUN_WITH_ANCESTOR_OWNER) as it
 * shifts hydration ids.
 */
export function queryFromSearch(search: string): Query {
  return Object.fromEntries(new URLSearchParams(search));
}

/** The search in a URL's search string, as typed; "" for none. */
export function searchText(search: string): string {
  return new URLSearchParams(search).get(keys.q) ?? "";
}

function withQuery(path: string, search: string, change: QueryChange): string {
  const query = new URLSearchParams(search);
  for (const [key, value] of Object.entries(change)) {
    if (value === undefined) query.delete(key);
    else query.set(key, value);
  }
  return query.size > 0 ? `${path}?${query}` : path;
}

// The view isn't part of the filter: switching it keeps the chip and the
// search. The sort belongs to the table, so the cards drop it.
const VIEW_KEY = "view";
const SORT_KEY = "sort";
const DIR_KEY = "dir";
const noSort = { [SORT_KEY]: undefined, [DIR_KEY]: undefined };

/**
 * How each page opens; the switch offers both on either. Discover shows a few
 * tokens to look at, the page of every token many to compare.
 */
export const discoverView: TokenView = "cards";
export const allTokensView: TokenView = "table";

/** The view the URL asks for, or the page's own. */
export function viewFromQuery(query: Query, own: TokenView = discoverView): TokenView {
  const view = first(query[VIEW_KEY]);
  return view === "cards" || view === "table" ? view : own;
}

/**
 * The query change for a view, for `setSearchParams`: the page's own drops
 * the key, and the cards drop the table's sort.
 */
export function queryForView(view: TokenView, own: TokenView = discoverView): QueryChange {
  const change = { [VIEW_KEY]: view === own ? undefined : view };
  return view === "table" ? change : { ...change, ...noSort };
}

// ---------------------------------------------------------------------------
// The table's sort: a column other than the chip's own, or the chip's column
// the other way round. `sort` is left out for the chip's column and `dir` for
// a column's first direction, so `?view=table&sort=mcap` is Trending by
// market cap, largest first.

type SortOption = Option<TokenSortKey> & {
  /** The sort menu's name, where the column's header is too short to say it. */
  menu?: string;
  /** The phone's sort button, which has no column above it: clearer than the header, shorter than the menu. */
  short?: string;
  /** What a terse header means: the browser's title on hover. */
  tip?: string;
  /** How each direction reads, for the menu and for screen readers. */
  order: Record<SortDirection, string>;
};

/** The sortable columns in table order, with what each direction means. */
export const sorts: SortOption[] = [
  { value: "score", label: "Score", order: { desc: "Highest first", asc: "Lowest first" } },
  {
    value: "mcap",
    label: "Market cap",
    order: { desc: "Largest first", asc: "Smallest first" },
  },
  {
    value: "change1h",
    label: "1h",
    menu: "1h change",
    short: "1h change",
    order: { desc: "Highest first", asc: "Lowest first" },
  },
  {
    value: "change24h",
    label: "24h",
    menu: "24h change",
    short: "24h change",
    order: { desc: "Highest first", asc: "Lowest first" },
  },
  {
    value: "volume",
    label: "Volume (24h)",
    order: { desc: "Highest first", asc: "Lowest first" },
  },
  { value: "holders", label: "Holders", order: { desc: "Most first", asc: "Fewest first" } },
  {
    value: "new",
    label: "New (24h)",
    menu: "New holders (24h)",
    short: "New holders",
    tip: "New holders in the last 24 hours",
    order: { desc: "Most first", asc: "Fewest first" },
  },
  { value: "age", label: "Age", order: { asc: "Newest first", desc: "Oldest first" } },
];

/** A sort's column and direction in words: "Market cap, largest first". */
export function sortLabel(sort: TokenSort): string {
  const option = sorts.find((s) => s.value === sort.key) ?? sorts[0];
  return `${option.menu ?? option.label}, ${option.order[sort.dir].toLowerCase()}`;
}

const sameSort = (a: TokenSort, b: TokenSort) => a.key === b.key && a.dir === b.dir;

/** The sort a header click asks for: its column's first direction, or the other way round. */
export function nextSort(current: TokenSort, key: TokenSortKey): TokenSort {
  if (current.key !== key) return { key, dir: firstDirection[key] };
  return { key, dir: current.dir === "asc" ? "desc" : "asc" };
}

function sortFromQuery(query: Query, chip: TokenChip): TokenSort | undefined {
  const own = chipSort[chip];
  const key = pick(first(query[SORT_KEY]), sorts, own.key);
  const dir = first(query[DIR_KEY]);
  const sort = { key, dir: dir === "asc" || dir === "desc" ? dir : firstDirection[key] };
  return sameSort(sort, own) ? undefined : sort;
}

/** The query change for a table sort, for `setSearchParams`: the chip's own drops both keys. */
export function queryForSort(sort: TokenSort, chip: TokenChip): Record<string, string | undefined> {
  return {
    [SORT_KEY]: sort.key === chipSort[chip].key ? undefined : sort.key,
    [DIR_KEY]: sort.dir === firstDirection[sort.key] ? undefined : sort.dir,
  };
}

function pick<T extends string>(value: string, options: Option<T>[], fallback: T): T {
  return options.find((option) => option.value === value)?.value ?? fallback;
}

/**
 * The filter in a URL's query. Unknown values fall back to the default, and
 * the sort counts only in the table: the cards keep the chip's order.
 */
export function filterFromQuery(query: Query, own: TokenView = discoverView): TokenFilter {
  const chip = pick(first(query[keys.chip]), chips, defaultFilter.chip);
  const filter: TokenFilter = {
    chip,
    launch: pick(first(query[keys.launch]), launches, defaultFilter.launch),
    q: first(query[keys.q]).trim().slice(0, SEARCH_LENGTH),
  };
  const sort = viewFromQuery(query, own) === "table" ? sortFromQuery(query, chip) : undefined;
  return sort ? { ...filter, sort } : filter;
}

/**
 * The query change for one filter key, for `setSearchParams`: a default
 * drops its key. A chip is a list of its own, so picking one drops the sort.
 */
export function queryFor<K extends FilterKey>(
  key: K,
  value: TokenFilter[K],
): Record<string, string | undefined> {
  const change = { [keys[key]]: value === defaultFilter[key] ? undefined : String(value) };
  return key === "chip" ? { ...change, ...noSort } : change;
}

// ---------------------------------------------------------------------------
// Discover: the filter, without a search, and whether "Show more" was pressed.

const MORE_KEY = "more";

/** The query change that shows more of Discover's list, or its first tokens again. */
export function queryForMore(more: boolean): QueryChange {
  return { [MORE_KEY]: more ? "1" : undefined };
}

/** A link to Discover that keeps its query, with a change to it. */
export function discoverUrl(search: string, change: QueryChange): string {
  return withQuery("/", search, change);
}

/** Discover's filter in a URL's query. A search opens the page of every token instead. */
export function discoverFilterFromQuery(query: Query): DiscoverFilter {
  return {
    ...filterFromQuery(query),
    q: defaultFilter.q,
    more: first(query[MORE_KEY]) === "1",
  };
}

// ---------------------------------------------------------------------------
// The page of every token: the filter and two keys more.

const PAGE_KEY = "page";
const KNOWN_KEY = "known";

/** Back to the first page: goes with a change to the filter or the order. */
export const firstPage = { [PAGE_KEY]: undefined };

/**
 * The query change that lists tokens with a well-known name too, or hides them
 * again. The page stays: they are few, so it holds nearly the same tokens.
 */
export function queryForKnown(shown: boolean): QueryChange {
  return { [KNOWN_KEY]: shown ? "show" : undefined };
}

export function queryForPage(page: number): QueryChange {
  return { [PAGE_KEY]: page > 1 ? String(page) : undefined };
}

/** The filter and the page in a URL's query; anything but a whole number is the first page. */
export function allTokensFilterFromQuery(query: Query): AllTokensFilter {
  const page = first(query[PAGE_KEY]);
  return {
    ...filterFromQuery(query, allTokensView),
    page: /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1,
    showKnown: first(query[KNOWN_KEY]) === "show",
  };
}

/** A link to every token that keeps the query a page is on, with a change to it. */
export function allTokensUrl(search: string, change: QueryChange = {}): string {
  return withQuery(allTokensHref, search, change);
}

/** A link from Discover to all of the list it shows, in that page's own view. */
export function allOfListUrl(search: string): string {
  return allTokensUrl(search, { ...queryForMore(false), [VIEW_KEY]: undefined });
}

/** Where a search leads. */
export function searchHref(q: string): string {
  return allTokensUrl("", queryFor("q", q));
}

// ---------------------------------------------------------------------------
// Queries. Anyone can call one directly, past the page and its types.

/** The filter as the server takes it, with a search of any length cut to what a URL's may be. */
export function checkedFilter<T extends TokenFilter>(filter: T): T {
  const q: unknown = filter.q;
  return { ...filter, q: typeof q === "string" ? q.trim().slice(0, SEARCH_LENGTH) : "" };
}

export const getTokens = query(async (filter: DiscoverFilter): Promise<TokenPage> => {
  "use server";
  return listTokens(checkedFilter(filter), filter.more ? ALL_PAGE_SIZE : PAGE_SIZE);
}, "tokens");

/** A page of every token, or of what a search finds. */
export const getAllTokens = query(async (filter: AllTokensFilter): Promise<AllTokensPage> => {
  "use server";
  return listAllTokens(checkedFilter(filter), ALL_PAGE_SIZE);
}, "all-tokens");

/** Tokens in their auction, launching soonest first. */
export const getOpenAuctions = query(async (): Promise<AuctionToken[]> => {
  "use server";
  return listedAuctions();
}, "open-auctions");

/** The auctions of the last 24 hours that are over, latest ended first. */
export const getEndedAuctions = query(async (): Promise<EndedAuction[]> => {
  "use server";
  return endedAuctions();
}, "ended-auctions");

/** The most traded tokens of the last 24 hours. */
export const getTopTokens = query(async (): Promise<Token[]> => {
  "use server";
  return topTokens();
}, "top-tokens");

/** A token's page, launched, in its auction or after one that missed its minimum, or null when no token has this id. */
export const getToken = query(async (id: string): Promise<PageToken | null> => {
  "use server";
  return tokenDetails(id) ?? auctionDetails(id) ?? missedDetails(id) ?? null;
}, "token");

/** The token page's chart, apart from the rest: a longer read, and one per range. */
export const getTokenChart = query(
  async (id: string, range: ChartRange): Promise<TokenChart | null> => {
    "use server";
    return tokenChart(id, range) ?? null;
  },
  "token-chart",
);

/** What the connected wallet has to trade or bid with. Ask only while one is connected. */
export const getWalletBalances = query(async (id: string): Promise<WalletBalances | null> => {
  "use server";
  return walletBalances(id) ?? null;
}, "wallet-balances");

/** The connected wallet's bid in an auction, or null when it has none. Ask only while one is connected. */
export const getWalletBid = query(async (id: string): Promise<WalletBid | null> => {
  "use server";
  return walletBid(id) ?? null;
}, "wallet-bid");

/**
 * Everything the connected wallet has on Phosmo. Ask only in the browser and
 * once a wallet has connected. It takes no address on purpose: our server
 * never learns which wallet a visitor has (lib/wallet.ts), so the real one
 * asks the chain and the indexer from the browser.
 */
export const getPortfolio = query(async (): Promise<Portfolio> => {
  "use server";
  return walletPortfolio();
}, "portfolio");
