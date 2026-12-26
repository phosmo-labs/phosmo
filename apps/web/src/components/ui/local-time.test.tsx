import { render } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { expect, test } from "vite-plus/test";

import { formatTime } from "~/lib/format";

import { LocalTime } from "./local-time";

test("the time of day in the reader's zone, with the full date as its tip", () => {
  const at = new Date("2026-12-05T14:32:20Z");
  const { container } = render(() => <LocalTime at={at} />);
  flush();
  const time = container.querySelector("time");
  expect(time).toHaveAttribute("datetime", "2026-12-05T14:32:20.000Z");
  expect(time?.textContent).toBe(formatTime(at));
  expect(time?.textContent).toMatch(/^\d\d:\d\d$/);
  expect(time?.title).toContain("2026");
});
