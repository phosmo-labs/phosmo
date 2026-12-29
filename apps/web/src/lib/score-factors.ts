// The score of a launched token or one in its auction: what makes it up, in
// words and in points. The same four factors reach 100 for every launch, so
// an instant launch has nothing to make up for; an auction adds a small bonus
// on top. The numbers are values to test (docs/design/launch-rules.md).

import { LOCK_DAYS } from "~/lib/launch-rules";
import {
  FOUNDERS_CAP,
  foundersLocked,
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
    text: "Whether part of the trading fee goes back into the pool.",
    max: 15,
  },
  declared: {
    name: "Founders declared",
    text: "Whether every founder is named and has signed the launch.",
    max: 10,
  },
} satisfies Record<ScoreFactorKey, { name: string; text: string; max: number }>;

/**
 * The pool's part of the trading fee from which LP support has all its points:
 * half of what Phosmo's part leaves, which is the default. Founders can't share
 * out Phosmo's part, so it doesn't count against them.
 */
export const FULL_SUPPORT = (1 - PHOSMO_FEE / TRADING_FEE) / 2;

/** What an auction adds: a part for having one, and up to a part for how widely its bids spread. */
export const auctionBonus = {
  name: "Auction bonus",
  used: 5,
  spread: 5,
};

const FULL_SCORE = 100;

/** The most a token can score while a founder's tokens aren't locked: Weak, whatever else it does. */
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

/** The points any lock gets, before its length counts. */
const LOCK_BASE = 15;
/** The founders' part of the supply from which a lock has all its points: locking a crumb proves little. */
const LOCK_FULL_FROM = 0.01;
/** Up to here a founder share loses no points. */
const SHARE_FREE = 0.02;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

const total = (founders: ScoreInput["founders"]) =>
  founders.reduce((sum, founder) => sum + founder.share, 0);

/** A lock's length for the score: its cliff, and half of the days it is released over. */
const lockLength = (lock: { lockDays: number; releaseDays: number }) =>
  lock.lockDays > 0 ? clamp((lock.lockDays + lock.releaseDays / 2) / LOCK_DAYS.max) : 0;

const points = {
  // The shortest lock counts, since that founder can sell first.
  locks: ({ founders }) => {
    const holding = founders.filter((founder) => founder.share > 0);
    const shortest = Math.min(...holding.map(lockLength));
    if (holding.length === 0 || shortest === 0) return 0;
    const most = scoreFactors.locks.max - LOCK_BASE;
    return (LOCK_BASE + most * shortest) * clamp(total(holding) / LOCK_FULL_FROM);
  },
  share: ({ founders }) =>
    scoreFactors.share.max * clamp((FOUNDERS_CAP - total(founders)) / (FOUNDERS_CAP - SHARE_FREE)),
  support: ({ pool }) => scoreFactors.support.max * clamp(pool / FULL_SUPPORT),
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
