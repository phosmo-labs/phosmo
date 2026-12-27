import { describe, expect, test } from "vite-plus/test";

import { FAIR_FROM } from "~/components/ui/score-bar";

import { countdownBonus, scoreFactors, scoreFrom } from "./score-factors";

describe("the score", () => {
  test("the factors reach 100 without a countdown", () => {
    const most = Object.values(scoreFactors).reduce((sum, factor) => sum + factor.max, 0);
    expect(scoreFrom(most, true)).toBe(100);
  });

  test("the bonus stops at 100", () => {
    expect(scoreFrom(100 + countdownBonus.used + countdownBonus.spread, true)).toBe(100);
  });

  test("a founder without a lock keeps it Weak, bonus or not", () => {
    expect(scoreFrom(95, false)).toBeLessThan(FAIR_FROM);
    expect(scoreFrom(110, false)).toBe(scoreFrom(95, false));
    expect(scoreFrom(30, false)).toBe(30);
  });
});
