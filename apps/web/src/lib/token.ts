// A token as the app sees it: the contract between pages and the data source.
// Today src/server/tokens-mock.ts fills it, later the indexer. Discover's
// filter and the queries live in ./tokens.ts.

import type { Chain } from "~/components/ui/chain-badge";
import { toDecimal } from "~/lib/format";
import type { KnownMatch } from "~/lib/known-tokens";
import type { SimilarToken } from "~/lib/same-name";

/** The token a pool pairs with: prices, commits and the score's amounts show in its unit. */
export type Pair = "MON" | "USDC";

/** Base-unit decimals of each pair token. */
export const pairDecimals = { MON: 18, USDC: 6 } satisfies Record<Pair, number>;

export type Founder = {
  /** The wallet that signed the launch. */
  address: string;
  /** A name or handle (ENS, X), like "mossy.eth"; none shows the short address. */
  name?: string;
  /** The picture that comes with the name (ENS, X); none shows the address's shape. */
  picture?: string;
  /** Days the founder's share stays locked after launch; 0 is no lock. */
  lockDays: number;
};

/** The two ways to launch: at once, or after an auction (docs/design/launch-rules.md). */
export type LaunchType = "instant" | "auction";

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
  /** At once, or after an auction that set its launch price. */
  launch: LaunchType;
  /** Part of the trading fee goes back into the pool. */
  lpSupport: boolean;
  /** The founders as declared at launch, the issuer first. */
  founders: Founder[];
  /** It has the name or ticker of a well-known token, which it isn't: Discover leaves it out. */
  known?: KnownMatch;
  /** A larger token had its name first: said on its page, and in a search. */
  similar?: SimilarToken;
};

/** A token in its auction, whose bids wait in a contract until launch. */
export type AuctionToken = {
  id: string;
  chain: Chain;
  /** The token contract. It exists before the auction sells it, so its page keeps one address. */
  address: string;
  name: string;
  ticker: string;
  picture?: string;
  color?: string;
  pair: Pair;
  /** Every bid added up, spent or not, in the pair token's base units. */
  bids: bigint;
  bidders: number;
  /** The score so far: it can change until launch. */
  score: number;
  /** ISO times: when the auction began, and when it launches. */
  startsAt: string;
  launchesAt: string;
  /** It has the name or ticker of a well-known token, which it isn't. */
  known?: KnownMatch;
  /** A larger token had its name first: said on its page, and in a search. */
  similar?: SimilarToken;
};

/**
 * An auction that is over, for the list of the latest: its token launched, or
 * it missed its minimum raise and every bid can be claimed back. Its amounts
 * are in the pair token's base units.
 */
export type EndedAuction = Omit<AuctionToken, "bids" | "score" | "startsAt" | "launchesAt"> & {
  /** What the bids spent on tokens. */
  raised: bigint;
  /** ISO time at which it ended. A token that launched did so then. */
  endedAt: string;
} & (
    | {
        state: "launched";
        score: number;
        marketCap: bigint;
        /** Price change since the auction's final price, as a fraction. */
        sinceLaunch: number;
      }
    | {
        state: "missed";
        /** What it had to raise. */
        minimum: bigint;
      }
  );

type Locks = {
  /** With the share where it is known: a founder without tokens has nothing to lock. */
  founders: (Pick<Founder, "lockDays"> & { share?: number })[];
};

/**
 * The days from which a lock makes a token "locked": for its sign on the cards
 * and for the score. Shorter ones are allowed and shown, but a lock that ends
 * tomorrow promises nobody much.
 */
export const LOCKED_FROM = 7;

/** Every founder who holds tokens has them locked for `LOCKED_FROM` days or more, and at least one does. */
export function foundersLocked({ founders }: Locks): boolean {
  return (
    founders.some((founder) => founder.lockDays >= LOCKED_FROM) &&
    founders.every((founder) => founder.lockDays >= LOCKED_FROM || founder.share === 0)
  );
}

/** Whether a founder has any tokens once it launched: a token can launch without giving them one. */
export const holdsTokens = (founder: { share?: number }): boolean => founder.share !== 0;

/** The shortest lock among the founders, in days: what the lock signal's tip names. */
export function shortestLock({ founders }: Locks): number {
  return Math.min(
    ...founders
      .filter((founder) => founder.lockDays > 0 || founder.share !== 0)
      .map((founder) => founder.lockDays),
  );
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

/** Every token, page by page, and what a search finds (src/routes/tokens.tsx). */
export const allTokensHref = "/tokens";

/** Where launching a token starts (src/routes/create). */
export const launchHref = "/create";

/** The page that explains the score, which a card's score links to. */
export const scoreHref = "/score";

/** The section that explains the marks on names, which their boxes link to. */
export const namesHref = "/how-it-works#names";

/** The section that explains what an auction is. */
export const auctionLaunchHref = "/how-it-works#auction";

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
  /** Part of the supply, as a fraction: 0.04 is 4%. In an auction, what their bid has bought so far. */
  share: number;
  /** While the auction runs: what they bid, in the pair token's base units; 0 for nothing yet. */
  bid?: bigint;
  /** ISO time they claimed that bid back, after an auction that missed its minimum. */
  refundedAt?: string;
  /** Days the share unlocks over once the lock (`lockDays`, the cliff) ends; 0 is all at once. */
  releaseDays: number;
  /** Launches before this one, and how many still trade. */
  past: { launches: number; trading: number };
};

export type ScoreFactorKey = "locks" | "share" | "support" | "declared";

/** What a factor adds to the score, out of what it can. */
export type ScoreFactor = { key: ScoreFactorKey; points: number; max: number };

/** Where part of the trading fee goes: back into the pool, to a wallet, or to Phosmo. */
export type FeeShare = {
  kind: "pool" | "founder" | "team" | "phosmo";
  /** The wallet it is paid to; the pool and Phosmo have none. */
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
  kind: "buy" | "sell" | "claim" | "bid" | "refund";
  who: Party;
  /** Tokens bought or sold, in base units; a fee claim, a bid or a refund has none. */
  tokens?: bigint;
  /** Paid, received, claimed, bid or refunded, in the pair token's base units. */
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

/** Where a token's founders can be found, as whole URLs. */
export type TokenLinks = { x?: string; telegram?: string; website?: string };

/** A launched token with everything its page shows but the chart (`TokenChart`). */
export type TokenDetails = Omit<Token, "founders"> & {
  state: "launched";
  founders: TokenFounder[];
  /**
   * The market cap at the launch price, where the pool opened: after an
   * auction the auction's final price. In the pair token's base units.
   */
  launchCap: bigint;
  trades24h: number;
  /** The pair token's side of the locked pool, in base units. */
  liquidity: bigint;
  /** The auction before launch; none when it launched at once. */
  auction?: {
    minutes: number;
    bidders: number;
    /** The largest bidder's part of all bids, as a fraction. */
    largest: number;
  };
  /** Every launch has the same ones, and they reach 100 on their own. */
  factors: ScoreFactor[];
  /** The points an auction adds on top; an instant launch has none to miss. */
  bonus?: number;
  /** The pool first, then each recipient, largest first, and Phosmo last. */
  feeSplit: FeeShare[];
  /** The latest first; not all of it. */
  activity: Activity[];
  /** The pool and the largest wallets, largest first. */
  topHolders: Holder[];
  /** The founders' text, a paragraph each; none when they wrote nothing. */
  about: string[];
  /** Times the text changed since launch. */
  edits: number;
  links: TokenLinks;
  contracts: {
    pool: string;
    poolLock: string;
    /** None when no founder locked. */
    founderLocks?: string;
  };
};

/** A token in its auction with everything its page shows. Its amounts are in the pair token's base units. */
export type AuctionDetails = AuctionToken &
  Pick<
    TokenDetails,
    | "lpSupport"
    | "founders"
    | "factors"
    | "bonus"
    | "feeSplit"
    | "activity"
    | "about"
    | "edits"
    | "links"
  > & {
    state: "auction";
    /** Always; a launched token has it too. */
    launch: "auction";
    /** What the bids have spent on tokens so far. */
    raised: bigint;
    /** The least the auction must raise to launch, when the founders set one. */
    minimum?: bigint;
    /** Bidders who joined in the last five minutes. */
    newBidders: number;
    /** The largest bidder's part of all bids, as a fraction. */
    largest: number;
    /** The market cap at the auction's price now, and at the price it started at. */
    marketCap: bigint;
    startCap: bigint;
    /**
     * Each price the auction reached, oldest first: Unix ms and the market cap
     * from then on, in whole pair tokens. For drawing, like `TokenChart`.
     */
    steps: [at: number, marketCap: number][];
    contracts: { auction: string; poolLock: string };
  };

/**
 * A token whose auction ended below its minimum raise: it never launched,
 * and every bid can be claimed back in full. It has no score, since that
 * settles only at launch. Its amounts are in the pair token's base units.
 */
export type MissedDetails = Omit<AuctionToken, "score" | "known" | "similar"> &
  Pick<AuctionDetails, "founders" | "activity" | "about" | "edits" | "links" | "raised"> & {
    state: "missed";
    /** What it had to raise. */
    minimum: bigint;
    /** What was claimed back so far, and by how many bidders. */
    claimed: bigint;
    claimers: number;
    contracts: { auction: string };
  };

/** What `/token/<chain>/<address>` shows: one token, in the state it is in. */
export type PageToken = TokenDetails | AuctionDetails | MissedDetails;

/** A token with a score and terms that count: all but one that missed its minimum. */
export type ScoredToken = Exclude<PageToken, MissedDetails>;

/** The token when it has launched, or nothing: narrows a `PageToken` for `<Show>` and `<Match>`. */
export const asLaunched = (token: PageToken): TokenDetails | undefined =>
  token.state === "launched" ? token : undefined;

/** The token while its auction runs, or nothing. */
export const asAuction = (token: PageToken): AuctionDetails | undefined =>
  token.state === "auction" ? token : undefined;

/** The token after an auction that missed its minimum raise, or nothing. */
export const asMissed = (token: PageToken): MissedDetails | undefined =>
  token.state === "missed" ? token : undefined;

/** An auction that just ended below its minimum, as its refund page shows it: nothing is claimed yet. */
export const toMissed = (token: AuctionDetails): MissedDetails => ({
  ...token,
  state: "missed",
  minimum: token.minimum ?? 0n,
  claimed: 0n,
  claimers: 0,
});

/** How long an auction runs, in minutes: 15 to 240 (docs/design/launch-rules.md). */
export function auctionMinutes(token: Pick<AuctionToken, "startsAt" | "launchesAt">): number {
  return Math.round((Date.parse(token.launchesAt) - Date.parse(token.startsAt)) / 60_000);
}

/** The most the founders can get between them, as a fraction. A value to test (docs/design/launch-rules.md). */
export const FOUNDERS_CAP = 0.2;

/** Whether the auction has raised enough to launch. */
export function minimumReached(token: Pick<AuctionDetails, "raised" | "minimum">): boolean {
  return token.minimum === undefined || token.raised >= token.minimum;
}

/**
 * What follows once the auction is over, in a word. A token that missed its
 * minimum raise never launches; "Ended" shows for the moment until its refund
 * page takes over (components/token/auction-page.tsx).
 */
export function afterAuction(token: Pick<AuctionDetails, "raised" | "minimum">): string {
  return minimumReached(token) ? "Launching" : "Ended";
}

/** The connected wallet's bid in an auction. */
export type WalletBid = {
  /** ISO time it was placed. */
  at: string;
  /** The budget, and what is spent of it so far, in the pair token's base units. */
  amount: bigint;
  spent: bigint;
  /** Tokens bought so far, in base units. */
  bought: bigint;
  /** The highest price it pays, as the market cap at that price; none buys at any price. */
  maxCap?: bigint;
  /** Once it was claimed back, after an auction that missed its minimum: when, and the transaction. */
  refund?: { at: string; tx: string };
};

/** The trading fee, as a fraction of every trade. */
export const TRADING_FEE = 0.005;

/**
 * Phosmo's part of every trade, out of the trading fee, for tokens that launch
 * now. Each token keeps the part it launched with: see `phosmoFee`.
 */
export const PHOSMO_FEE = 0.001;

/** What Phosmo gets of a trade in this token, as a fraction of the trade. */
export function phosmoFee(token: Pick<TokenDetails, "feeSplit">): number {
  const part = token.feeSplit.find((share) => share.kind === "phosmo");
  return (part?.share ?? 0) * TRADING_FEE;
}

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

/** Which launches a list shows. "all" is either type. */
export type LaunchFilter = "all" | LaunchType;

export type TokenFilter = {
  chip: TokenChip;
  /** Narrows the chip's list and leaves its order alone. */
  launch: LaunchFilter;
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

/** What Discover lists: the first tokens of a list, or twice as many. */
export type DiscoverFilter = TokenFilter & {
  /** After "Show more", which works once: then the page of every token takes over. */
  more: boolean;
};

/** What the page of every token lists: the same filter, and which page of it. */
export type AllTokensFilter = TokenFilter & {
  /** From 1. */
  page: number;
  /** Lists tokens with a well-known one's name too. A search finds them either way. */
  showKnown: boolean;
};

export type AllTokensPage = TokenPage & {
  /** The page these tokens are, from 1: the last one when more was asked for. */
  page: number;
  /** At least 1. */
  pages: number;
  /** Tokens with a well-known one's name that match the filter, shown or not; 0 in a search. */
  known: number;
  /** The open auctions a search finds, which `total` leaves out; none without a search. */
  auctions: AuctionToken[];
};
