import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, describe, expect, test, vi } from "vite-plus/test";

import { NOW } from "~/components/discover/test-token";
import { formatTime } from "~/lib/format";

import { AuctionChart } from "./auction-chart";
import { testCountdownDetails } from "./test-details";

afterEach(() => {
  vi.restoreAllMocks();
});

const token = testCountdownDetails();
const from = Date.parse(token.startsAt);
const to = Date.parse(token.launchesAt);
const now = NOW.getTime();

/** The chart in a plot 1,000 pixels wide, which jsdom doesn't lay out. */
const chart = () => {
  const { container } = render(() => <AuctionChart token={token} now={now} />);
  const plot = container.querySelector<HTMLElement>("[data-slot=auction-plot]");
  if (!plot) throw new Error("no plot");
  vi.spyOn(plot, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 1_000, 160));
  const moveTo = (moment: number) => {
    fireEvent.pointerMove(plot, { clientX: ((moment - from) / (to - from)) * 1_000 });
    flush();
  };
  return { plot, moveTo };
};
const price = (cap: number) => `${(cap / 1e9).toFixed(10).replace(/0+$/, "")} MON`;

describe("<AuctionChart />", () => {
  test("the pointer reads the price at that moment, and leaves the price now in peace after", () => {
    const { plot, moveTo } = chart();
    const [at, cap] = token.steps[1];
    // Between two steps the price is the last one's.
    const between = (at + token.steps[2][0]) / 2;
    expect(screen.queryByText(price(cap))).not.toBeInTheDocument();
    moveTo(between);
    expect(screen.getByText(price(cap))).toBeInTheDocument();
    expect(screen.getByText(formatTime(between))).toBeInTheDocument();
    fireEvent.pointerLeave(plot);
    flush();
    expect(screen.queryByText(price(cap))).not.toBeInTheDocument();
  });

  test("there is nothing to read in the time left", () => {
    const { moveTo } = chart();
    const [, last] = token.steps[token.steps.length - 1];
    moveTo(now);
    expect(screen.getByText(price(last))).toBeInTheDocument();
    moveTo((now + to) / 2);
    expect(screen.queryByText(price(last))).not.toBeInTheDocument();
  });

  test("the arrow keys go through the prices it reached", () => {
    chart();
    const slider = screen.getByRole("slider", { name: "Auction price over time" });
    const [at, cap] = token.steps[0];
    fireEvent.focus(slider);
    fireEvent.input(slider, { target: { value: "0" } });
    flush();
    expect(slider).toHaveAttribute("aria-valuetext", `${price(cap)}, ${formatTime(at)}`);
    expect(screen.getByText(price(cap))).toBeInTheDocument();
    fireEvent.blur(slider);
    flush();
    expect(screen.queryByText(price(cap))).not.toBeInTheDocument();
  });
});
