// The seam between Discover and its data: the filter it keeps in the URL and
// the queries it reads. Today they answer from mock data
// (src/server/tokens-mock.ts), later from the indexer. When it lands, only
// the query bodies change: the types in ./token.ts are the contract.

import { query } from "@solidjs/router";

import {
  type CountdownToken,
  STRONG_SCORE,
  type Token,
  type TokenChip,
  type TokenFilter,
  type TokenPage,
  type TokenView,
} from "~/lib/token";
import { launchingSoon, listTokens, topTokens } from "~/server/tokens-mock";

// ---------------------------------------------------------------------------
// Discover's filter, kept in the URL so a link or Back restores the list.

/** Four rows of three; the list then ends in a link to every token. */
const PAGE_SIZE = 12;

export const defaultFilter = {
  chip: "trending",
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
  { value: "locked", label: "Founders locked", tip: "Every founder's share is locked." },
];

// The URL keys, and the value each takes. A default leaves its key out.
const keys = {
  chip: "show",
  q: "q",
} as const satisfies Record<keyof TokenFilter, string>;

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

// The view isn't part of the filter: switching it keeps the list as it is.
const VIEW_KEY = "view";

/** Cards unless the URL asks for the table. */
export function viewFromQuery(query: Query): TokenView {
  return first(query[VIEW_KEY]) === "table" ? "table" : "cards";
}

/** The query change for a view, for `setSearchParams`: cards, the default, drops the key. */
export function queryForView(view: TokenView): Record<string, string | undefined> {
  return { [VIEW_KEY]: view === "table" ? "table" : undefined };
}

function pick<T extends string>(value: string, options: Option<T>[], fallback: T): T {
  return options.find((option) => option.value === value)?.value ?? fallback;
}

/** The filter in a URL's query. Unknown values fall back to the default. */
export function filterFromQuery(query: Query): TokenFilter {
  return {
    chip: pick(first(query[keys.chip]), chips, defaultFilter.chip),
    q: first(query[keys.q]).trim().slice(0, 64),
  };
}

/** The query change for one filter key, for `setSearchParams`: a default drops its key. */
export function queryFor<K extends keyof TokenFilter>(
  key: K,
  value: TokenFilter[K],
): Record<string, string | undefined> {
  return { [keys[key]]: value === defaultFilter[key] ? undefined : String(value) };
}

// ---------------------------------------------------------------------------
// Queries

export const getTokens = query(async (filter: TokenFilter): Promise<TokenPage> => {
  "use server";
  return listTokens(filter, PAGE_SIZE);
}, "tokens");

/** Tokens in their countdown, launching soonest first. */
export const getLaunchingSoon = query(async (): Promise<CountdownToken[]> => {
  "use server";
  return launchingSoon();
}, "launching-soon");

/** The most traded tokens of the last 24 hours. */
export const getTopTokens = query(async (): Promise<Token[]> => {
  "use server";
  return topTokens();
}, "top-tokens");
