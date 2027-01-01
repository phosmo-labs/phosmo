import { render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { AuctionCard } from "./auction-card";
import { NOW, testAuction } from "./test-token";

describe("<AuctionCard />", () => {
  beforeEach(() => vi.useFakeTimers({ now: NOW }));
  afterEach(() => vi.useRealTimers());

  test("the time left as a clock, the score so far, the bids and by how many", () => {
    const { container } = render(() => <AuctionCard token={testAuction()} />);
    flush();
    expect(screen.getByRole("link", { name: /^Tidepool/ })).toHaveTextContent("Tidepool$TIDE");
    const time = container.querySelector("time");
    expect(time).toHaveTextContent("12:41");
    expect(time).toHaveTextContent("12 minutes, 41 seconds left");
    expect(container).toHaveTextContent("Score 74 of 100, Fair");
    expect(container).toHaveTextContent("so far");
    expect(screen.getByRole("button", { name: /^Score ?74 ?of 100, Fair$/ })).toBeVisible();
    expect(container).toHaveTextContent("Bids 4,820 MON");
    expect(container).toHaveTextContent("Bidders: 38");
  });

  test("a total from ten thousand on is short, whatever the pair, to leave the clock its room", () => {
    const bids = (whole: bigint, pair: "MON" | "USDC") =>
      testAuction({ pair, bids: whole * 10n ** (pair === "MON" ? 18n : 6n) });
    const { container } = render(() => (
      <>
        <AuctionCard token={bids(9_999n, "MON")} />
        <AuctionCard token={bids(128_650n, "MON")} />
        <AuctionCard token={bids(9_999n, "USDC")} />
        <AuctionCard token={bids(10_000n, "USDC")} />
      </>
    ));
    flush();
    const totals = [...container.querySelectorAll("article p")].map(
      (line) => /Bids (.+?)Bidders/.exec(line.textContent ?? "")?.[1],
    );
    expect(totals).toEqual(["9,999 MON", "128K MON", "9,999 USDC", "10K USDC"]);
  });

  test("a name that isn't its own says so, as on a launched token in a search", () => {
    const similar = { name: "Tide Pool", chain: "monad", address: `0x${"4".repeat(40)}` } as const;
    render(() => (
      <>
        <AuctionCard token={testAuction({ similar })} />
        <AuctionCard token={testAuction({ known: { label: "Bitcoin", shares: "ticker" } })} />
        <AuctionCard token={testAuction()} />
      </>
    ));
    flush();
    expect(screen.getAllByRole("button", { name: /similar name|This isn't/ })).toHaveLength(2);
    expect(screen.getByRole("button", { name: "This isn't Bitcoin" })).toBeVisible();
  });

  test("the bar fills with the time gone, left to right", () => {
    const { container } = render(() => <AuctionCard token={testAuction()} />);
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
