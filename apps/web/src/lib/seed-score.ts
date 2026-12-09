// A seed's score as lists show it: the number and the points it lost, each
// lost point named by the sale term behind it ("Founder MON: 100% at launch"),
// as the concept asks. The formula is @phosmo/score's; this file only maps a
// seed's frozen sale terms onto the formula's settings and words the result.

import { type FactorId, scoreSeed, type SeedSettings } from "@phosmo/score";

/** A seed's frozen sale terms, as far as the score reads them (concept, "Release defaults and bounds"). */
export type SaleTerms = {
  /** Share of the retained MON paired with tokens in the pool: 0.5 to 1, in the wizard's steps. */
  liquidityShare: number;
  /** Founder tokens, a share of supply (at most 0.15), and their vesting; null when switched off. */
  founderTokens: {
    share: number;
    vesting: { cliffMonths: number; linearMonths: number } | null;
  };
  /** The optional project treasury, a share of supply (at most 0.1); 0 when off. */
  treasuryShare: number;
  /** The founders' MON: the share paid at launch, the rest streamed over `streamMonths`. */
  founderMon: { atLaunch: number; streamMonths: number };
  /** MON the founders declared they will commit, as a share of the minimum. */
  declaredFounderBuying: number;
};

export type ScoreLoss = {
  factor: FactorId;
  /** The term that cost the points, in words. */
  label: string;
  /** Whole points lost. */
  points: number;
};

export type SeedScoreSummary = {
  /** 0 to 100. */
  value: number;
  /** Vesting is off and the cap lowered the score to the lowest level's top (49). */
  capped: boolean;
  /** Every factor that lost a point, most points first. */
  losses: ScoreLoss[];
};

const DAYS_PER_MONTH = 30;

/**
 * How the terms feed the formula. Founder MON release reads the share paid at
 * launch, so "100% at launch" loses every point of that factor, as in the
 * concept's example. The meaning of each input is still open with the formula
 * (docs/design/score-formula.md, "Questions for the founders").
 */
export function scoreSettings(terms: SaleTerms): SeedSettings {
  const vesting = terms.founderTokens.vesting;
  return {
    vesting: {
      enabled: vesting !== null,
      cliffDays: (vesting?.cliffMonths ?? 0) * DAYS_PER_MONTH,
      durationDays: (vesting?.linearMonths ?? 0) * DAYS_PER_MONTH,
    },
    founderMonReleaseAtLaunch: terms.founderMon.atLaunch,
    monSplitToLiquidity: terms.liquidityShare,
    founderTreasurySupplyShare: terms.founderTokens.share + terms.treasuryShare,
    declaredFounderBuying: terms.declaredFounderBuying,
  };
}

const percent = (share: number) => `${Math.round(share * 100)}%`;

/** The term behind a factor, in a few words: what a lost point is explained by. */
export function describeTerm(factor: FactorId, terms: SaleTerms): string {
  switch (factor) {
    case "vesting": {
      const vesting = terms.founderTokens.vesting;
      if (!vesting) return "No founder-token vesting";
      const months = vesting.cliffMonths + vesting.linearMonths;
      return `Vesting: ${months} ${months === 1 ? "month" : "months"}`;
    }
    case "founderMonRelease":
      return `Founder MON: ${percent(terms.founderMon.atLaunch)} at launch`;
    case "monSplit":
      return `MON split: ${percent(terms.liquidityShare)} to the pool`;
    case "founderTreasuryShare":
      return `Founder share: ${percent(terms.founderTokens.share + terms.treasuryShare)} of supply`;
    case "founderBuying":
      return terms.declaredFounderBuying > 0
        ? `Founder buying: ${percent(terms.declaredFounderBuying)} of min`
        : "No declared founder buying";
  }
}

export function summarizeScore(terms: SaleTerms): SeedScoreSummary {
  const result = scoreSeed(scoreSettings(terms));
  const losses = result.factors
    .map((factor) => ({
      factor: factor.id,
      label: describeTerm(factor.id, terms),
      points: Math.round(factor.max - factor.points),
    }))
    .filter((loss) => loss.points > 0)
    .sort((a, b) => b.points - a.points);
  return { value: result.score, capped: result.capped, losses };
}
