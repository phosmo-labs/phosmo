import { describe, expect, test } from "vite-plus/test";

import { type SaleTerms, scoreSettings, summarizeScore } from "./seed-score";

// The wizard's defaults (concept, "Release defaults and bounds").
const defaults: SaleTerms = {
  liquidityShare: 0.7,
  founderTokens: { share: 0.15, vesting: { cliffMonths: 1, linearMonths: 5 } },
  treasuryShare: 0,
  founderMon: { atLaunch: 0.3, streamMonths: 6 },
  declaredFounderBuying: 0,
};

describe("summarizeScore", () => {
  test("names each lost point by the term behind it, most points first", () => {
    const summary = summarizeScore(defaults);
    expect(summary.value).toBe(76);
    expect(summary.capped).toBe(false);
    expect(summary.losses).toEqual([
      { factor: "vesting", label: "Vesting: 6 months", points: 18 },
      { factor: "founderBuying", label: "No declared founder buying", points: 5 },
      { factor: "founderMonRelease", label: "Founder MON: 30% at launch", points: 2 },
    ]);
  });

  test("a factor at full points is left out", () => {
    const factors = summarizeScore(defaults).losses.map((loss) => loss.factor);
    expect(factors).not.toContain("monSplit");
    expect(factors).not.toContain("founderTreasuryShare");
  });

  test("no vesting costs the whole vesting weight and caps the score at Weak", () => {
    const noVesting = { ...defaults, founderTokens: { share: 0.04, vesting: null } };
    const capped = summarizeScore({
      ...noVesting,
      founderMon: { atLaunch: 0.1, streamMonths: 12 },
      declaredFounderBuying: 0.05,
    });
    expect(capped).toMatchObject({ value: 49, capped: true });
    expect(capped.losses[0]).toEqual({
      factor: "vesting",
      label: "No founder-token vesting",
      points: 35,
    });
    // Already below the cap: the cap didn't lower it.
    const low = summarizeScore({ ...noVesting, founderMon: { atLaunch: 1, streamMonths: 1 } });
    expect(low.capped).toBe(false);
    expect(low.value).toBeLessThan(49);
    expect(low.losses.map((loss) => loss.label)).toContain("Founder MON: 100% at launch");
  });
});

describe("scoreSettings", () => {
  test("months become days, and founder and treasury shares add up", () => {
    expect(scoreSettings({ ...defaults, treasuryShare: 0.05 })).toEqual({
      vesting: { enabled: true, cliffDays: 30, durationDays: 150 },
      founderMonReleaseAtLaunch: 0.3,
      monSplitToLiquidity: 0.7,
      founderTreasurySupplyShare: 0.2,
      declaredFounderBuying: 0,
    });
  });
});
