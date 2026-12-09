import { render } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { TimeAgo } from "./time-ago";

describe("<TimeAgo />", () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date("2026-12-05T12:00:00Z") }));
  afterEach(() => vi.useRealTimers());

  test("shows the largest unit, spelled out for screen readers, and ticks", () => {
    const { container } = render(() => <TimeAgo from="2026-12-05T11:58:30Z" />);
    flush();
    const time = container.querySelector("time");
    expect(time).toHaveAttribute("datetime", "2026-12-05T11:58:30.000Z");
    expect(time).toHaveTextContent("1m ago");
    expect(time).toHaveTextContent("1 minute ago");
    vi.advanceTimersByTime(60_000);
    flush();
    expect(time).toHaveTextContent("2m ago");
  });
});
