import { describe, expect, it } from "vite-plus/test";

import { fromDecimal } from "./format";
import { addFounder, type Draft, emptyDraft, setPool } from "./launch-draft";
import {
  affordable,
  amountIn,
  capAfter,
  costOf,
  foundersTokens,
  launchCost,
  type LaunchTerms,
  planOf,
  planScore,
  roundAmounts,
  scoreTip,
  shortOf,
  tokensFor,
} from "./launch-plan";

const MON = 10n ** 18n;
const terms: LaunchTerms = {
  startCap: { MON: 461_000n * MON, USDC: 4_000_000_000n },
  launchFee: 115n * MON,
  monPrice: 0.0087,
};
const YOU_ADDRESS = "0x71C7656EC7ab88b098defB751B7401B5f6d8976F";
const IRIS = "0x2be0A7c5d84e2F9b1300000000000000000077D1";

/** A plan from a draft with your share, less or more. */
function plan(share: string, change?: (draft: Draft) => void) {
  const draft = { ...emptyDraft(), name: " Pocket  Comet ", ticker: "COMET" };
  draft.founders[0].amount = share;
  change?.(draft);
  return planOf(draft, terms, YOU_ADDRESS);
}

describe("what founders pay", () => {
  it("is what the pool's first trade costs, with the trading fee on top", () => {
    // 5% of the supply: 461,000 × 0.05 / 0.95, over 0.995.
    const cost = costOf(50_000_000, terms.startCap.MON);
    expect(Number(cost / 10n ** 15n) / 1e3).toBeCloseTo((461_000 * (0.05 / 0.95)) / 0.995, 2);
    expect(costOf(0, terms.startCap.MON)).toBe(0n);
  });

  it("never buys more than was paid for", () => {
    for (const amount of [1n, 5n * MON, 1_000n * MON, 24_385n * MON]) {
      const tokens = tokensFor(amount, terms.startCap.MON);
      expect(costOf(tokens, terms.startCap.MON)).toBeLessThanOrEqual(amount);
      expect(costOf(tokens + 1, terms.startCap.MON)).toBeGreaterThan(amount);
    }
  });

  it("adds the launch fee in MON, whatever the pair token is", () => {
    expect(launchCost(plan(""), terms).total).toEqual({ MON: 115n * MON, USDC: 0n });
    const inUsdc = launchCost(
      plan("5", (d) => (d.pair = "USDC")),
      terms,
    );
    expect(inUsdc.total.MON).toBe(115n * MON);
    expect(inUsdc.total.USDC).toBe(inUsdc.tokens);
    expect(inUsdc.worth).toBeCloseTo(4_000 * (0.05 / 0.95) * 1.005 + 1, 0);
  });

  it("says which currency is missing, and what would fit", () => {
    const five = plan("5");
    const cost = launchCost(five, terms);
    expect(shortOf(cost, { MON: 41_250n * MON, USDC: 0n })).toBeUndefined();
    const few = { MON: 12_400n * MON, USDC: 0n };
    expect(shortOf(cost, few)).toBe("MON");
    const fits = affordable(five, terms, few);
    expect(fits / 1e7).toBeCloseTo(2.58, 1);
    expect(shortOf(launchCost(plan("2.5"), terms), few)).toBeUndefined();
    expect(affordable(five, terms, { MON: 10n * MON, USDC: 0n })).toBe(0);
  });

  it("goes from one unit to the other", () => {
    const amount = amountIn("pair", 50_000_000, "MON", terms.startCap.MON);
    expect(amount).toBe("24386");
    const back = plan(amount, (d) => (d.unit = "pair"));
    expect(back.founders[0].tokens / 1e7).toBeCloseTo(5, 3);
    expect(amountIn("percent", 50_000_000, "MON", terms.startCap.MON)).toBe("5");
    expect(amountIn("pair", 0, "MON", terms.startCap.MON)).toBe("");
  });

  it("offers round amounts near the usual shares, wherever the price stands", () => {
    expect(roundAmounts("MON", terms.startCap.MON)).toEqual(["5000", "10000", "25000", "50000"]);
    expect(roundAmounts("USDC", terms.startCap.USDC)).toEqual(["50", "100", "200", "500"]);
    for (let cap = 3n * MON; cap < 10n ** 9n * MON; cap = (cap * 13n) / 10n) {
      const amounts = roundAmounts("MON", cap);
      expect(new Set(amounts).size).toBe(4);
      const most = tokensFor(fromDecimal(amounts[3], 18), cap);
      expect(most).toBeGreaterThan(60_000_000);
      expect(most).toBeLessThan(150_000_000);
    }
  });

  it("moves the market cap", () => {
    expect(capAfter(0, terms.startCap.MON)).toBe(terms.startCap.MON);
    // Both sides of the pool move: 1 / 0.9².
    expect(Number(capAfter(100_000_000, terms.startCap.MON) / MON)).toBe(569_135);
  });

  // The field takes any share, and the last token in a pool has no price: x / 0.
  it.each(["99", "100", "150", "99999"])("still works with a share of %s percent", (share) => {
    const all = plan(share);
    const tokens = foundersTokens(all);
    const twenty = costOf(200_000_000, terms.startCap.MON);
    expect(launchCost(all, terms).tokens).toBeGreaterThan(twenty);
    expect(capAfter(tokens, terms.startCap.MON)).toBeGreaterThan(terms.startCap.MON);
    // Still far over the limit in the pair token.
    const amount = amountIn("pair", tokens, "MON", terms.startCap.MON);
    const back = foundersTokens(plan(amount, (d) => (d.unit = "pair")));
    expect(back / 1e9).toBeCloseTo(Math.min(Number(share), 100) / 100, 3);
  });
});

describe("the plan", () => {
  it("is what the contract takes", () => {
    const { founders, pool, parts, name } = plan("5", (d) => addFounder(d, IRIS, ""));
    expect(name).toBe("Pocket Comet");
    expect(founders).toMatchObject([
      { address: YOU_ADDRESS, tokens: 50_000_000, lockDays: 90, releaseDays: 60 },
      // Nothing to lock without tokens: the contract refuses a lock there.
      { address: IRIS, tokens: 0, lockDays: 0, releaseDays: 0 },
    ]);
    expect(pool + parts.reduce((sum, part) => sum + part.points, 0)).toBe(8_000);
    expect(parts.map((part) => part.address)).toEqual([YOU_ADDRESS, IRIS]);
  });

  it("releases nothing slowly that isn't locked", () => {
    const open = plan("5", (d) => (d.founders[0].lock = { days: 0, release: 60 }));
    expect(open.founders[0]).toMatchObject({ lockDays: 0, releaseDays: 0 });
  });

  it("leaves out who gets no part of the fee", () => {
    expect(plan("", (d) => (d.earn = false)).parts).toEqual([]);
    expect(plan("", (d) => setPool(d, "0.4")).parts).toEqual([]);
  });
});

describe("the score", () => {
  const score = (share: string, change?: (draft: Draft) => void) =>
    planScore(plan(share, change)).score;
  const lock =
    (days: number, release = 0) =>
    (draft: Draft) =>
      void (draft.founders[0].lock = { days, release });

  it("is 52 without founder tokens: nothing to lock, and no cap", () => {
    expect(planScore(plan("")).factors.map((factor) => factor.points)).toEqual([0, 30, 12, 10]);
    expect(score("")).toBe(52);
  });

  it("can reach 100, if the founders earn nothing from trades", () => {
    expect(score("1", lock(180))).toBe(97);
    const noEarnings = (draft: Draft) => {
      lock(180)(draft);
      draft.earn = false;
    };
    expect(score("1", noEarnings)).toBe(100);
  });

  it("counts a lock's cliff and half of its release", () => {
    expect(planScore(plan("2", lock(90, 60))).factors[0].points).toBe(35);
    expect(planScore(plan("2", lock(90))).factors[0].points).toBe(30);
  });

  it("gives a lock on next to nothing next to nothing", () => {
    expect(planScore(plan("0.1", lock(180))).factors[0].points).toBe(5);
  });

  it("stops at 49 without a lock, and with one under 7 days", () => {
    expect(score("2", lock(0))).toBe(49);
    expect(score("2", lock(6, 90))).toBe(49);
    expect(score("2", lock(7))).toBe(68);
    // Such a lock still adds points, a few for each day, where the limit is far away.
    const points = [1, 3, 6, 7].map((days) => planScore(plan("2", lock(days))).factors[0].points);
    expect(points).toEqual([2, 7, 14, 16]);
    expect(score("20", lock(0))).toBe(22);
  });

  it("takes points for a large share, up to all of them at 20%", () => {
    const share = (text: string) => planScore(plan(text)).factors[1].points;
    expect([share("2"), share("11"), share("20")]).toEqual([30, 15, 0]);
  });

  it("goes by the shortest lock, but not by a founder without tokens", () => {
    const two = (amount: string) => (d: Draft) => {
      d.founders[0].lock = { days: 180, release: 0 };
      addFounder(d, IRIS, "");
      d.sameLock = false;
      d.founders[1].amount = amount;
      d.founders[1].lock = { days: 0, release: 0 };
    };
    expect(score("2", two(""))).toBe(97);
    expect(score("2", two("1"))).toBe(49);
  });

  it("gives more for every step the pool gets", () => {
    const support = (pool: string) =>
      planScore(plan("", (d) => setPool(d, pool))).factors[2].points;
    expect(["0", "0.1", "0.2", "0.3", "0.4"].map(support)).toEqual([0, 6, 12, 14, 15]);
  });
});

describe("the score's tip", () => {
  it("starts with holding and locking something", () => {
    expect(scoreTip(plan(""))).toEqual({ kind: "buy", gain: 45 });
  });

  it("suggests a lock, then a longer one, then the pool, then giving up earnings", () => {
    const lock = (days: number) => (d: Draft) => void (d.founders[0].lock = { days, release: 0 });
    expect(scoreTip(plan("2", lock(0)))).toMatchObject({ kind: "lock", days: 90, gain: 33 });
    expect(scoreTip(plan("2", lock(90)))).toMatchObject({ kind: "lock", days: 180, gain: 15 });
    const noPool = plan("2", (d) => {
      lock(180)(d);
      setPool(d, "0");
    });
    expect(scoreTip(noPool)).toEqual({ kind: "pool", gain: 12 });
    expect(scoreTip(plan("2", lock(180)))).toEqual({ kind: "earnings", gain: 3 });
    const noEarnings = plan("2", (d) => {
      lock(180)(d);
      d.earn = false;
    });
    expect(scoreTip(noEarnings)).toBeUndefined();
  });

  it("names the one founder it is about", () => {
    const two = plan("2", (d) => {
      addFounder(d, IRIS, "");
      d.sameLock = false;
      d.founders[0].lock = { days: 180, release: 0 };
      d.founders[1].amount = "1";
    });
    expect(scoreTip(two)).toMatchObject({ kind: "lock", days: 180, only: { address: IRIS } });
  });
});
