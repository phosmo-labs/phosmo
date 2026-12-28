import { describe, expect, test } from "vite-plus/test";

import { NOW, testToken } from "~/components/discover/test-token";
import {
  type Holding,
  holdingsTotals,
  holdingValue,
  isEmptyPortfolio,
  type Lock,
  type Portfolio,
  stillLocked,
  unlockDates,
  unlockedPart,
} from "~/lib/portfolio";
import type { Pair, Token } from "~/lib/token";

const now = NOW.getTime();
const DAY = 86_400_000;
const whole = (amount: number, decimals = 18) => BigInt(amount) * 10n ** BigInt(decimals);

const holding = (tokens: number, change: Partial<Token> = {}): Holding => ({
  token: testToken(change),
  amount: whole(tokens),
});

/** A lock that started `days` ago. */
const lock = (days: number, lockDays: number, releaseDays: number): Lock => ({
  launchedAt: new Date(now - days * DAY).toISOString(),
  lockDays,
  releaseDays,
});

describe("what holdings are worth", () => {
  test("a holding is its part of the supply at the market cap", () => {
    // 1.25 million of a billion, at 231,400 MON.
    expect(holdingValue(holding(1_250_000))).toBe(289_250_000_000_000_000_000n);
  });

  test("the total weighs each token's change by what it was worth before", () => {
    const [total, ...others] = holdingsTotals([
      // 100 MON that were 50, and 100 MON that were 200.
      holding(1_000_000, { marketCap: whole(100_000), change24h: 1 }),
      holding(1_000_000, { marketCap: whole(100_000), change24h: -0.5 }),
    ]);
    expect(others).toEqual([]);
    expect(total).toMatchObject({ pair: "MON", value: whole(200) });
    expect(total?.change24h).toBeCloseTo(-0.2);
  });

  test("each pair token has a total of its own, and none without a holding", () => {
    const usdc: Pair = "USDC";
    const totals = holdingsTotals([
      holding(1_000_000, { pair: usdc, marketCap: whole(50_000, 6) }),
      holding(1_000_000, { marketCap: whole(100_000) }),
    ]);
    expect(totals).toHaveLength(2);
    expect(totals.find((total) => total.pair === "USDC")?.value).toBe(whole(50, 6));
    expect(totals.find((total) => total.pair === "MON")?.value).toBe(whole(100));
    expect(holdingsTotals([])).toEqual([]);
  });
});

describe("a founder's lock", () => {
  test.each([
    ["before the cliff", lock(10, 30, 60), 0],
    ["halfway through the release", lock(60, 30, 60), 0.5],
    ["at the end", lock(90, 30, 60), 1],
    ["all at once, the day before", lock(29, 30, 0), 0],
    ["all at once, on the day", lock(30, 30, 0), 1],
    ["without a lock", lock(0, 0, 0), 1],
  ])("%s", (_, given, part) => {
    expect(unlockedPart(given, now)).toBeCloseTo(part);
    expect(stillLocked({ share: whole(1_000), lock: given }, now)).toBe(whole(1_000 * (1 - part)));
  });

  test.each([
    ["Jan 3 to Mar 4", lock(10, 30, 60)],
    ["The rest by Jan 13", lock(60, 30, 60)],
    ["All on Jan 3", lock(10, 30, 0)],
    ["All unlocked", lock(90, 30, 60)],
    ["No lock", lock(3, 0, 0)],
  ])("its dates read %s", (text, given) => {
    expect(unlockDates(given, now)).toBe(text);
  });
});

test("a portfolio is empty only without anything in any list", () => {
  const none: Portfolio = { claims: [], bids: [], launches: [], holdings: [] };
  expect(isEmptyPortfolio(none)).toBe(true);
  expect(isEmptyPortfolio({ ...none, holdings: [holding(1)] })).toBe(false);
});
