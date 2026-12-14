import { describe, expect, test } from "vite-plus/test";

import { foundersLocked, STRONG_SCORE, type TokenFilter } from "~/lib/token";

import { launchingSoon, listTokens, matchesSearch, topTokens } from "./tokens-mock";

const NOW = Date.parse("2026-12-14T12:00:00Z");
const DAY = 86_400_000;

const filter: TokenFilter = { chip: "all", sort: "holders24h", q: "" };

const list = (change: Partial<TokenFilter> = {}, limit = 24) =>
  listTokens({ ...filter, ...change }, limit, NOW);
const names = (change: Partial<TokenFilter> = {}) => list(change).tokens.map((token) => token.name);

describe("listTokens", () => {
  test("a page out of every match, most new holders first", () => {
    const page = list({}, 5);
    expect(page.total).toBe(12);
    expect(page.tokens).toHaveLength(5);
    const holders = list().tokens.map((token) => token.holders24h);
    expect(holders).toEqual(holders.toSorted((a, b) => b - a));
  });

  test("Newest sorts by launch, latest first", () => {
    const launched = list({ sort: "newest" }).tokens.map((token) => token.launchedAt);
    expect(launched).toEqual(launched.toSorted().toReversed());
  });

  test("Today keeps the last 24 hours", () => {
    const today = list({ chip: "today" }).tokens;
    expect(today.length).toBeGreaterThan(0);
    for (const token of today) expect(NOW - Date.parse(token.launchedAt)).toBeLessThan(DAY);
    expect(today.map((token) => token.name)).not.toContain("Fernling");
  });

  test("Strong score keeps the strong band; Founders locked keeps tokens whose every founder locked", () => {
    const strong = list({ chip: "strong" }).tokens;
    expect(strong.map((token) => token.name).toSorted()).toEqual([
      "Fernling",
      "Glowworm",
      "Hoot",
      "Inkwell",
    ]);
    for (const token of strong) expect(token.score).toBeGreaterThanOrEqual(STRONG_SCORE);
    const locked = list({ chip: "locked" }).tokens;
    expect(locked.length).toBeGreaterThan(0);
    expect(locked.length).toBeLessThan(12);
    for (const token of locked) expect(foundersLocked(token)).toBe(true);
  });

  test("search reads names, tickers and founder names; $ and @ narrow it", () => {
    expect(names({ q: "fern" })).toEqual(["Fernling"]);
    expect(names({ q: "mossy" })).toEqual(["Fernling"]);
    expect(names({ q: "$ink" })).toEqual(["Inkwell"]);
    expect(names({ q: "@barn" })).toEqual(["Hoot"]);
    expect(names({ q: "@hoot" })).toEqual([]);
    expect(names({ q: "nothing like it" })).toEqual([]);
  });

  test("a blank search, or a bare $ or @, matches everything", () => {
    const [token] = list().tokens;
    for (const q of ["", "  ", "$", "@"]) expect(matchesSearch(token, q)).toBe(true);
  });
});

describe("topTokens", () => {
  test("eight at most, most traded first", () => {
    const top = topTokens(NOW);
    expect(top).toHaveLength(8);
    expect(top[0].name).toBe("Fernling");
    const volumes = top.map((token) => token.volume24h);
    expect(volumes).toEqual(volumes.toSorted((a, b) => (b > a ? 1 : b < a ? -1 : 0)));
  });
});

describe("launchingSoon", () => {
  test("still counting down, launching soonest first", () => {
    const soon = launchingSoon(NOW);
    expect(soon).toHaveLength(5);
    const launches = soon.map((token) => token.launchesAt);
    expect(launches).toEqual(launches.toSorted());
    for (const token of soon) {
      expect(Date.parse(token.startsAt)).toBeLessThan(NOW);
      expect(Date.parse(token.launchesAt)).toBeGreaterThan(NOW);
    }
  });
});
