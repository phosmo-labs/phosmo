import { fireEvent, render, screen, within } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { NOW, spoken } from "~/components/discover/test-token";

import { type ActivityFilter, ActivityList } from "./activity-list";
import { buys, testDetails } from "./test-details";

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
});
afterEach(() => {
  vi.useRealTimers();
});

const show = (filter: ActivityFilter, token = testDetails()) =>
  render(() => <ActivityList token={token} filter={filter} />);
const lines = () => screen.getAllByRole("listitem").map((item) => spoken(item));

describe("<ActivityList />", () => {
  test("each entry is a sentence: who, what, for how much and when", () => {
    show("all");
    expect(lines()).toEqual([
      "sol.eth bought 41,200 FERN for 9.5 MON2 minutes ago",
      "0xbbbb…bbbb sold 120,000 FERN for 27.8 MON5 minutes ago",
      "mossy.eth claimed 92 MON of trading fees31 minutes ago",
    ]);
  });

  test("Trades leaves out the claims; Founders keeps what the founders did", () => {
    const { unmount } = show("trades");
    expect(lines()).toHaveLength(2);
    unmount();
    show("founders");
    expect(lines()).toEqual([expect.stringMatching(/^mossy\.eth claimed/)]);
  });

  test("a filter with no matches says what it would show", () => {
    show("founders", testDetails({ activity: buys(2) }));
    expect(screen.getByText("No founder activity yet")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  test("five rows, then the rest on request, and back", () => {
    show("all", testDetails({ activity: buys(8) }));
    expect(lines()).toHaveLength(5);
    const more = screen.getByRole("button", { name: "Show more activity" });
    expect(more).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(more);
    flush();
    expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(8);
    expect(screen.getByRole("button", { name: "Show less activity" })).toBe(more);
  });
});
