import { render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import type { Seed } from "~/lib/seed";

import { ScoreTip, SeedCard } from "./seed-card";

const NOW = new Date("2026-12-05T12:00:00Z").getTime();
const HOUR = 3_600_000;
const mon = (amount: number) => BigInt(amount) * 10n ** 18n;
const at = (hours: number) => new Date(NOW + hours * HOUR).toISOString();

function seed(change: Partial<Seed> = {}): Seed {
  return {
    id: "monad-0xabc",
    name: "Lumen",
    ticker: "LUMN",
    chain: "monad",
    kind: "presale",
    stage: "open",
    address: "0xabc",
    founders: 3,
    founderHandles: ["mira", "kai", "juno"],
    committed: mon(412),
    minimum: mon(600),
    maximum: mon(1_500),
    backers: 212,
    backers24h: 48,
    createdAt: at(-70),
    opensAt: at(-58),
    closesAt: at(14.4),
    score: {
      value: 76,
      capped: false,
      losses: [{ factor: "vesting", label: "Vesting: 6 months", points: 18 }],
    },
    ...change,
  };
}

function card(change: Partial<Seed> = {}) {
  const { container } = render(() => <SeedCard seed={seed(change)} />);
  flush();
  return container;
}

describe("<SeedCard />", () => {
  beforeEach(() => vi.useFakeTimers({ now: NOW }));
  afterEach(() => vi.useRealTimers());

  test("an open seed: a link to its page, where the raise stands and time left", () => {
    const container = card();
    expect(screen.getByRole("link", { name: "Lumen" })).toHaveAttribute(
      "href",
      "/seed/monad-0xabc",
    );
    expect(container).toHaveTextContent("$LUMN · 3 founders");
    expect(container).toHaveTextContent("Live");
    expect(container).toHaveTextContent("412 MON committed");
    expect(container).toHaveTextContent("68% of min");
    expect(container).toHaveTextContent("212 backers");
    expect(container).toHaveTextContent("Ends in 14h");
    expect(screen.getByRole("progressbar", { name: "Raise" })).toHaveAttribute(
      "aria-valuetext",
      "412 MON committed, 68% of the 600 MON minimum",
    );
    expect(screen.getByRole("meter", { name: "Score" })).toHaveAttribute("aria-valuenow", "76");
  });

  test("the raise bar runs to the minimum; past it, the percent says how far", () => {
    const container = card({ committed: mon(900) });
    const bar = screen.getByRole("progressbar", { name: "Raise" });
    expect(bar).toHaveAttribute("aria-valuemax", "600");
    expect(bar).toHaveAttribute("aria-valuenow", "600");
    expect(bar).toHaveAttribute("data-complete");
    expect(container).toHaveTextContent("150% of min");
    expect(container.querySelector("[data-slot=progress-marker]")).toBeNull();
  });

  test("past the max it says so; the bar stays full", () => {
    const container = card({ committed: mon(2_050) });
    expect(container).toHaveTextContent("2,050 MON committed");
    expect(container).toHaveTextContent("Max reached");
    expect(screen.getByRole("progressbar", { name: "Raise" })).toHaveAttribute(
      "aria-valuenow",
      "600",
    );
  });

  test("upcoming: nothing committed yet, and when it opens", () => {
    const container = card({
      stage: "upcoming",
      committed: 0n,
      backers: 0,
      opensAt: at(24),
      closesAt: at(96),
    });
    expect(container).toHaveTextContent("Upcoming");
    expect(container).toHaveTextContent("0 MON committed");
    expect(container).toHaveTextContent("Not open yet");
    expect(container).toHaveTextContent("0 backers");
    expect(container).toHaveTextContent("Opens in 1d");
  });

  test("launched: what the sale kept, when, and where it trades", () => {
    const container = card({
      stage: "launched",
      committed: mon(2_960),
      maximum: mon(2_400),
      closesAt: at(-49),
      launchedAt: at(-48.5),
    });
    expect(container).toHaveTextContent("2,400 MON raised");
    expect(container).toHaveTextContent("Launched 2d ago");
    expect(container).toHaveTextContent("Trading on DEX");
  });

  test("failed: refunds are open, and a failed launch says why", () => {
    const missed = card({ stage: "missed", committed: mon(120), minimum: mon(800) });
    expect(missed).toHaveTextContent("Failed");
    expect(missed).toHaveTextContent("15% of min");
    expect(missed).toHaveTextContent("Refunds open");
    const refunding = card({ stage: "refunding", committed: mon(1_200), minimum: mon(1_000) });
    expect(refunding).toHaveTextContent("Launch failed");
    expect(refunding).not.toHaveTextContent("% of min");
  });

  test("a closed window says so once its time is up", () => {
    const container = card({ closesAt: at(0.5) });
    expect(container).toHaveTextContent("Ends in 30m");
    vi.advanceTimersByTime(HOUR);
    flush();
    expect(container).toHaveTextContent("Closing");
    expect(container).not.toHaveTextContent("Ends in");
  });
});

describe("<ScoreTip />", () => {
  test("the level and number, then the three terms that cost the most", () => {
    render(() => (
      <ScoreTip
        score={{
          value: 31,
          capped: true,
          losses: [
            { factor: "vesting", label: "No founder-token vesting", points: 35 },
            { factor: "founderMonRelease", label: "Founder MON: 100% at launch", points: 25 },
            { factor: "founderBuying", label: "No declared founder buying", points: 5 },
            { factor: "monSplit", label: "MON split: 50% to the pool", points: 4 },
          ],
        }}
      />
    ));
    expect(screen.getByText("31 / 100").parentElement).toHaveTextContent("Weak · 31 / 100");
    const rows = screen.getAllByRole("listitem").map((row) => row.textContent);
    expect(rows).toEqual([
      "−35No founder-token vesting",
      "−25Founder MON: 100% at launch",
      "−5No declared founder buying",
    ]);
    expect(screen.getByText(/Capped at Weak/)).toBeInTheDocument();
    expect(screen.getByText("All factors on the seed page")).toBeInTheDocument();
  });

  test("full points on every factor", () => {
    render(() => <ScoreTip score={{ value: 100, capped: false, losses: [] }} />);
    expect(screen.getByText("Full points on every factor")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });
});
