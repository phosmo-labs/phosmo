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
});
