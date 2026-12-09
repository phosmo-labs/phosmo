import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vite-plus/test";

import { Progress, ProgressLabel, ProgressValue } from "./progress";
import { ScoreBar, scoreLevel } from "./score-bar";

describe("<Progress />", () => {
  test("a progressbar named by its label, complete at max", () => {
    render(() => (
      <Progress value={10_000} max={10_000} getValueLabel={() => "10,000 of 10,000 MON raised"}>
        <ProgressLabel>Raised</ProgressLabel>
        <ProgressValue>10,000 / 10,000 MON</ProgressValue>
      </Progress>
    ));
    const bar = screen.getByRole("progressbar", { name: "Raised" });
    expect(bar).toHaveAttribute("aria-valuetext", "10,000 of 10,000 MON raised");
    expect(bar).toHaveAttribute("data-complete");
  });

  test("muted still reports how far it got", () => {
    render(() => <Progress aria-label="Raised" value={15} muted />);
    expect(screen.getByRole("progressbar", { name: "Raised" })).toHaveAttribute(
      "aria-valuenow",
      "15",
    );
  });
});

describe("<ScoreBar />", () => {
  test("a meter named Score that reads the number and the level", () => {
    render(() => <ScoreBar value={82} />);
    const meter = screen.getByRole("meter", { name: "Score" });
    expect(meter).toHaveAttribute("aria-valuenow", "82");
    expect(meter).toHaveAttribute("aria-valuetext", "82 of 100, Strong");
    expect(meter).toHaveAttribute("data-level", "strong");
  });

  test("levels", () => {
    expect([10, 49, 50, 74, 75, 100].map(scoreLevel)).toEqual([
      "weak",
      "weak",
      "fair",
      "fair",
      "strong",
      "strong",
    ]);
  });
});
