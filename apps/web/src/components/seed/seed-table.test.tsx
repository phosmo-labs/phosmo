import { render, screen, within } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { SeedRows, SeedTable } from "./seed-table";
import { at, mon, NOW, testSeed } from "./test-seed";

const seeds = [
  testSeed(),
  testSeed({
    id: "monad-0xdef",
    name: "Nova Pals",
    ticker: "NOVA",
    stage: "upcoming",
    committed: 0n,
    minimum: mon(500),
    backers: 0,
    backers24h: 0,
    opensAt: at(23),
  }),
  testSeed({
    id: "monad-0x123",
    name: "Cinder",
    ticker: "CNDR",
    stage: "missed",
    committed: mon(180),
    minimum: mon(500),
    backers24h: 0,
  }),
];

describe("<SeedTable />", () => {
  beforeEach(() => vi.useFakeTimers({ now: NOW }));
  afterEach(() => vi.useRealTimers());

  test("a row per seed, each one link, under the sorted column", () => {
    render(() => <SeedTable seeds={seeds} sort="backers24h" />);
    flush();
    const [head, ...rows] = screen.getAllByRole("row");
    expect(within(head!).getByRole("columnheader", { name: "New (24h)" })).toHaveAttribute(
      "aria-sort",
      "descending",
    );
    expect(rows).toHaveLength(3);
    const [open, upcoming, failed] = rows;
    expect(within(open!).getByRole("link")).toHaveAttribute("href", "/seed/monad-0xabc");
    expect(open).toHaveTextContent("68%");
    expect(open).toHaveTextContent("412 MON");
    expect(open).toHaveTextContent("+48");
    expect(open).toHaveTextContent("14 hours left");
    expect(upcoming).toHaveTextContent("Not open");
    expect(upcoming).toHaveTextContent("500 min");
    expect(upcoming).toHaveTextContent("Opens in 23h23 hours");
    expect(failed).toHaveTextContent("36%");
    expect(failed).toHaveTextContent("Refunds open");
  });
});

describe("<SeedRows />", () => {
  beforeEach(() => vi.useFakeTimers({ now: NOW }));
  afterEach(() => vi.useRealTimers());

  test("the phone's rows: name, score, percent and where it stands in time", () => {
    render(() => <SeedRows seeds={seeds} />);
    flush();
    const [open, upcoming, failed] = screen.getAllByRole("listitem");
    expect(open).toHaveTextContent("Lumen$LUMNScore 71 of 100, Fair");
    expect(open).toHaveTextContent("68%14h14 hours left");
    expect(upcoming).toHaveTextContent("Not openOpens in 23h23 hours");
    expect(failed).toHaveTextContent("36%Refunds open");
    expect(screen.getAllByRole("link")).toHaveLength(3);
  });
});
