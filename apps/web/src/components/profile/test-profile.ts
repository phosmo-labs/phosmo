// A wallet for the profile's tests: a launch after an auction with others, one
// at once and alone, an auction that runs and one that missed its minimum, at NOW.

import { NOW, testAuction, testToken } from "~/components/discover/test-token";
import type { FoundedToken, Profile } from "~/lib/profile";

const DAY = 86_400_000;
const daysAgo = (days: number) => new Date(NOW.getTime() - days * DAY).toISOString();
const mon = (whole: number) => BigInt(whole) * 10n ** 18n;

const fernling = testToken();
const token = (name: string, ticker: string, digit: number): FoundedToken["token"] => ({
  id: `monad-${ticker}`,
  chain: "monad",
  address: `0x${String(digit).repeat(40)}`,
  name,
  ticker,
  pair: "MON",
});

export const testFounded = {
  auction: {
    token: testAuction(),
    state: "auction",
    since: new Date(NOW.getTime() - 20 * 60_000).toISOString(),
    score: 71,
    marketCap: mon(16_200),
    share: 0.03,
    lock: { lockDays: 30, releaseDays: 30 },
    others: [],
  },
  fernling: {
    token: fernling,
    state: "launched",
    since: fernling.launchedAt,
    auctionMinutes: 30,
    score: fernling.score,
    marketCap: fernling.marketCap,
    share: 0.04,
    lock: { lockDays: 90, releaseDays: 60 },
    others: [fernling.founders[1]],
  },
  juniper: {
    token: token("Juniper", "JNPR", 4),
    state: "launched",
    since: daysAgo(45),
    score: 55,
    marketCap: mon(26_000),
    share: 0.02,
    lock: { lockDays: 0, releaseDays: 0 },
    others: [],
  },
  missed: {
    token: token("Rockrose", "ROCK", 6),
    state: "missed",
    since: daysAgo(60),
    share: 0.05,
    lock: { lockDays: 30, releaseDays: 0 },
    others: [],
  },
} satisfies Record<string, FoundedToken>;

export const testProfile = (change: Partial<Profile> = {}): Profile => ({
  address: fernling.founders[0].address,
  name: "mossy.eth",
  founded: Object.values(testFounded),
  ...change,
});
