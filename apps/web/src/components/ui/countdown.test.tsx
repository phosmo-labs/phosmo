import { render } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { Countdown } from "./countdown";

describe("<Countdown />", () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date("2026-12-05T12:00:00Z") }));
  afterEach(() => vi.useRealTimers());

  test("shows the two largest units, spelled out for screen readers, then Ended", () => {
    const { container } = render(() => <Countdown to="2026-12-05T12:01:05Z" />);
    flush();
    const time = container.querySelector("time");
    expect(time).toHaveAttribute("datetime", "2026-12-05T12:01:05.000Z");
    expect(time).toHaveTextContent("1m 5s");
    expect(time).toHaveTextContent("1 minute, 5 seconds");
    vi.advanceTimersByTime(65_000);
    flush();
    expect(time).toHaveTextContent("Ended");
  });

  test("keeps only the largest unit in a list", () => {
    const { container } = render(() => <Countdown to="2026-12-06T02:22:00Z" units={1} />);
    flush();
    const time = container.querySelector("time");
    expect(time).toHaveTextContent("14h");
    expect(time).not.toHaveTextContent("22m");
    expect(time).toHaveTextContent("14 hours");
  });

  test("a prefix reads before the time and goes with it", () => {
    const { container } = render(() => (
      <Countdown to="2026-12-05T14:00:00Z" units={1} prefix="Ends in " ended="Closed" />
    ));
    flush();
    const time = container.querySelector("time");
    expect(time).toHaveTextContent("Ends in 2h");
    vi.advanceTimersByTime(2 * 3_600_000);
    flush();
    expect(time?.textContent).toBe("Closed");
  });

  test("a clock for a short countdown, spelled out for screen readers", () => {
    const { container } = render(() => <Countdown to="2026-12-05T12:12:41Z" clock />);
    flush();
    const time = container.querySelector("time");
    expect(time).toHaveTextContent("12:41");
    expect(time).toHaveTextContent("12 minutes, 41 seconds");
    vi.advanceTimersByTime(1_000);
    flush();
    expect(time).toHaveTextContent("12:40");
  });

  test("a clock over an hour still ticks each second", () => {
    const { container } = render(() => <Countdown to="2026-12-05T14:47:10Z" clock />);
    flush();
    const time = container.querySelector("time");
    expect(time).toHaveTextContent("2:47:10");
    vi.advanceTimersByTime(1_000);
    flush();
    expect(time).toHaveTextContent("2:47:09");
  });

  test("a suffix reads after the time; the last hour is marked soon", () => {
    const { container } = render(() => (
      <Countdown to="2026-12-05T13:30:00Z" units={1} suffix=" left" ended="Closing" />
    ));
    flush();
    const time = container.querySelector("time");
    expect(time).toHaveTextContent("1h1 hour left");
    expect(time).not.toHaveAttribute("data-soon");
    vi.advanceTimersByTime(45 * 60_000);
    flush();
    expect(time).toHaveTextContent("45m45 minutes left");
    expect(time).toHaveAttribute("data-soon");
    vi.advanceTimersByTime(45 * 60_000);
    flush();
    expect(time?.textContent).toBe("Closing");
    expect(time).not.toHaveAttribute("data-soon");
  });
});
