// A seed as the app sees it: the contract between pages and the data source.
// Today src/server/seeds-mock.ts fills it, later the indexer. Discover's
// filter and queries live in ./seeds.ts.

import type { Chain } from "~/components/ui/chain-badge";
import type { SeedScoreSummary } from "~/lib/seed-score";

/** A presale, or a quick launch (no raise; not on Discover yet). */
export type SeedKind = "presale" | "quick";

/**
 * Where a presale stands, as its sale contract reports it (concept, "Sale
 * mechanism and lifecycle"):
 * - upcoming: before the window opens
 * - open: the commit window is open
 * - finalizing: the window closed with the minimum met; waiting for finalize
 * - launched: finalized; the pool is live and claims are open
 * - missed: the window closed below the minimum; everyone is refunded
 * - refunding: refund mode after a failed finalize (or a forced refund)
 */
export type SeedStage = "upcoming" | "open" | "finalizing" | "launched" | "missed" | "refunding";

/** Where a seed stands, in Discover's words. Live covers open and finalizing; Failed covers both refund paths. */
export type SeedStatus = "live" | "upcoming" | "launched" | "failed";

export const stageStatus = {
  upcoming: "upcoming",
  open: "live",
  finalizing: "live",
  launched: "launched",
  missed: "failed",
  refunding: "failed",
} satisfies Record<SeedStage, SeedStatus>;

export type Seed = {
  /** Stable and chain-scoped; the seed page's URL segment. */
  id: string;
  name: string;
  ticker: string;
  chain: Chain;
  kind: SeedKind;
  stage: SeedStage;
  /** The sale contract. */
  address: string;
  /** The logo colour its founders picked, as #rrggbb: a cover without an image is drawn in it. */
  color: string;
  /** The cover image, about 4:3; without one, the card draws the ticker on brushed metal. */
  cover?: string;
  /** The token icon, square; without one, the ticker's first letter on brushed metal. */
  icon?: string;
  /** The issuer plus co-founders. */
  founders: number;
  /** Founders' handles, without the @, for search. */
  founderHandles: string[];
  /** MON committed, in base units (18 decimals). Stays bigint until shown. */
  committed: bigint;
  /** The soft cap: below it at close, everyone is refunded. */
  minimum: bigint;
  /** The hard cap: what the sale keeps; commits past it come back as overflow. */
  maximum: bigint;
  backers: number;
  /** New backers in the last 24 hours: Discover's default sort. */
  backers24h: number;
  /** ISO times. */
  createdAt: string;
  opensAt: string;
  closesAt: string;
  /** When finalize ran; launched seeds only. */
  launchedAt?: string;
  score: SeedScoreSummary;
};

/** What the sale keeps: commits past the max come back as overflow. */
export function raised(seed: Pick<Seed, "committed" | "maximum">): bigint {
  return seed.committed < seed.maximum ? seed.committed : seed.maximum;
}

/** Committed as a whole percent of the minimum, cut down: 599 of 600 reads 99, never 100. */
export function percentOfMinimum(seed: Pick<Seed, "committed" | "minimum">): number {
  return seed.minimum > 0n ? Number((seed.committed * 100n) / seed.minimum) : 0;
}

/** MON in base units as a plain number, to two decimals: for a bar's proportions, never for display. */
export function monNumber(value: bigint): number {
  return Number(value / 10n ** 16n) / 100;
}

/** A live seed whose commitments reached the minimum: it launches when its window closes. */
export function pastMinimum(seed: Pick<Seed, "stage" | "committed" | "minimum">): boolean {
  return stageStatus[seed.stage] === "live" && seed.committed >= seed.minimum;
}

/** Where a seed's page lives. The seed page isn't built yet, so this lands on the 404 page. */
export function seedHref(seed: Pick<Seed, "id">): string {
  return `/seed/${encodeURIComponent(seed.id)}`;
}

/**
 * Every seed, a browse page that Discover's lists end in. Not built yet (the
 * header search will lead there too), so this lands on the 404 page.
 */
export const allSeedsHref = "/seeds";

// ---------------------------------------------------------------------------
// Lists

/** Discover's status chips: a status, or live seeds already past their minimum. */
export type StatusFilter = "all" | SeedStatus | "past-minimum";
export type SeedSort = "backers24h" | "newest";
export type ChainFilter = "all" | Chain;

export type SeedFilter = {
  kind: SeedKind;
  status: StatusFilter;
  chain: ChainFilter;
  sort: SeedSort;
  /** Name, ticker or founder handle; "" for none. */
  q: string;
  /** How many seeds to show: a page per "Load more". */
  limit: number;
};

/** Discover shows seeds as cards or as a table (a list on a phone). */
export type SeedView = "cards" | "table";

export type SeedPage = {
  seeds: Seed[];
  /** Seeds that match the filter, shown or not. */
  total: number;
};

export type PlatformStats = {
  /** MON committed across all seeds, in base units. */
  committed: bigint;
  launched: number;
  /** Seeds whose backers got all their MON back. */
  refunded: number;
  /** Distinct wallets that committed. */
  backers: number;
};
