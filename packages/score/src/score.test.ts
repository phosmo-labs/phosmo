import { describe, expect, it } from "vite-plus/test";

import {
  FAIR_MIN,
  NO_VESTING_CAP,
  SCORE_FORMULA_VERSION,
  SCORE_MAX,
  STRONG_MIN,
  WEIGHTS,
} from "./constants.ts";
import { levelOf, scoreSeed, type SeedSettings } from "./score.ts";

const best: SeedSettings = {
  vesting: { enabled: true, cliffDays: 90, durationDays: 365 },
  founderMonReleaseAtLaunch: 0,
  monSplitToLiquidity: 0.6,
  founderTreasurySupplyShare: 0.1,
  declaredFounderBuying: 0.1,
};

const worst: SeedSettings = {
  vesting: { enabled: false, cliffDays: 0, durationDays: 0 },
  founderMonReleaseAtLaunch: 1,
  monSplitToLiquidity: 0,
  founderTreasurySupplyShare: 0.8,
  declaredFounderBuying: 0,
};

describe("constants", () => {
  it("has weights that sum to the maximum score", () => {
    expect(Object.values(WEIGHTS).reduce((a, b) => a + b, 0)).toBe(SCORE_MAX);
  });

  it("has the founders' tiers", () => {
    expect([FAIR_MIN, STRONG_MIN, NO_VESTING_CAP]).toEqual([50, 75, 49]);
  });
});

describe("levelOf", () => {
  it.each([
    [0, "weak"],
    [49, "weak"],
    [50, "fair"],
    [74, "fair"],
    [75, "strong"],
    [100, "strong"],
  ] as const)("%i is %s", (score, level) => {
    expect(levelOf(score)).toBe(level);
  });
});

describe("scoreSeed", () => {
  it("gives the best settings 100 and the worst 0", () => {
    expect(scoreSeed(best)).toMatchObject({ score: 100, level: "strong", capped: false });
    expect(scoreSeed(worst)).toMatchObject({ score: 0, level: "weak", capped: false });
  });

  it("returns the version and the factors, lock-up first, summing to the score", () => {
    const result = scoreSeed(best);
    expect(result.version).toBe(SCORE_FORMULA_VERSION);
    expect(result.factors.map((f) => f.id)).toEqual([
      "vesting",
      "founderMonRelease",
      "monSplit",
      "founderTreasuryShare",
      "founderBuying",
    ]);
    expect(result.factors.map((f) => f.max)).toEqual([35, 25, 20, 15, 5]);
    expect(result.factors.reduce((s, f) => s + f.points, 0)).toBe(result.score);
  });

  it("caps a seed without vesting at 49", () => {
    const result = scoreSeed({
      ...best,
      vesting: { enabled: false, cliffDays: 365, durationDays: 365 },
    });
    expect(result).toMatchObject({ score: 49, level: "weak", capped: true });
    expect(result.factors[0]).toMatchObject({ id: "vesting", points: 0 });
  });

  it("does not mark a low score as capped", () => {
    expect(scoreSeed(worst).capped).toBe(false);
  });

  it("scales vesting points with the lock-up length", () => {
    const half = scoreSeed({
      ...best,
      vesting: { enabled: true, cliffDays: 0, durationDays: 182.5 },
    });
    expect(half.factors[0]?.points).toBe(17.5);
  });

  it("is monotonic: a safer setting never lowers the score", () => {
    const base = scoreSeed({ ...best, founderMonReleaseAtLaunch: 0.6 }).score;
    expect(scoreSeed({ ...best, founderMonReleaseAtLaunch: 0.3 }).score).toBeGreaterThanOrEqual(
      base,
    );
  });

  it("rejects NaN and infinity", () => {
    expect(() => scoreSeed({ ...best, monSplitToLiquidity: Number.NaN })).toThrow(RangeError);
    expect(() =>
      scoreSeed({ ...best, vesting: { enabled: true, cliffDays: Infinity, durationDays: 1 } }),
    ).toThrow(RangeError);
  });
});
