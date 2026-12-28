// What the connected wallet has on Phosmo, as its page shows it: what waits
// for it, its bids, the tokens it founded and the ones it holds. Today
// src/server/portfolio-mock.ts fills it, later the chain and the indexer. The
// query is `getPortfolio` in ./tokens.ts.

import { formatDay, toDecimal } from "~/lib/format";
import {
  type CountdownDetails,
  type Pair,
  pairDecimals,
  type Token,
  TOKEN_DECIMALS,
  TOTAL_SUPPLY,
  type WalletBid,
} from "~/lib/token";

/** What a row needs to show a token and lead to its page. */
export type PortfolioToken = Pick<
  Token,
  "id" | "chain" | "address" | "name" | "ticker" | "picture" | "color" | "pair"
>;

/**
 * Where something to claim comes from: a whole bid after a countdown that
 * missed its minimum raise, the rest of a bid that stopped buying, what a bid
 * bought once its token launched, a founder's unlocked tokens, or a founder's
 * part of the trading fee.
 */
export type ClaimKind = "refund" | "unspent" | "bought" | "unlocked" | "fees";

export type Claim = {
  id: string;
  kind: ClaimKind;
  token: PortfolioToken;
  /** Of the token itself, in base units. */
  tokens?: bigint;
  /** Of the pair token, in its base units. */
  amount?: bigint;
};

/** A bid in a countdown that still runs. */
export type RunningBid = Pick<WalletBid, "amount" | "spent" | "bought" | "maxCap"> & {
  token: PortfolioToken & Pick<CountdownDetails, "marketCap" | "raised" | "minimum" | "launchesAt">;
};

/** A founder's lock: nothing until the cliff ends, then a release over some days, or all at once. */
export type Lock = { launchedAt: string; lockDays: number; releaseDays: number };

/** A token the wallet launched, alone or with others. */
export type OwnLaunch = {
  token: PortfolioToken & Pick<Token, "marketCap">;
  /** Its part of the trading fee since launch, claimed or not, in the pair token's base units. */
  fees: bigint;
  /** Its founder share, unlocked or not, in the token's base units. */
  share: bigint;
  lock: Lock;
};

/** Tokens in the wallet itself. */
export type Holding = {
  token: PortfolioToken & Pick<Token, "marketCap" | "change24h">;
  /** In the token's base units. */
  amount: bigint;
};

export type Portfolio = {
  claims: Claim[];
  /** Launching soonest first. */
  bids: RunningBid[];
  launches: OwnLaunch[];
  /** Worth the most first. */
  holdings: Holding[];
};

export function isEmptyPortfolio(portfolio: Portfolio): boolean {
  return (
    portfolio.claims.length === 0 &&
    portfolio.bids.length === 0 &&
    portfolio.launches.length === 0 &&
    portfolio.holdings.length === 0
  );
}

const supply = TOTAL_SUPPLY * 10n ** BigInt(TOKEN_DECIMALS);

/** What a holding is worth at the price now, in the pair token's base units. */
export function holdingValue(holding: Holding): bigint {
  return (holding.token.marketCap * holding.amount) / supply;
}

type HoldingsTotal = {
  pair: Pair;
  value: bigint;
  /** Over 24 hours, as a fraction. */
  change24h: number;
};

/**
 * What the holdings are worth together, a total for each pair token: MON and
 * USDC can't be added up until there are prices in dollars.
 */
export function holdingsTotals(holdings: Holding[]): HoldingsTotal[] {
  return (Object.keys(pairDecimals) as Pair[]).flatMap((pair) => {
    const inPair = holdings.filter((holding) => holding.token.pair === pair);
    if (inPair.length === 0) return [];
    const value = inPair.reduce((sum, holding) => sum + holdingValue(holding), 0n);
    // For the change only, so plain numbers will do.
    const whole = (amount: bigint) => Number(toDecimal(amount, pairDecimals[pair]));
    const before = inPair.reduce(
      (sum, holding) => sum + whole(holdingValue(holding)) / (1 + holding.token.change24h),
      0,
    );
    return [{ pair, value, change24h: before > 0 ? whole(value) / before - 1 : 0 }];
  });
}

const DAY = 86_400_000;

/** When a lock starts to release, and when the last of it is free, in Unix ms. */
function lockSpan(lock: Lock): { from: number; to: number } {
  const from = Date.parse(lock.launchedAt) + lock.lockDays * DAY;
  return { from, to: from + lock.releaseDays * DAY };
}

/** How much of a lock is free by now, as a fraction. */
export function unlockedPart(lock: Lock, now = Date.now()): number {
  const { from, to } = lockSpan(lock);
  if (lock.lockDays <= 0 || now >= to) return 1;
  return now <= from ? 0 : (now - from) / (to - from);
}

/** The part of a founder's share that is still locked, in base units. */
export function stillLocked(launch: Pick<OwnLaunch, "share" | "lock">, now = Date.now()): bigint {
  // Parts per billion: exact enough to show, and a bigint can take it.
  const free = BigInt(Math.floor(unlockedPart(launch.lock, now) * 1e9));
  return launch.share - (launch.share * free) / 1_000_000_000n;
}

/** When a lock lets go, in a few words: "Feb 20 to Apr 21", "The rest by Feb 11". */
export function unlockDates(lock: Lock, now = Date.now()): string {
  if (lock.lockDays <= 0) return "No lock";
  const { from, to } = lockSpan(lock);
  const day = (at: number) => formatDay(new Date(at), now);
  if (now >= to) return "All unlocked";
  if (now > from) return `The rest by ${day(to)}`;
  return from === to ? `All on ${day(from)}` : `${day(from)} to ${day(to)}`;
}
