// The score of a launched token or one in its countdown: what makes it up, in
// words and in points. The same four factors reach 100 for every launch, so
// an instant launch has nothing to make up for; a countdown adds a small bonus
// on top. The numbers are values to test (docs/design/launch-rules.md).

import type { ScoreFactorKey } from "~/lib/token";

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

/** What a countdown adds: a part for having one, and up to a part for how widely its bids spread. */
export const countdownBonus = {
  name: "Countdown bonus",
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
