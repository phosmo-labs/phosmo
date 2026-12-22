// A token as the app sees it: the contract between pages and the data source.
// Today src/server/tokens-mock.ts fills it, later the indexer. Discover's
// filter and queries live in ./tokens.ts.

import type { Chain } from "~/components/ui/chain-badge";

/** The token a pool pairs with: prices, commits and the score's amounts show in its unit. */
export type Pair = "MON" | "USDC";

/** Base-unit decimals of each pair token. */
export const pairDecimals = { MON: 18, USDC: 6 } satisfies Record<Pair, number>;

export type Founder = {
  /** The wallet that signed the launch. */
  address: string;
  /** A name or handle (ENS, X), like "mossy.eth"; none shows the short address. */
  name?: string;
  /** An uploaded picture; none shows the address's avatar squares. */
  picture?: string;
  /** Days the founder's share stays locked after launch; 0 is no lock. */
  lockDays: number;
};

/** A launched token: it trades in its locked pool. */
export type Token = {
  /** Stable and chain-scoped; the token page's URL segment. */
  id: string;
  chain: Chain;
  /** The token contract. */
  address: string;
  name: string;
  ticker: string;
  /** The token's picture, square; none draws its first letter on brushed metal. */
  picture?: string;
  /**
   * The picture's colour as #rrggbb, taken once at upload: it tints the
   * founders band and a faint glow on cards. Without a picture, the card
   * takes a colour from the address.
   */
  color?: string;
  pair: Pair;
  /** In the pair token's base units. Stays bigint until shown. */
  marketCap: bigint;
  /**
   * Price change over the last hour, as a fraction: 0.024 is +2.4%. A token
   * younger than the window changes from its launch price, here and in 24h.
   */
  change1h: number;
  /** Price change over 24 hours, as a fraction: 0.217 is +21.7%. */
  change24h: number;
  /** Traded in the last 24 hours, in the pair token's base units. */
  volume24h: bigint;
  holders: number;
  /** New holders in the last 24 hours: Discover's default sort. */
  holders24h: number;
  /** 0 to 100. */
  score: number;
  /** ISO time of launch. */
  launchedAt: string;
  /** It ran a countdown before launch: an auction that set its launch price. */
  countdown: boolean;
  /** Part of the trading fee goes back into the pool. */
  lpSupport: boolean;
  /** The founders as declared at launch, the issuer first. */
  founders: Founder[];
};

/** A token in its countdown: an auction, whose bids wait in a contract until launch. */
export type CountdownToken = {
  id: string;
  chain: Chain;
  /** The escrow contract; the token's own address exists only after launch. */
  address: string;
  name: string;
  ticker: string;
  picture?: string;
  color?: string;
  pair: Pair;
  /** Committed so far, in the pair token's base units. */
  committed: bigint;
  committers: number;
  /** The score so far: it can change until launch. */
  score: number;
  /** ISO times: when the countdown began, and when it launches. */
  startsAt: string;
  launchesAt: string;
};

/** Every founder's share is locked for some time after launch. */
export function foundersLocked(token: Pick<Token, "founders">): boolean {
  return token.founders.length > 0 && token.founders.every((founder) => founder.lockDays > 0);
}

/** The shortest lock among the founders, in days: what the lock signal's tip names. */
export function shortestLock(token: Pick<Token, "founders">): number {
  return Math.min(...token.founders.map((founder) => founder.lockDays));
}

/**
 * The founders in the order a card shows them: named ones first (the issuer
 * among them first), then the rest, each group in declared order.
 */
export function foundersForCard(founders: Founder[]): Founder[] {
  return [...founders.filter((f) => f.name), ...founders.filter((f) => !f.name)];
}

/** Where a token's page lives. The token page isn't built yet, so this lands on the 404 page. */
export function tokenHref(token: Pick<Token, "id">): string {
  return `/token/${encodeURIComponent(token.id)}`;
}

/**
 * Every token, a browse page that Discover's list ends in. Not built yet (the
 * header search will lead there too), so this lands on the 404 page.
 */
export const allTokensHref = "/tokens";

/** Where launching a token starts. Not built yet, so this lands on the 404 page. */
export const launchHref = "/create";

/** The page that explains the score, which a card's score links to. */
export const scoreHref = "/score";

// ---------------------------------------------------------------------------
// Lists

/** The "Strong score" chip's floor: the formula's strong band (`STRONG_MIN` in packages/score). */
export const STRONG_SCORE = 75;

/**
 * Discover's chips, one at a time. Each is a list of its own, with its own
 * order: Trending (most new holders in 24h), New, Top (market cap), Strong
 * score (highest first) and Founders locked (as Trending). The table can
 * sort a chip's list by another column.
 */
export type TokenChip = "trending" | "new" | "top" | "strong" | "locked";

/** The columns the table sorts by: Score, Market cap, 1h, 24h, Volume (24h), Holders, New (24h), Age. */
export type TokenSortKey =
  | "score"
  | "mcap"
  | "change1h"
  | "change24h"
  | "volume"
  | "holders"
  | "new"
  | "age";

/** The column's own direction: "asc" for Age is the youngest first. */
export type SortDirection = "asc" | "desc";

export type TokenSort = { key: TokenSortKey; dir: SortDirection };

/** A column's first click: the most first, and for Age the youngest. */
export const firstDirection = {
  score: "desc",
  mcap: "desc",
  change1h: "desc",
  change24h: "desc",
  volume: "desc",
  holders: "desc",
  new: "desc",
  age: "asc",
} satisfies Record<TokenSortKey, SortDirection>;

/** Each chip's own order, as the column the table lights for it. */
export const chipSort = {
  trending: { key: "new", dir: "desc" },
  new: { key: "age", dir: "asc" },
  top: { key: "mcap", dir: "desc" },
  strong: { key: "score", dir: "desc" },
  locked: { key: "new", dir: "desc" },
} satisfies Record<TokenChip, TokenSort>;

export type TokenFilter = {
  chip: TokenChip;
  /** Name, ticker or founder name; "" for none. */
  q: string;
  /** A column the table sorts by instead of the chip's own order. */
  sort?: TokenSort;
};

/** The order a filter lists in: its column sort, or its chip's. */
export function sortOf(filter: TokenFilter): TokenSort {
  return filter.sort ?? chipSort[filter.chip];
}

/** Discover shows tokens as cards or as a table (a list on a phone). */
export type TokenView = "cards" | "table";

export type TokenPage = {
  tokens: Token[];
  /** Tokens that match the filter, shown or not. */
  total: number;
};
