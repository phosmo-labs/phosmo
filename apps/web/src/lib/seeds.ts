// The seam between Discover and its data: the filter it keeps in the URL and
// the queries it reads. Today they answer from mock data
// (src/server/seeds-mock.ts), later from the indexer. When it lands, only the
// query bodies change: the types in ./seed.ts are the contract.

import { query } from "@solidjs/router";

import type {
  ChainFilter,
  PlatformStats,
  SeedFilter,
  SeedKind,
  SeedPage,
  SeedSort,
  SeedView,
  StatusFilter,
} from "~/lib/seed";
import { listSeeds, platformStats } from "~/server/seeds-mock";

// ---------------------------------------------------------------------------
// Discover's filter, kept in the URL so a link or Back restores the list.

export const PAGE_SIZE = 12;
/** Load more stops adding pages here; past it, search or a filter narrows the list. */
const MAX_LIMIT = 240;

export const defaultFilter = {
  kind: "presale",
  status: "all",
  chain: "all",
  sort: "backers24h",
  q: "",
  limit: PAGE_SIZE,
} satisfies SeedFilter;

// Mutable arrays: Select takes them as its `items`.
type Option<T extends string> = { value: T; label: string };

export const kinds: Option<SeedKind>[] = [
  { value: "presale", label: "Presale" },
  { value: "quick", label: "Quick launch" },
];

export const statuses: Option<StatusFilter>[] = [
  { value: "all", label: "All" },
  { value: "live", label: "Live" },
  { value: "past-minimum", label: "Past minimum" },
  { value: "upcoming", label: "Upcoming" },
  { value: "launched", label: "Launched" },
  { value: "failed", label: "Failed" },
];

/** `short` is the trigger's label on a phone, where the row is narrow. */
export const sorts: (Option<SeedSort> & { short: string })[] = [
  { value: "backers24h", label: "New backers (24h)", short: "New backers" },
  { value: "newest", label: "Newest", short: "Newest" },
];

export const networks: Option<ChainFilter>[] = [
  { value: "all", label: "All networks" },
  { value: "monad", label: "Monad" },
];

// The URL keys, and the value each takes. A default leaves its key out.
const keys = {
  kind: "type",
  status: "status",
  chain: "network",
  sort: "sort",
  q: "q",
  limit: "show",
} as const satisfies Record<keyof SeedFilter, string>;

type Query = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value) ?? "";

// The view isn't part of the filter: switching it keeps the list as it is.
const VIEW_KEY = "view";

/** Cards unless the URL asks for the table. */
export function viewFromQuery(query: Query): SeedView {
  return first(query[VIEW_KEY]) === "table" ? "table" : "cards";
}

/** The query change for a view, for `setSearchParams`: cards, the default, drops the key. */
export function queryForView(view: SeedView): Record<string, string | undefined> {
  return { [VIEW_KEY]: view === "table" ? "table" : undefined };
}

function pick<T extends string>(value: string, options: Option<T>[], fallback: T): T {
  return options.find((option) => option.value === value)?.value ?? fallback;
}

/**
 * The filter in a URL's query. Unknown values fall back to the default, and
 * the network is "all" while only one network is live.
 */
export function filterFromQuery(query: Query, multiNetwork: boolean): SeedFilter {
  const limit = Number.parseInt(first(query[keys.limit]), 10);
  return {
    kind: pick(first(query[keys.kind]), kinds, defaultFilter.kind),
    status: pick(first(query[keys.status]), statuses, defaultFilter.status),
    chain: multiNetwork
      ? pick(first(query[keys.chain]), networks, defaultFilter.chain)
      : defaultFilter.chain,
    sort: pick(first(query[keys.sort]), sorts, defaultFilter.sort),
    q: first(query[keys.q]).trim().slice(0, 64),
    limit:
      Number.isFinite(limit) && limit > PAGE_SIZE
        ? Math.min(MAX_LIMIT, Math.ceil(limit / PAGE_SIZE) * PAGE_SIZE)
        : PAGE_SIZE,
  };
}

/**
 * The query change for one filter key, for `setSearchParams`: a default
 * drops its key, and any change but the page size starts again at one page.
 */
export function queryFor<K extends keyof SeedFilter>(
  key: K,
  value: SeedFilter[K],
): Record<string, string | undefined> {
  const change: Record<string, string | undefined> = {
    [keys[key]]: value === defaultFilter[key] ? undefined : String(value),
  };
  if (key !== "limit") change[keys.limit] = undefined;
  return change;
}

// ---------------------------------------------------------------------------
// Queries

export const getSeeds = query(async (filter: SeedFilter): Promise<SeedPage> => {
  "use server";
  return listSeeds(filter);
}, "seeds");

export const getPlatformStats = query(async (): Promise<PlatformStats> => {
  "use server";
  return platformStats();
}, "platform-stats");
