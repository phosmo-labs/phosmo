// A portfolio for the page's tests: every kind of claim, a bid that buys and
// one that stopped, two launches and two holdings, at NOW.

import { NOW, testCountdown, testToken } from "~/components/discover/test-token";
import type { Portfolio, PortfolioToken, RunningBid } from "~/lib/portfolio";

const MINUTE = 60_000;
const DAY = 1_440 * MINUTE;

const whole = (tokens: number) => BigInt(tokens) * 10n ** 18n;
/** Tenths of MON in base units. */
const mon = (amount: number) => BigInt(Math.round(amount * 10)) * 10n ** 17n;
const daysAgo = (days: number) => new Date(NOW.getTime() - days * DAY).toISOString();

const fernling = testToken();
const token = (name: string, ticker: string, digit: number): PortfolioToken => ({
  id: `monad-${ticker}`,
  chain: "monad",
  address: `0x${String(digit).repeat(40)}`,
  name,
  ticker,
  pair: "MON",
});
const juniper = token("Juniper", "JNPR", 4);
const larkspur = token("Larkspur", "LARK", 5);

/** 9.2 of 25 MON spent; it stops above a market cap of `maxCap` MON. */
const bid = (of: PortfolioToken, maxCap?: number): RunningBid => ({
  token: {
    ...of,
    marketCap: mon(13_000),
    raised: mon(900),
    minimum: mon(500),
    launchesAt: new Date(NOW.getTime() + 3 * MINUTE + 12_000).toISOString(),
  },
  amount: mon(25),
  spent: mon(9.2),
  bought: whole(640_000),
  maxCap: maxCap === undefined ? undefined : mon(maxCap),
});

export const noPortfolio: Portfolio = { claims: [], bids: [], launches: [], holdings: [] };

export const testPortfolio: Portfolio = {
  claims: [
    { id: "refund", kind: "refund", token: token("Rockrose", "ROCK", 6), amount: mon(25) },
    { id: "unspent", kind: "unspent", token: larkspur, amount: mon(15.8) },
    {
      id: "bought",
      kind: "bought",
      token: token("Comet Pals", "CMET", 7),
      tokens: whole(2_640_000),
      amount: mon(3.1),
    },
    { id: "unlocked", kind: "unlocked", token: juniper, tokens: whole(4_000_000) },
    { id: "fees", kind: "fees", token: juniper, amount: mon(41.8) },
  ],
  bids: [bid(larkspur, 10_000), bid(testCountdown())],
  launches: [
    {
      token: { ...juniper, marketCap: mon(26_000) },
      fees: mon(429.8),
      share: whole(40_000_000),
      lock: { launchedAt: daysAgo(45), lockDays: 30, releaseDays: 60 },
    },
    {
      token: fernling,
      fees: mon(311),
      share: whole(25_000_000),
      lock: { launchedAt: daysAgo(6), lockDays: 60, releaseDays: 60 },
    },
  ],
  holdings: [
    // 200 MON that were 160, and 100 MON that were 125.
    { token: { ...fernling, marketCap: mon(200_000), change24h: 0.25 }, amount: whole(1_000_000) },
    { token: { ...juniper, marketCap: mon(25_000), change24h: -0.2 }, amount: whole(4_000_000) },
  ],
};
