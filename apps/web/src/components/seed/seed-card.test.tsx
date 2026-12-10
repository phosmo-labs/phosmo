import { cleanup, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import type { Seed, SeedSort } from "~/lib/seed";

import { ScoreTip, SeedCard } from "./seed-card";
import { at, HOUR, mon, NOW, testSeed } from "./test-seed";

function card(change: Partial<Seed> = {}, sort?: SeedSort) {
  const { container } = render(() => <SeedCard seed={testSeed(change)} sort={sort} />);
  flush();
  return container;
}

const bar = () => screen.getByRole("progressbar", { name: "Raise" });

describe("<SeedCard />", () => {
  beforeEach(() => vi.useFakeTimers({ now: NOW }));
  afterEach(() => vi.useRealTimers());

  test("an open seed: one link to its page, the raise, the score and the backers", () => {
    const container = card();
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/seed/monad-0xabc");
    expect(link).toHaveTextContent("Lumen$LUMN");
    expect(container).toHaveTextContent("14 hours left");
    expect(container).toHaveTextContent("68% of 600 MON");
    expect(container).toHaveTextContent("Backers: 212+48 in the last 24 hours");
    expect(container).toHaveTextContent("Score 71 of 100, Fair");
    expect(bar()).toHaveAttribute(
      "aria-valuetext",
      "412 MON committed, 68% of the 600 MON minimum",
    );
    expect(bar()).toHaveAttribute("data-stage", "below");
  });

  test("without a cover, the placeholder writes the ticker", () => {
    const container = card();
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("[aria-hidden=true] > span")?.textContent).toBe("LUMN");
    cleanup();
    card({ cover: "/mock-seeds/lumen.jpg", icon: "/mock-seeds/lumen.jpg" });
    expect(document.querySelectorAll("img[src='/mock-seeds/lumen.jpg']")).toHaveLength(2);
  });

  test("past the minimum the bar turns, and at the maximum it is full", () => {
    const past = card({ committed: mon(840) });
    expect(bar()).toHaveAttribute("data-stage", "past");
    expect(past).toHaveTextContent("140% of 600 MON");
    cleanup();
    card({ committed: mon(1_500) });
    expect(bar()).toHaveAttribute("data-stage", "full");
    expect(bar()).toHaveAttribute("aria-valuenow", "1500");
  });

  test("Newest shows when it was created in place of the backers", () => {
    const container = card({}, "newest");
    expect(container).toHaveTextContent("Created 2d ago");
    expect(container).not.toHaveTextContent("Backers:");
  });

  test("upcoming: not open yet, its minimum, and when it opens", () => {
    const container = card({
      stage: "upcoming",
      committed: 0n,
      backers: 0,
      backers24h: 0,
      opensAt: at(23),
      closesAt: at(96),
    });
    expect(container).toHaveTextContent("Opens in 23h23 hours");
    expect(container).toHaveTextContent("Not open yet");
    expect(container).toHaveTextContent("600 MON min");
    expect(bar()).toHaveAttribute("aria-valuetext", "Not open yet, 600 MON minimum");
  });

  test("launched: what the sale kept and when", () => {
    const container = card({
      stage: "launched",
      committed: mon(2_960),
      maximum: mon(2_400),
      closesAt: at(-49),
      launchedAt: at(-48.5),
    });
    expect(container).toHaveTextContent("Launched 2d ago");
    expect(container).toHaveTextContent("2,400 MON raised");
  });

  test("failed: washed out, greyed, refunded", () => {
    const container = card({ stage: "missed", committed: mon(180), minimum: mon(500) });
    expect(container).toHaveTextContent("Failed");
    expect(container).toHaveTextContent("36% of 500 MON");
    expect(container).toHaveTextContent("Refunded");
    expect(bar()).toHaveAttribute("data-muted");
    expect(container.querySelector(".saturate-40")).not.toBeNull();
  });

  test("the chip says Closing once the window's time is up", () => {
    const container = card({ closesAt: at(0.5) });
    expect(container).toHaveTextContent("30 minutes left");
    vi.advanceTimersByTime(HOUR);
    flush();
    expect(container).toHaveTextContent("Closing");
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
    expect(screen.getByText("Every factor is on the seed page.")).toBeInTheDocument();
  });

  test("full points on every factor", () => {
    render(() => <ScoreTip score={{ value: 100, capped: false, losses: [] }} />);
    expect(screen.getByText("Full points on every factor.")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });
});
