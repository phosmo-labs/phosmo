import {
  FAIR_MIN,
  FOUNDER_BUYING_OF_TARGET,
  FOUNDER_MON_RELEASE_AT_LAUNCH,
  FOUNDER_TREASURY_SUPPLY_SHARE,
  MON_SPLIT_TO_LIQUIDITY,
  NO_VESTING_CAP,
  SCORE_FORMULA_VERSION,
  SCORE_MAX,
  STRONG_MIN,
  VESTING_DAYS,
  WEIGHTS,
} from "./constants.ts";

export type ScoreLevel = "weak" | "fair" | "strong";

/**
 * A seed's settings, as far as the score reads them. The meaning of each field
 * is an ASSUMPTION (see constants.ts and docs/design/score-formula.md).
 */
export type SeedSettings = {
  vesting: {
    enabled: boolean;
    /** Days before anything unlocks. */
    cliffDays: number;
    /** Days over which the rest unlocks linearly after the cliff. */
    durationDays: number;
  };
  /** Share of the raised MON founders can withdraw at launch, 0 to 1. */
  founderMonReleaseAtLaunch: number;
  /** Share of the raised MON paired with tokens in the liquidity pool, 0 to 1. */
  monSplitToLiquidity: number;
  /** Share of the token supply held by founders and the treasury, 0 to 1. */
  founderTreasurySupplyShare: number;
  /** MON founders declare they will commit, as a share of the raise target, 0 to 1. */
  declaredFounderBuying: number;
};

export type FactorId = keyof typeof WEIGHTS;

export type ScoreFactor = {
  id: FactorId;
  label: string;
  /** Points earned, to one decimal. */
  points: number;
  /** Points available. */
  max: number;
};

export type SeedScore = {
  /** The formula that produced this result: SCORE_FORMULA_VERSION. */
  version: number;
  /** Whole number, 0 to 100. */
  score: number;
  level: ScoreLevel;
  /** True when the no-vesting cap lowered the score. */
  capped: boolean;
  /** Lock-up first, then in weight order. */
  factors: ScoreFactor[];
};

/** Weak below FAIR_MIN, Fair below STRONG_MIN, Strong from there. */
export function levelOf(score: number): ScoreLevel {
  if (score < FAIR_MIN) return "weak";
  if (score < STRONG_MIN) return "fair";
  return "strong";
}

/** 0 at `worst`, 1 at `best`, linear between, clamped. `best` may be below `worst`. */
function ramp(value: number, { worst, best }: { worst: number; best: number }): number {
  const t = (value - worst) / (best - worst);
  return Math.min(1, Math.max(0, t));
}

function finite(name: string, value: number): number {
  if (!Number.isFinite(value)) throw new RangeError(`${name} must be a finite number`);
  return value;
}

const oneDecimal = (n: number) => Math.round(n * 10) / 10;

function factor(id: FactorId, label: string, fraction: number): ScoreFactor {
  const max = WEIGHTS[id];
  return { id, label, points: oneDecimal(fraction * max), max };
}

/** Scores a seed's settings. Pure: the same settings always give the same result. */
export function scoreSeed(settings: SeedSettings): SeedScore {
  const { vesting } = settings;
  const lockupDays = vesting.enabled
    ? Math.max(0, finite("vesting.cliffDays", vesting.cliffDays)) +
      Math.max(0, finite("vesting.durationDays", vesting.durationDays))
    : 0;

  const factors: ScoreFactor[] = [
    factor("vesting", "Vesting and lock-up", ramp(lockupDays, VESTING_DAYS)),
    factor(
      "founderMonRelease",
      "Founder MON release",
      ramp(
        finite("founderMonReleaseAtLaunch", settings.founderMonReleaseAtLaunch),
        FOUNDER_MON_RELEASE_AT_LAUNCH,
      ),
    ),
    factor(
      "monSplit",
      "MON split",
      ramp(finite("monSplitToLiquidity", settings.monSplitToLiquidity), MON_SPLIT_TO_LIQUIDITY),
    ),
    factor(
      "founderTreasuryShare",
      "Founder and treasury share",
      ramp(
        finite("founderTreasurySupplyShare", settings.founderTreasurySupplyShare),
        FOUNDER_TREASURY_SUPPLY_SHARE,
      ),
    ),
    factor(
      "founderBuying",
      "Declared founder buying",
      ramp(
        finite("declaredFounderBuying", settings.declaredFounderBuying),
        FOUNDER_BUYING_OF_TARGET,
      ),
    ),
  ];

  const raw = Math.round(factors.reduce((sum, f) => sum + f.points, 0));
  const total = Math.min(SCORE_MAX, raw);
  const capped = !vesting.enabled && total > NO_VESTING_CAP;
  const score = capped ? NO_VESTING_CAP : total;

  return { version: SCORE_FORMULA_VERSION, score, level: levelOf(score), capped, factors };
}
