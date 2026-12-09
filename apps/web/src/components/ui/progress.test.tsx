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

  test("a marker is a tick along the track, reached once the value passes it", () => {
    const { container } = render(() => (
      <Progress aria-label="Raised" value={300} min={0} max={1500} marker={600} />
    ));
    const bar = screen.getByRole("progressbar", { name: "Raised" });
    expect(bar).not.toHaveAttribute("data-reached");
    const marker = container.querySelector<HTMLElement>("[data-slot=progress-marker]");
    expect(marker).toHaveAttribute("aria-hidden", "true");
    expect(marker?.style.getPropertyValue("--progress-marker")).toBe("40%");
  });

  test("reaching the marker sets data-reached without completing", () => {
    render(() => <Progress aria-label="Raised" value={60} marker={40} />);
    const bar = screen.getByRole("progressbar", { name: "Raised" });
    expect(bar).toHaveAttribute("data-reached");
    expect(bar).not.toHaveAttribute("data-complete");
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
