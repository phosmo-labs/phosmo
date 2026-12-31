// The score of a launched token or one in its auction: what makes it up, in
// words and in points. The same four factors reach 100 for every launch, so
// an instant launch has nothing to make up for; an auction adds a small bonus
// on top. The numbers are values to test (docs/design/launch-rules.md).

import { LOCK_DAYS } from "~/lib/launch-rules";
import {
  FOUNDERS_CAP,
  foundersLocked,
  LOCKED_FROM,
  PHOSMO_FEE,
  type ScoreFactor,
  type ScoreFactorKey,
  TRADING_FEE,
} from "~/lib/token";

/** In the order pages list them: the most a factor can add, first. */
export const scoreFactors = {
  locks: {
    name: "Founder locks",
    text: "Whether the founders' tokens are locked, and for how long.",
    max: 45,
  },
  share: {
    name: "Founder share",
    text: "How much of the supply the founders keep between them. Less scores higher.",
    max: 30,
  },
  support: {
    name: "LP support",
    text: "How much of the trading fee goes back into the pool. More scores higher.",
    max: 15,
  },
  declared: {
    name: "Founders declared",
    text: "Whether every founder is named and has signed the launch.",
    max: 10,
  },
} satisfies Record<ScoreFactorKey, { name: string; text: string; max: number }>;

/**
 * The part of the trading fee that can go to the pool: all that Phosmo's part
 * leaves. Founders can't share out that part, so it doesn't count against them.
 */
export const MOST_SUPPORT = 1 - PHOSMO_FEE / TRADING_FEE;
/** Half of it, the default, and the points that has. The rest is for giving up earnings. */
export const HALF_SUPPORT = { pool: MOST_SUPPORT / 2, points: 12 };

/** What an auction adds: a part for having one, and up to a part for how widely its bids spread. */
export const auctionBonus = {
  name: "Auction bonus",
  used: 5,
  spread: 5,
};

const FULL_SCORE = 100;

/** The most a token can score while a founder's tokens aren't locked, or for too short: Weak, whatever else it does. */
const UNLOCKED_CAP = 49;

/** The score its points come to. The caps count last, so the bonus can't lift a token over them. */
export function scoreFrom(points: number, locked: boolean): number {
  return Math.min(points, locked ? FULL_SCORE : UNLOCKED_CAP);
}

// ---------------------------------------------------------------------------
// The points. An auction's bonus isn't here: it needs the bids.

/** What the points of an instant launch are counted from. */
export type ScoreInput = {
  /** Each founder's part of the supply, as a fraction, and how it is locked. */
  founders: { share: number; lockDays: number; releaseDays: number }[];
  /** The pool's part of the trading fee, as a fraction. */
  pool: number;
};

/** The points for having a lock, before its length counts. One under `LOCKED_FROM` days gets a part of them. */
const LOCK_BASE = 15;
/** The founders' part of the supply from which a lock has all its points: locking a crumb proves little. */
const LOCK_FULL_FROM = 0.01;
/** Up to here a founder share loses no points. */
const SHARE_FREE = 0.02;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * LP support's points, before rounding, for the pool's part of the trading fee.
 * They rise evenly to the default and slower after it, so a larger part always
 * counts for more.
 */
export function supportPoints(pool: number): number {
  const { pool: half, points: atHalf } = HALF_SUPPORT;
  const above = (pool - half) / (MOST_SUPPORT - half);
  return atHalf * clamp(pool / half) + (scoreFactors.support.max - atHalf) * clamp(above);
}

const total = (founders: ScoreInput["founders"]) =>
  founders.reduce((sum, founder) => sum + founder.share, 0);

/** One lock's points. Its length is its cliff and half of the days it is released over. */
function lockPoints({ lockDays, releaseDays }: { lockDays: number; releaseDays: number }): number {
  if (lockDays <= 0) return 0;
  const length = clamp((lockDays + releaseDays / 2) / LOCK_DAYS.max);
  return LOCK_BASE * clamp(lockDays / LOCKED_FROM) + (scoreFactors.locks.max - LOCK_BASE) * length;
}

const points = {
  // The shortest lock counts, since that founder can sell first.
  locks: ({ founders }) => {
    const holding = founders.filter((founder) => founder.share > 0);
    if (holding.length === 0) return 0;
    return Math.min(...holding.map(lockPoints)) * clamp(total(holding) / LOCK_FULL_FROM);
  },
  share: ({ founders }) =>
    scoreFactors.share.max * clamp((FOUNDERS_CAP - total(founders)) / (FOUNDERS_CAP - SHARE_FREE)),
  support: ({ pool }) => supportPoints(pool),
  // The contract launches nothing without every founder's signature.
  declared: () => scoreFactors.declared.max,
} satisfies Record<ScoreFactorKey, (input: ScoreInput) => number>;

/** The score of an instant launch with what makes it up. Founders without tokens have nothing to lock. */
export function scoreLaunch(input: ScoreInput): { score: number; factors: ScoreFactor[] } {
  const factors = (Object.keys(scoreFactors) as ScoreFactorKey[]).map((key) => ({
    key,
    // Off the float dust first, so 12.4999999 doesn't round down.
    points: Math.round(Number(points[key](input).toFixed(6))),
    max: scoreFactors[key].max,
  }));
  const sum = factors.reduce((all, factor) => all + factor.points, 0);
  const holding = total(input.founders) > 0;
  return { score: scoreFrom(sum, !holding || foundersLocked(input)), factors };
}
