import { fireEvent, render, screen, within } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { NOW, spoken } from "~/components/discover/test-token";

import { type ActivityFilter, ActivityList, ActivityTable } from "./activity-list";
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
  test("each entry says who, what, for how much and when", () => {
    show("all");
    expect(lines()).toEqual([
      "sol.ethBought 41,200 FERN9.50 MON2 minutes ago",
      "0xbbbb…bbbbSold 120,000 FERN27.80 MON5 minutes ago",
      "mossy.ethClaimed fees92.00 MON31 minutes ago",
    ]);
  });

  test("Trades leaves out the claims; Founders keeps what the founders did", () => {
    const { unmount } = show("trades");
    expect(lines()).toHaveLength(2);
    unmount();
    show("founders");
    expect(lines()).toEqual([expect.stringMatching(/^mossy\.ethClaimed/)]);
  });

  test("a filter with no matches says what it would show", () => {
    show("founders", testDetails({ activity: buys(2) }));
    expect(screen.getByText("No founder activity yet")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  test("six rows, then the rest on request, and back", () => {
    show("all", testDetails({ activity: buys(8) }));
    expect(lines()).toHaveLength(6);
    const more = screen.getByRole("button", { name: "Show more activity" });
    expect(more).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(more);
    flush();
    expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(8);
    expect(screen.getByRole("button", { name: "Show less activity" })).toBe(more);
  });
});

describe("<ActivityTable />", () => {
  test("a column for each part, the founders marked", () => {
    render(() => <ActivityTable token={testDetails()} filter="all" />);
    const [head, ...body] = screen
      .getAllByRole("row")
      .map((row) => [...(row as HTMLTableRowElement).cells].map((cell) => spoken(cell)));
    expect(head).toEqual(["Wallet", "Action", "Tokens", "MON", "Time"]);
    expect(body).toEqual([
      ["sol.eth", "Bought", "41,200", "9.50", "2 minutes ago"],
      ["0xbbbb…bbbb", "Sold", "120,000", "27.80", "5 minutes ago"],
      ["mossy.ethFounder", "Claimed fees", "–", "92.00", "31 minutes ago"],
    ]);
  });
});
