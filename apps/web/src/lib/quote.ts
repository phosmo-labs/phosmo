// What a trade would give: an estimate from the pool's size, for the trade box
// until the contracts can quote one. It treats the pool as one constant
// product over the whole price range, and takes the trading fee out of the
// pair token's side. Nothing here is what a trade is settled with.

import { pairDecimals, type Pair, TOKEN_DECIMALS, TOTAL_SUPPLY, TRADING_FEE } from "~/lib/token";

export type Side = "buy" | "sell";

export type Quote = {
  /** What comes out, in base units: tokens for a buy, the pair token for a sell. */
  out: bigint;
  /** The trading fee, in the pair token's base units. */
  fee: bigint;
  /** How far the trade itself moves the price against it, as a fraction. */
  impact: number;
};

type Pool = {
  /** In the pair token's base units. */
  marketCap: bigint;
  liquidity: bigint;
};

/** One in this many of a trade is the fee: a whole number, to divide a bigint by. */
const FEE_DIVISOR = BigInt(Math.round(1 / TRADING_FEE));

const supply = TOTAL_SUPPLY * 10n ** BigInt(TOKEN_DECIMALS);

/** A small part of a whole, as a fraction; both too big for a number on their own. */
const part = (value: bigint, of: bigint) => Number((value * 10n ** 9n) / of) / 1e9;

/** Estimates a trade of `amount`: of the pair token for a buy, of the token for a sell. */
export function quoteTrade(pool: Pool, side: Side, amount: bigint): Quote {
  const pair = pool.liquidity;
  // At the current price both sides of the pool are worth the same.
  const tokens = pool.marketCap > 0n ? (pair * supply) / pool.marketCap : 0n;
  if (amount <= 0n || pair <= 0n || tokens <= 0n) return { out: 0n, fee: 0n, impact: 0 };
  if (side === "buy") {
    const fee = amount / FEE_DIVISOR;
    const paid = amount - fee;
    return { out: (tokens * paid) / (pair + paid), fee, impact: part(paid, pair + paid) };
  }
  const gross = (pair * amount) / (tokens + amount);
  const fee = gross / FEE_DIVISOR;
  return { out: gross - fee, fee, impact: part(amount, tokens + amount) };
}

/** A trade's own symbol and decimals: what goes in, and what comes out. */
export function tradeUnits(side: Side, token: { ticker: string; pair: Pair }) {
  const own = { symbol: token.ticker, decimals: TOKEN_DECIMALS };
  const pair = { symbol: token.pair, decimals: pairDecimals[token.pair] };
  return side === "buy" ? { in: pair, out: own } : { in: own, out: pair };
}
