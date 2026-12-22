// The score's six factors in words, for the page that explains the score and
// for each token's own breakdown. Without weights: those aren't settled yet
// (docs/open-tasks.md).

import type { ScoreFactorKey } from "~/lib/token";

export const scoreFactors = {
  share: {
    name: "Founder share",
    text: "How much of the supply the founders keep between them. Less scores higher.",
  },
  locks: {
    name: "Founder locks",
    text: "Whether the founders' tokens are locked, and for how long.",
  },
  declared: {
    name: "Founders declared",
    text: "Whether every founder is named and has signed the launch.",
  },
  countdown: {
    name: "Countdown used",
    text: "Whether the launch opened a countdown, so anyone could join before trading started.",
  },
  spread: {
    name: "Batch spread",
    text: "How widely the first buy at launch is spread across the people who joined.",
  },
  support: {
    name: "LP support",
    text: "Whether part of the trading fee goes back into the pool.",
  },
} satisfies Record<ScoreFactorKey, { name: string; text: string }>;
