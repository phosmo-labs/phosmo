// Tokens for the Discover component tests: Fernling of the Figma designs,
// launched six days before NOW, and Tidepool, in its auction or after it.

import type { AuctionToken, EndedAuction, Token } from "~/lib/token";

export const NOW = new Date("2026-12-14T12:00:00Z");

const MINUTE = 60_000;
const DAY = 86_400_000;

/**
 * The text a screen reader reads: the container's text without the parts
 * marked `aria-hidden` (a visible "+1" beside its spoken "and 1 more").
 */
export function spoken(element: Element) {
  const copy = element.cloneNode(true) as Element;
  for (const hidden of copy.querySelectorAll("[aria-hidden=true]")) hidden.remove();
  return copy.textContent?.replace(/\s+/g, " ") ?? "";
}

/** Whole MON in base units. */
const mon = (whole: number) => BigInt(whole) * 10n ** 18n;

export function testToken(change: Partial<Token> = {}): Token {
  return {
    id: "monad-0xabc",
    chain: "monad",
    address: "0x5f1e9d1e2b4c6a8e0f1d3b5c7e9a2b4d6f8a77aa",
    name: "Fernling",
    ticker: "FERN",
    color: "#7fa23c",
    pair: "MON",
    marketCap: mon(231_400),
    change1h: 0.024,
    change24h: 0.217,
    volume24h: mon(48_200),
    holders: 2_310,
    holders24h: 140,
    score: 84,
    launchedAt: new Date(NOW.getTime() - 6 * DAY).toISOString(),
    launch: "auction",
    lpSupport: true,
    founders: [
      { address: "0x1111111111111111111111111111111111111111", name: "mossy.eth", lockDays: 90 },
      { address: "0x2222222222222222222222222222222222222222", lockDays: 60 },
    ],
    ...change,
  };
}

export function testAuction(change: Partial<AuctionToken> = {}): AuctionToken {
  const launchesAt = NOW.getTime() + 12 * MINUTE + 41_000;
  return {
    id: "monad-0xdef",
    chain: "monad",
    address: "0x3333333333333333333333333333333333333333",
    name: "Tidepool",
    ticker: "TIDE",
    pair: "MON",
    bids: mon(4_820),
    bidders: 38,
    score: 74,
    startsAt: new Date(launchesAt - 30 * MINUTE).toISOString(),
    launchesAt: new Date(launchesAt).toISOString(),
    ...change,
  };
}

const ended = {
  id: "monad-0xfed",
  chain: "monad",
  address: "0x4444444444444444444444444444444444444444",
  name: "Tidepool",
  ticker: "TIDE",
  pair: "MON",
  bidders: 38,
  endedAt: new Date(NOW.getTime() - 3 * 60 * MINUTE).toISOString(),
} as const;

/** An auction that launched its token three hours ago. */
export function testLaunched(
  change: Partial<Extract<EndedAuction, { state: "launched" }>> = {},
): EndedAuction {
  return {
    ...ended,
    state: "launched",
    raised: mon(4_820),
    score: 74,
    marketCap: mon(21_400),
    sinceLaunch: 0.124,
    ...change,
  };
}

/** One that missed its minimum three hours ago. */
export function testMissed(
  change: Partial<Extract<EndedAuction, { state: "missed" }>> = {},
): EndedAuction {
  return { ...ended, state: "missed", raised: mon(2_240), minimum: mon(3_000), ...change };
}
