// A token as the app sees it: the contract between pages and the data source.
// Today src/server/tokens-mock.ts fills it, later the indexer. Discover's
// filter and the queries live in ./tokens.ts.

import type { Chain } from "~/components/ui/chain-badge";
import { toDecimal } from "~/lib/format";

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
  /** Stable and chain-scoped (`tokenId`): what lists key by and queries ask for. */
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
export function shortestLock(token: { founders: Pick<Founder, "lockDays">[] }): number {
  return Math.min(...token.founders.map((founder) => founder.lockDays));
}

/**
 * The founders in the order a card shows them: named ones first (the issuer
 * among them first), then the rest, each group in declared order.
 */
export function foundersForCard(founders: Founder[]): Founder[] {
  return [...founders.filter((f) => f.name), ...founders.filter((f) => !f.name)];
}

type TokenAddress = Pick<Token, "chain" | "address">;

/** A token's id: the same for an address in either case, and never shown or linked. */
export function tokenId(token: TokenAddress): string {
  return `${token.chain}-${token.address.toLowerCase()}`;
}

/**
 * Where a token's page lives (src/routes/token/[chain]/[address].tsx). It
 * holds no name or ticker: anyone can type one into a link, for another token.
 */
export function tokenHref(token: TokenAddress): string {
  return `/token/${token.chain}/${token.address}`;
}

/** The token a page's URL names, or nothing when its chain or address can't be one. */
export function tokenFromParams(params: {
  chain?: string;
  address?: string;
}): (TokenAddress & { id: string }) | undefined {
  const { address = "" } = params;
  const chain = params.chain?.toLowerCase();
  if (chain !== "monad" || !/^0x[\da-f]{40}$/i.test(address)) return undefined;
  return { id: tokenId({ chain, address }), chain, address };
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
// The token page

/** Whole tokens every launch mints, once: supply is fixed. */
export const TOTAL_SUPPLY = 1_000_000_000n;

/** Decimals of every launched token. */
export const TOKEN_DECIMALS = 18;

/** One token's price in the pair token, as an exact decimal string, from a market cap. */
export function priceFromCap(marketCap: bigint, pair: Pair): string {
  // A supply of 10^9 moves the point nine places.
  return toDecimal(marketCap, pairDecimals[pair] + String(TOTAL_SUPPLY).length - 1);
}

/** A wallet as the page names it: a name when it has one, else its address. */
export type Party = { address: string; name?: string };

/** A founder with what the token page adds: their share, their role and their record. */
export type TokenFounder = Founder & {
  role: "issuer" | "co-founder";
  /** Part of the supply, as a fraction: 0.04 is 4%. */
  share: number;
  /** Days the share unlocks over once the lock (`lockDays`, the cliff) ends; 0 is all at once. */
  releaseDays: number;
  /** Launches before this one, and how many still trade. */
  past: { launches: number; trading: number };
};

export type ScoreFactorKey = "share" | "locks" | "declared" | "countdown" | "spread" | "support";

/** What a factor adds to the score, out of what it can. */
export type ScoreFactor = { key: ScoreFactorKey; points: number; max: number };

/** Where part of the trading fee goes: back into the pool, or to a wallet. */
export type FeeShare = {
  kind: "pool" | "founder" | "team";
  /** The wallet it is paid to; the pool has none. */
  to?: Party;
  /** Part of the fee, as a fraction. */
  share: number;
  /** Paid so far, in the pair token's base units. */
  paid: bigint;
};

export type Activity = {
  id: string;
  /** ISO time. */
  at: string;
  kind: "buy" | "sell" | "claim";
  who: Party;
  /** Tokens bought or sold, in base units; a fee claim has none. */
  tokens?: bigint;
  /** Paid, received or claimed, in the pair token's base units. */
  amount: bigint;
};

export type Holder = {
  /** The locked pool, or a wallet. */
  kind: "pool" | "wallet";
  address: string;
  name?: string;
  /** Part of the supply, as a fraction. */
  share: number;
};

/** A launched token with everything its page shows but the chart (`TokenChart`). */
export type TokenDetails = Omit<Token, "founders"> & {
  founders: TokenFounder[];
  /**
   * The market cap at the launch price, where the pool opened: after a
   * countdown the auction's final price. In the pair token's base units.
   */
  launchCap: bigint;
  trades24h: number;
  /** The pair token's side of the locked pool, in base units. */
  liquidity: bigint;
  /** The countdown before launch, an auction; none when it launched at once. */
  auction?: {
    minutes: number;
    bidders: number;
    /** The largest bidder's part of all bids, as a fraction. */
    largest: number;
  };
  factors: ScoreFactor[];
  /** The pool first, then each recipient, largest first. */
  feeSplit: FeeShare[];
  /** The latest first; not all of it. */
  activity: Activity[];
  /** The pool and the largest wallets, largest first. */
  topHolders: Holder[];
  /** The founders' text, a paragraph each; none when they wrote nothing. */
  about: string[];
  /** Times the text changed since launch. */
  edits: number;
  links: { x?: string; website?: string };
  contracts: {
    pool: string;
    poolLock: string;
    /** None when no founder locked. */
    founderLocks?: string;
  };
};

/** The trading fee, as a fraction of every trade. */
export const TRADING_FEE = 0.005;

/** Blocks after launch in which buying costs a sniper fee, which falls to the trading fee. */
export const SNIPER_FEE_BLOCKS = 50;

/** How far back the chart looks. */
export type ChartRange = "1h" | "24h" | "7d" | "all";

/**
 * The chart's line. Its figures are for drawing: market caps in whole pair
 * tokens, as numbers. Amounts that must be exact stay in `TokenDetails`.
 */
export type TokenChart = {
  /** Unix ms and the market cap then, oldest first. */
  points: [at: number, marketCap: number][];
  /** The launch, when the range reaches back to it. */
  launch?: { at: number; marketCap: number };
};

/** What the connected wallet has to trade with, in base units. */
export type WalletBalances = {
  /** Of the pair token. */
  pair: bigint;
  /** Of this token. */
  token: bigint;
};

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
