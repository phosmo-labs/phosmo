// The rules every launch follows, for the pages that explain them. The values
// come from docs/design/launch-rules.md and are set for the contracts in
// contracts/script/Launchpad.sol: when one changes there, change it here too.
// The trading fee, Phosmo's part of it, the sniper fee's length, the founders' cap and the supply
// are in `lib/token.ts`, which the token page reads.

import { SNIPER_FEE_BLOCKS, TOTAL_SUPPLY, TRADING_FEE } from "~/lib/token";

/** What a buy pays in the launch block, the trading fee included, as a fraction. */
export const FIRST_BUY_FEE = 0.99;

/** The most Phosmo can take of a trade from tokens that launch later; the contract allows no more. */
export const MAX_PHOSMO_FEE = 0.0015;

/** What launching costs, in dollars. Paid in MON. */
export const LAUNCH_FEE = 1;

/** Where an instant launch's market cap starts, in dollars. A value to test. */
export const START_MARKET_CAP = 4_000;

/** One token's price at the start of an instant launch, in dollars. */
export const START_PRICE = START_MARKET_CAP / Number(TOTAL_SUPPLY);

/** How long a founder's lock can hold everything back, then release it over, in days. */
export const LOCK_DAYS = { min: 1, max: 180, maxRelease: 90 };

/** The most founders a launch can have, the issuer included. */
export const MAX_FOUNDERS = 25;

/** The most wallets that can get a part of the trading fee, besides the pool and Phosmo. */
export const MAX_FEE_WALLETS = 10;

/** How long a co-founder's signature counts, in days. */
export const SIGNED_FOR = 7;

/** How long a token's texts can be. The contract only refuses an empty name or ticker; these are the app's. */
export const TEXT_LIMITS = { name: 32, ticker: { min: 2, max: 10 }, about: 1_000 };

/**
 * What a buy pays in all, that many blocks after the launch block, as a
 * fraction: it falls in equal steps to the trading fee.
 */
export function buyFeeAfter(blocks: number): number {
  if (blocks >= SNIPER_FEE_BLOCKS) return TRADING_FEE;
  return FIRST_BUY_FEE - ((FIRST_BUY_FEE - TRADING_FEE) * blocks) / SNIPER_FEE_BLOCKS;
}
