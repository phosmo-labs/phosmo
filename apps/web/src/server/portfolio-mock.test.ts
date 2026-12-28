import { describe, expect, test } from "vite-plus/test";

import { hasStopped } from "~/lib/bid";
import { holdingValue, stillLocked } from "~/lib/portfolio";
import { minimumReached } from "~/lib/token";

import { walletPortfolio } from "./portfolio-mock";
import { countdownDetails, tokenDetails, walletBalances, walletBid } from "./tokens-mock";

const NOW = Date.parse("2026-12-14T12:00:00Z");
const portfolio = walletPortfolio(NOW);

describe("the mock wallet's portfolio", () => {
  test("has a claim of every kind, money back first and a founder's last", () => {
    expect(portfolio.claims.map((claim) => claim.kind)).toEqual([
      "refund",
      "unspent",
      "bought",
      "unlocked",
      "fees",
    ]);
    expect(new Set(portfolio.claims.map((claim) => claim.id)).size).toBe(portfolio.claims.length);
    for (const claim of portfolio.claims) expect(claim.tokens ?? claim.amount).toBeGreaterThan(0n);
  });

  test("its bids are the ones on the countdown pages, launching soonest first", () => {
    expect(portfolio.bids.length).toBeGreaterThan(0);
    for (const { token, amount, spent, bought } of portfolio.bids) {
      expect(walletBid(token.id)).toMatchObject({ amount, spent, bought });
      expect(countdownDetails(token.id, NOW)?.launchesAt).toBe(token.launchesAt);
    }
    const launches = portfolio.bids.map((bid) => bid.token.launchesAt);
    expect(launches).toEqual(launches.toSorted());
  });

  test("a stopped bid's rest can be taken back only once the minimum is reached", () => {
    const stopped = portfolio.bids.filter((bid) => hasStopped(bid.token, bid));
    const free = stopped.filter((bid) => minimumReached(bid.token));
    // One of each, or this shows nothing.
    expect(free.length).toBeGreaterThan(0);
    expect(free.length).toBeLessThan(stopped.length);
    const unspent = portfolio.claims.filter((claim) => claim.kind === "unspent");
    expect(unspent.map((claim) => [claim.token.id, claim.amount])).toEqual(
      free.map((bid) => [bid.token.id, bid.amount - bid.spent]),
    );
  });

  test("its holdings are the balances on the token pages, worth the most first", () => {
    expect(portfolio.holdings.length).toBeGreaterThan(0);
    for (const { token, amount } of portfolio.holdings) {
      expect(walletBalances(token.id)?.token).toBe(amount);
    }
    const values = portfolio.holdings.map((holding) => Number(holdingValue(holding)));
    expect(values).toEqual(values.toSorted((a, b) => b - a));
  });

  test("what a founder can claim fits its lock and its earnings", () => {
    expect(portfolio.launches).toHaveLength(2);
    for (const launch of portfolio.launches) {
      expect(tokenDetails(launch.token.id, NOW)?.name).toBe(launch.token.name);
      const mine = portfolio.claims.filter((claim) => claim.token.id === launch.token.id);
      const unlocked = mine.find((claim) => claim.kind === "unlocked")?.tokens ?? 0n;
      expect(unlocked).toBeLessThanOrEqual(launch.share - stillLocked(launch, NOW));
      const fees = mine.find((claim) => claim.kind === "fees")?.amount ?? 0n;
      expect(fees).toBeLessThanOrEqual(launch.fees);
    }
  });
});
