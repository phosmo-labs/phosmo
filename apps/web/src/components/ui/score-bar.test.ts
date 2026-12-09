import { FAIR_MIN, levelOf, SCORE_MAX, STRONG_MIN } from "@phosmo/score";
import { describe, expect, it } from "vite-plus/test";

import { FAIR_FROM, scoreLevel, STRONG_FROM } from "./score-bar";

// ScoreBar keeps its own copy of the level bands (components/ui imports no
// workspace package). This is the tie to the formula's thresholds.
describe("scoreLevel", () => {
  it("copies the thresholds of @phosmo/score", () => {
    expect([FAIR_FROM, STRONG_FROM]).toEqual([FAIR_MIN, STRONG_MIN]);
  });

  it("gives every whole score the level @phosmo/score gives", () => {
    for (let score = 0; score <= SCORE_MAX; score++) {
      expect(scoreLevel(score)).toBe(levelOf(score));
    }
  });
});
