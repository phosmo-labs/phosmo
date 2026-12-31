// The seam between Discover, the token page and their data: the filter Discover
// keeps in the URL and the queries both read. Today they answer from mock data
// (src/server/tokens-mock.ts), later from the indexer. When it lands, only
// the query bodies change: the types in ./token.ts are the contract.

import { query } from "@solidjs/router";

import type { Portfolio } from "~/lib/portfolio";
import {
  LOCKED_FROM,
  type AuctionToken,
  type ChartRange,
  chipSort,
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
// Discover's filter, kept in the URL so a link or Back restores the list.

/** Four rows of three; the list then ends in a link to every token. */
const PAGE_SIZE = 12;

export const defaultFilter = {
  chip: "trending",
  launch: "all",
  q: "",
} satisfies TokenFilter;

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

// The view isn't part of the filter: switching it keeps the chip and the
// search. The sort belongs to the table, so the cards drop it.
const VIEW_KEY = "view";
const SORT_KEY = "sort";
const DIR_KEY = "dir";
const noSort = { [SORT_KEY]: undefined, [DIR_KEY]: undefined };

/** Cards unless the URL asks for the table. */
export function viewFromQuery(query: Query): TokenView {
  return first(query[VIEW_KEY]) === "table" ? "table" : "cards";
}

/**
 * The query change for a view, for `setSearchParams`: cards, the default,
 * drops the key, and the table's sort with it.
 */
export function queryForView(view: TokenView): Record<string, string | undefined> {
  return view === "table" ? { [VIEW_KEY]: "table" } : { [VIEW_KEY]: undefined, ...noSort };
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
export function filterFromQuery(query: Query): TokenFilter {
  const chip = pick(first(query[keys.chip]), chips, defaultFilter.chip);
  const filter: TokenFilter = {
    chip,
    launch: pick(first(query[keys.launch]), launches, defaultFilter.launch),
    q: first(query[keys.q]).trim().slice(0, 64),
  };
  const sort = viewFromQuery(query) === "table" ? sortFromQuery(query, chip) : undefined;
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
// Queries

export const getTokens = query(async (filter: TokenFilter): Promise<TokenPage> => {
  "use server";
  return listTokens(filter, PAGE_SIZE);
}, "tokens");

/** Tokens in their auction, launching soonest first. */
export const getOpenAuctions = query(async (): Promise<AuctionToken[]> => {
  "use server";
  return listedAuctions();
}, "open-auctions");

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
