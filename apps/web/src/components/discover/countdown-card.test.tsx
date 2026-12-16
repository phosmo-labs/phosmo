import { render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { CountdownCard } from "./countdown-card";
import { NOW, testCountdown } from "./test-token";

describe("<CountdownCard />", () => {
  beforeEach(() => vi.useFakeTimers({ now: NOW }));
  afterEach(() => vi.useRealTimers());

  test("the time left as a clock, the score so far, what is committed and by how many", () => {
    const { container } = render(() => <CountdownCard token={testCountdown()} />);
    flush();
    expect(screen.getByRole("link", { name: /^Tidepool/ })).toHaveTextContent("Tidepool$TIDE");
    const time = container.querySelector("time");
    expect(time).toHaveTextContent("12:41");
    expect(time).toHaveTextContent("12 minutes, 41 seconds left");
    expect(container).toHaveTextContent("Score 74 of 100, Fair");
    expect(container).toHaveTextContent("so far");
    expect(screen.getByRole("link", { name: /^Score ?74 ?of 100, Fair$/ })).toHaveAttribute(
      "href",
      "/score",
    );
    expect(container).toHaveTextContent("4,820 MON");
    expect(container).toHaveTextContent("Committed by 38");
  });

  test("the bar fills with the time gone, left to right", () => {
    const { container } = render(() => <CountdownCard token={testCountdown()} />);
    flush();
    const fill = container.querySelector<HTMLElement>("[aria-hidden=true] > div");
    const scale = () => Number(/scaleX\((.+)\)/.exec(fill?.style.transform ?? "")?.[1]);
    // 30 minutes, 12:41 left: 17:19 gone.
    const gone = (17 * 60 + 19) / (30 * 60);
    expect(scale()).toBeCloseTo(gone, 5);
    vi.advanceTimersByTime(60_000);
    flush();
    expect(scale()).toBeCloseTo(gone + 60 / (30 * 60), 5);
  });
});
