// Every number the score depends on lives in this file and nowhere else, so
// tuning on testnet is a one-file change. Bump SCORE_FORMULA_VERSION whenever
// any value here changes, so a stored or displayed score says which formula
// produced it.
//
// Marked FOUNDERS: the founders' handoff doc fixes it (tiers, weights, the cap).
// Marked ASSUMPTION: invented here because the concept doc is not in the repo;
// the founders must confirm it (docs/design/score-formula.md, "Questions").

/** Bump on every change to a value below or to the formula's shape. */
export const SCORE_FORMULA_VERSION = 1;

// --- Levels (FOUNDERS) -------------------------------------------------------

/** Lowest score of each level. Weak is everything below FAIR_MIN. */
export const FAIR_MIN = 50;
export const STRONG_MIN = 75;
export const SCORE_MAX = 100;

// --- Weights (FOUNDERS) ------------------------------------------------------
// Points a factor adds at its best. They sum to SCORE_MAX. Order matters: it is
// the order factors are returned in (lock-up first).

export const WEIGHTS = {
  vesting: 35,
  founderMonRelease: 25,
  monSplit: 20,
  founderTreasuryShare: 15,
  founderBuying: 5,
} as const;

// --- Vesting switched off (FOUNDERS) -----------------------------------------

/** The highest score a seed without vesting can reach. */
export const NO_VESTING_CAP = 49;

// --- Curves (ASSUMPTION) -----------------------------------------------------
// Each factor maps its input linearly between a "worst" and a "best" point and
// is clamped outside them. Worst gives 0 points, best gives the full weight.

/** Vesting: cliff plus linear vesting, in days. Full points at a year. */
export const VESTING_DAYS = { worst: 0, best: 365 };

/** Founder MON release: share of the raised MON founders can withdraw at launch, 0 to 1 (lower is better). */
export const FOUNDER_MON_RELEASE_AT_LAUNCH = { worst: 1, best: 0.25 };

/** MON split: share of the raised MON paired with tokens in the liquidity pool, 0 to 1 (higher is better). */
export const MON_SPLIT_TO_LIQUIDITY = { worst: 0, best: 0.5 };

/** Founder and treasury share: share of the token supply they hold, 0 to 1 (lower is better). */
export const FOUNDER_TREASURY_SUPPLY_SHARE = { worst: 0.5, best: 0.15 };

/** Declared founder buying: MON founders declare they will commit, as a share of the raise target, 0 to 1 (higher is better). */
export const FOUNDER_BUYING_OF_TARGET = { worst: 0, best: 0.05 };
