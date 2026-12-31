import { FAIR_MIN, levelOf, SCORE_MAX, STRONG_MIN } from "@phosmo/score";
import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vite-plus/test";

import { FAIR_FROM, ScoreDot, scoreLevel, ScorePartBar, STRONG_FROM } from "./score-bar";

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

describe("<ScoreDot />", () => {
  it("a dot in the level's colour, the number, and the level in words for screen readers", () => {
    const { container } = render(() => <ScoreDot value={64} />);
    const dot = container.firstElementChild;
    expect(dot).toHaveAttribute("data-level", "fair");
    expect(dot).toHaveTextContent("Score 64 of 100, Fair");
    expect(dot?.querySelector("[aria-hidden=true]")).toHaveClass("bg-score-fair");
  });
});

describe("<ScorePartBar />", () => {
  it.each([
    { points: 34, max: 45, fill: "bg-score-strong", width: "75.5" },
    { points: 15, max: 30, fill: "bg-score-fair", width: "50" },
    { points: 12, max: 30, fill: "bg-score-weak", width: "40" },
  ])("$points of $max is $fill, by its share of the points", ({ points, max, fill, width }) => {
    const { container } = render(() => <ScorePartBar points={points} max={max} />);
    const bar = container.querySelector<HTMLElement>("[aria-hidden] > span");
    expect(bar).toHaveClass(fill);
    expect(bar?.style.width.startsWith(width)).toBe(true);
  });
});
