import { render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, test } from "vite-plus/test";

import { MINIMUM_AT, RaiseBar, raiseStage } from "./raise-bar";

function bar(props: { value: number; muted?: boolean; minimumTip?: string }) {
  const { container } = render(() => (
    <RaiseBar aria-label="Raise" minimum={600} maximum={1_500} {...props} />
  ));
  flush();
  return { container, progress: screen.getByRole("progressbar", { name: "Raise" }) };
}

// The thick part's fill, then the slim part's fill.
const fills = (container: HTMLElement) =>
  [...container.querySelectorAll<HTMLElement>("[aria-hidden=true] > span")].map(
    (fill) => fill.style.width,
  );

describe("raiseStage", () => {
  test("below the minimum, past it, then at the maximum", () => {
    expect(raiseStage(0, 600, 1_500)).toBe("below");
    expect(raiseStage(599, 600, 1_500)).toBe("below");
    expect(raiseStage(600, 600, 1_500)).toBe("past");
    expect(raiseStage(1_500, 600, 1_500)).toBe("full");
    expect(raiseStage(2_000, 600, 1_500)).toBe("full");
  });
});

describe("<RaiseBar />", () => {
  test("below the minimum: the thick part fills toward the line, which sits far right", () => {
    const { container, progress } = bar({ value: 300 });
    expect(progress).toHaveAttribute("data-stage", "below");
    expect(progress.style.getPropertyValue("--at")).toBe(`${MINIMUM_AT.below}%`);
    expect(fills(container)).toEqual(["50%", "0%"]);
  });

  test("past it: the line moves left, the thick part is full and the slim part fills", () => {
    const { container, progress } = bar({ value: 1_050 });
    expect(progress).toHaveAttribute("data-stage", "past");
    expect(progress.style.getPropertyValue("--at")).toBe(`${MINIMUM_AT.past}%`);
    expect(fills(container)).toEqual(["100%", "50%"]);
  });

  test("past the maximum it stays full and says the maximum", () => {
    const { container, progress } = bar({ value: 2_000 });
    expect(progress).toHaveAttribute("data-stage", "full");
    expect(progress).toHaveAttribute("aria-valuenow", "1500");
    expect(fills(container)).toEqual(["100%", "100%"]);
  });

  test("muted greys both parts and the line", () => {
    const { container, progress } = bar({ value: 180, muted: true });
    expect(progress).toHaveAttribute("data-muted");
    expect(container.querySelectorAll(".bg-border-strong")).toHaveLength(2);
    expect(container.querySelector(".bg-text-disabled")).not.toBeNull();
  });

  test("a minimum tip gives the line a named hover area", () => {
    bar({ value: 300, minimumTip: "Minimum 600 MON" });
    expect(document.querySelector("[data-slot=tooltip-trigger]")).toHaveAttribute(
      "aria-label",
      "Minimum",
    );
  });
});
