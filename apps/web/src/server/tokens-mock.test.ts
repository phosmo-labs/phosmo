import { describe, expect, test } from "vite-plus/test";

import {
  foundersLocked,
  STRONG_SCORE,
  type Token,
  type TokenFilter,
  type TokenSortKey,
} from "~/lib/token";

import { launchingSoon, listTokens, matchesSearch, topTokens } from "./tokens-mock";

const NOW = Date.parse("2026-12-14T12:00:00Z");

const filter: TokenFilter = { chip: "trending", q: "" };

const list = (change: Partial<TokenFilter> = {}, limit = 24) =>
  listTokens({ ...filter, ...change }, limit, NOW);
const names = (change: Partial<TokenFilter> = {}) => list(change).tokens.map((token) => token.name);

describe("listTokens", () => {
  test("Trending: a page out of every token, most new holders first", () => {
    const page = list({}, 5);
    expect(page.total).toBe(15);
    expect(page.tokens).toHaveLength(5);
    const holders = list().tokens.map((token) => token.holders24h);
    expect(holders).toEqual(holders.toSorted((a, b) => b - a));
  });

  test("New lists every token, latest launch first", () => {
    const launched = list({ chip: "new" }).tokens.map((token) => token.launchedAt);
    expect(launched).toHaveLength(15);
    expect(launched).toEqual(launched.toSorted().toReversed());
  });

  test("Top lists every token, largest market cap first", () => {
    const caps = list({ chip: "top" }).tokens.map((token) => token.marketCap);
    expect(caps).toHaveLength(15);
    expect(caps).toEqual(caps.toSorted((a, b) => (b > a ? 1 : b < a ? -1 : 0)));
  });

  test("Strong score keeps the strong band, highest first; Founders locked keeps tokens whose every founder locked", () => {
    const strong = list({ chip: "strong" }).tokens;
    expect(strong.map((token) => token.name).toSorted()).toEqual([
      "Fernling",
      "Glowworm",
      "Hoot",
      "Inkwell",
    ]);
    for (const token of strong) expect(token.score).toBeGreaterThanOrEqual(STRONG_SCORE);
    const scores = strong.map((token) => token.score);
    expect(scores).toEqual(scores.toSorted((a, b) => b - a));
    const locked = list({ chip: "locked" }).tokens;
    expect(locked.length).toBeGreaterThan(0);
    expect(locked.length).toBeLessThan(15);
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

  // Each column as a number, larger meaning more (for Age, older).
  const figures = {
    score: (token) => token.score,
    mcap: (token) => Number(token.marketCap),
    change1h: (token) => token.change1h,
    change24h: (token) => token.change24h,
    volume: (token) => Number(token.volume24h),
    holders: (token) => token.holders,
    new: (token) => token.holders24h,
    age: (token) => NOW - Date.parse(token.launchedAt),
  } satisfies Record<TokenSortKey, (token: Token) => number>;

  test.each(Object.keys(figures) as TokenSortKey[])(
    "the table sorts every match by %s, both ways",
    (key) => {
      const figure = figures[key];
      const desc = list({ sort: { key, dir: "desc" } }).tokens.map(figure);
      expect(desc).toHaveLength(15);
      expect(desc).toEqual(desc.toSorted((a, b) => b - a));
      const asc = list({ sort: { key, dir: "asc" } }).tokens.map(figure);
      expect(asc).toEqual(asc.toSorted((a, b) => a - b));
    },
  );

  test("a sort reorders the chip's list without changing which tokens it keeps", () => {
    const strong = list({ chip: "strong", sort: { key: "age", dir: "asc" } }).tokens;
    expect(strong.map((token) => token.name)).toEqual(["Hoot", "Inkwell", "Glowworm", "Fernling"]);
    // The page is cut after sorting, so a sort can bring in tokens Trending's page left out.
    const smallest = listTokens({ ...filter, sort: { key: "mcap", dir: "asc" } }, 3, NOW);
    expect(smallest.tokens.map((token) => token.name)).toEqual(["Soot", "Chalk", "Comet Pals"]);
    expect(smallest.total).toBe(15);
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
