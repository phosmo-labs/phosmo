import { describe, expect, test } from "vite-plus/test";

import { averageCap } from "~/lib/bid";
import { scoreFrom, supportPoints } from "~/lib/score-factors";
import {
  auctionMinutes,
  foundersLocked,
  pairDecimals,
  PHOSMO_FEE,
  phosmoFee,
  type ScoredToken,
  STRONG_SCORE,
  type Token,
  type TokenFilter,
  tokenFromParams,
  type TokenSortKey,
} from "~/lib/token";

import {
  auctionDetails,
  countNamed,
  listedAuctions,
  openAuctions,
  listTokens,
  matchesSearch,
  missedDetails,
  tokenChart,
  tokenDetails,
  topTokens,
  walletBalances,
  walletBid,
} from "./tokens-mock";

const NOW = Date.parse("2026-12-14T12:00:00Z");

/** Every launched one. */
/** Those Discover lists: two more have a well-known name or ticker. */
const TOKENS = 22;

/** A page's points added up, before any cap. */
const pointsOf = (token: ScoredToken) =>
  token.factors.reduce((sum, factor) => sum + factor.points, token.bonus ?? 0);

const filter: TokenFilter = { chip: "trending", launch: "all", q: "" };

const list = (change: Partial<TokenFilter> = {}, limit = 24) =>
  listTokens({ ...filter, ...change }, limit, NOW);
const names = (change: Partial<TokenFilter> = {}) => list(change).tokens.map((token) => token.name);

describe("listTokens", () => {
  test("Trending: a page out of every token, most new holders first", () => {
    const page = list({}, 5);
    expect(page.total).toBe(TOKENS);
    expect(page.tokens).toHaveLength(5);
    const holders = list().tokens.map((token) => token.holders24h);
    expect(holders).toEqual(holders.toSorted((a, b) => b - a));
  });

  test("New lists every token, latest launch first", () => {
    const launched = list({ chip: "new" }).tokens.map((token) => token.launchedAt);
    expect(launched).toHaveLength(TOKENS);
    expect(launched).toEqual(launched.toSorted().toReversed());
  });

  test("Top lists every token, largest market cap first", () => {
    const caps = list({ chip: "top" }).tokens.map((token) => token.marketCap);
    expect(caps).toHaveLength(TOKENS);
    expect(caps).toEqual(caps.toSorted((a, b) => (b > a ? 1 : b < a ? -1 : 0)));
  });

  test("Strong score keeps the strong band, highest first; Founders locked keeps tokens whose every founder locked", () => {
    const strong = list({ chip: "strong" }).tokens;
    expect(strong.map((token) => token.name).toSorted()).toEqual([
      "Basalt",
      "Fernling",
      "Glowworm",
      "Hoot",
      "Inkwell",
      "Mustard",
    ]);
    // Both kinds of launch can get there.
    expect(new Set(strong.map((token) => token.launch))).toEqual(new Set(["instant", "auction"]));
    for (const token of strong) expect(token.score).toBeGreaterThanOrEqual(STRONG_SCORE);
    const scores = strong.map((token) => token.score);
    expect(scores).toEqual(scores.toSorted((a, b) => b - a));
    const locked = list({ chip: "locked" }).tokens;
    expect(locked.length).toBeGreaterThan(0);
    expect(locked.length).toBeLessThan(TOKENS);
    for (const token of locked) expect(foundersLocked(token)).toBe(true);
  });

  test("the launch type narrows a chip's list and keeps its order", () => {
    const strong = names({ chip: "strong" });
    const instant = names({ chip: "strong", launch: "instant" });
    const auction = names({ chip: "strong", launch: "auction" });
    expect(instant).toEqual(["Mustard", "Basalt"]);
    expect(auction).toEqual(strong.filter((name) => !instant.includes(name)));
    expect(list({ launch: "instant" }).total + list({ launch: "auction" }).total).toBe(TOKENS);
    expect(names({ launch: "instant", q: "mossy" })).toEqual([]);
  });

  test("search reads names, tickers and founder names; $ and @ narrow it", () => {
    expect(names({ q: "seag" })).toEqual(["Seagrass"]);
    expect(names({ q: "mossy" })).toEqual(["Fernling"]);
    expect(names({ q: "$ink" })).toEqual(["Inkwell"]);
    expect(names({ q: "@barn" })).toEqual(["Hoot"]);
    expect(names({ q: "@hoot" })).toEqual([]);
    expect(names({ q: "nothing like it" })).toEqual([]);
  });

  test.each(["Fernling", "fern ling", "Fërn-Ling"])(
    "a search for %s finds every token of that name, however it is written",
    (q) => {
      expect(names({ q })).toEqual(["Fernling", "Fern Ling", "FERNLING"]);
    },
  );

  test("a search finds a name that only looks like the typed one", () => {
    expect(names({ q: "FernIing" })).toEqual(["Fernling"]);
    expect(names({ q: "$H0OT" })).toEqual(["Hoot", "H00t"]);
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
      expect(desc).toHaveLength(TOKENS);
      expect(desc).toEqual(desc.toSorted((a, b) => b - a));
      const asc = list({ sort: { key, dir: "asc" } }).tokens.map(figure);
      expect(asc).toEqual(asc.toSorted((a, b) => a - b));
    },
  );

  test("a sort reorders the chip's list without changing which tokens it keeps", () => {
    const strong = list({ chip: "strong", sort: { key: "age", dir: "asc" } }).tokens;
    expect(strong.map((token) => token.name)).toEqual([
      "Basalt",
      "Hoot",
      "Mustard",
      "Inkwell",
      "Glowworm",
      "Fernling",
    ]);
    // The page is cut after sorting, so a sort can bring in tokens Trending's page left out.
    const smallest = listTokens({ ...filter, sort: { key: "mcap", dir: "asc" } }, 3, NOW);
    expect(smallest.tokens.map((token) => token.name)).toEqual(["Soot", "H00t", "Glow Worm"]);
    expect(smallest.total).toBe(TOKENS);
  });

  test("a blank search, or a bare $ or @, matches everything", () => {
    const [token] = list().tokens;
    for (const q of ["", "  ", "$", "@"]) expect(matchesSearch(token, q)).toBe(true);
  });
});

describe("well-known names", () => {
  test("no list on Discover has them, whatever the chip", () => {
    for (const chip of ["trending", "new", "top", "strong", "locked"] as const) {
      expect(list({ chip }).tokens.filter((token) => token.known)).toEqual([]);
    }
    expect(topTokens(NOW, 99).filter((token) => token.known)).toEqual([]);
    expect(listedAuctions(NOW).every((token) => !auctionDetails(token.id, NOW)?.known)).toBe(true);
    // Neither does an empty search.
    expect(names({ q: " $ " })).not.toContain("USD Coin");
  });

  test("a search finds them, and says what they aren't", () => {
    const [coin] = list({ q: "usdc" }).tokens;
    expect(coin).toMatchObject({
      name: "USD Coin",
      known: { label: "Circle's USDC", shares: "name and ticker" },
    });
    expect(tokenDetails(coin.id, NOW)?.known).toEqual(coin.known);
    expect(list({ q: "$BTC" }).tokens).toMatchObject([
      { name: "Orange Cat", known: { label: "Bitcoin", shares: "ticker" } },
    ]);
  });

  test("a ticker that is a word is listed like any other", () => {
    expect(names()).toContain("Cake Cat");
    expect(list({ q: "cake" }).tokens[0].known).toBeUndefined();
  });
});

describe("names taken before", () => {
  const similar = (name: string) =>
    tokenDetails(list().tokens.find((token) => token.name === name)?.id ?? "", NOW)?.similar?.name;

  test("a later, much smaller token leads to the larger one, which says nothing", () => {
    expect(similar("FERNLING")).toBe("Fernling");
    expect(similar("Fern Ling")).toBe("Fernling");
    expect(similar("H00t")).toBe("Hoot");
    for (const name of ["Fernling", "Hoot", "Mustard"]) expect(similar(name)).toBeUndefined();
  });

  test("neither a shared ticker nor a name grabbed early marks a token", () => {
    const { tokens } = list();
    const named = (name: string) => tokens.find((token) => token.name === name);
    expect(named("Comet")?.ticker).toBe(named("Comet Pals")?.ticker);
    expect(similar("Comet Pals")).toBeUndefined();
    expect(named("Glow Worm")!.launchedAt < named("Glowworm")!.launchedAt).toBe(true);
    expect(similar("Glowworm")).toBeUndefined();
    expect(similar("Glow Worm")).toBeUndefined();
  });

  test("a search says so on its tokens; the lists without one don't", () => {
    const marked = (q: string) =>
      list({ q })
        .tokens.filter((token) => token.similar)
        .map((token) => token.name);
    expect(marked("fern")).toEqual(["Fern Ling", "FERNLING"]);
    expect(marked("")).toEqual([]);
  });

  test("Create counts by the same rule, and a token in its auction has its name too", () => {
    expect(countNamed("fern-ling", NOW)).toBe(3);
    expect(countNamed("Tide Pool", NOW)).toBe(1);
    // Rockrose missed its minimum, so its name is free again.
    expect(countNamed("Rockrose", NOW)).toBe(0);
    expect(countNamed("Pocket Comet", NOW)).toBe(0);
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

describe("openAuctions", () => {
  test("still counting down, launching soonest first", () => {
    const soon = openAuctions(NOW);
    expect(soon).toHaveLength(5);
    const launches = soon.map((token) => token.launchesAt);
    expect(launches).toEqual(launches.toSorted());
    for (const token of soon) {
      expect(Date.parse(token.startsAt)).toBeLessThan(NOW);
      expect(Date.parse(token.launchesAt)).toBeGreaterThan(NOW);
    }
  });
});

describe("the token page", () => {
  const all = list().tokens;
  const ids = all.map((token) => [token.name, token.id] as const);
  const mon = (value: bigint) => Number(value / 10n ** 12n) / 1e6;

  /** A token's page and its chart; the test fails without them. */
  function page(id: string) {
    const token = tokenDetails(id, NOW);
    const chart = tokenChart(id, "all", NOW);
    if (!token || !chart) throw new Error(`No token ${id}`);
    return { token, points: chart.points, launch: chart.launch };
  }

  test.each(ids)("%s: the page and the card agree, and its parts add up", (name, id) => {
    const card = all.find((token) => token.name === name);
    const { token } = page(id);
    expect(token).toMatchObject({
      marketCap: card?.marketCap,
      score: card?.score,
      holders: card?.holders,
      launchedAt: card?.launchedAt,
    });
    expect(token.founders.map((founder) => founder.address)).toEqual(
      card?.founders.map((founder) => founder.address),
    );
    expect(token.founders[0].role).toBe("issuer");

    expect(scoreFrom(pointsOf(token), foundersLocked(token))).toBe(token.score);
    expect(token.factors.reduce((sum, factor) => sum + factor.max, 0)).toBe(100);
    expect(Boolean(token.bonus)).toBe(token.launch === "auction");
    for (const factor of token.factors) expect(factor.points).toBeLessThanOrEqual(factor.max);

    expect(token.feeSplit.reduce((sum, part) => sum + part.share, 0)).toBeCloseTo(1);
    expect(token.feeSplit.some((part) => part.kind === "pool")).toBe(token.lpSupport);
    // Phosmo has its 0.1% of every trade on each of them, and nobody is left with less than nothing.
    expect(phosmoFee(token)).toBeCloseTo(PHOSMO_FEE);
    expect(token.feeSplit.every((part) => part.share > 0)).toBe(true);
    const [support] = token.factors.filter((factor) => factor.key === "support");
    const pool = token.feeSplit.find((part) => part.kind === "pool")?.share ?? 0;
    expect(Math.round(supportPoints(pool))).toBe(support.points);
    expect(Boolean(token.auction)).toBe(token.launch === "auction");

    const held = token.topHolders.map((holder) => holder.share);
    expect(held.reduce((sum, share) => sum + share, 0)).toBeLessThan(1);
    expect(held).toEqual(held.toSorted((a, b) => b - a));

    const times = token.activity.map((entry) => entry.at);
    expect(times).toEqual(times.toSorted().toReversed());
    for (const time of times) expect(time >= token.launchedAt).toBe(true);
  });

  test.each(ids)("%s: the chart runs from the launch to the market cap now", (_name, id) => {
    const { token, points, launch } = page(id);
    const last = points[points.length - 1];
    expect(launch?.at).toBe(Date.parse(token.launchedAt));
    expect(points[0][0]).toBe(launch?.at);
    expect(last[0]).toBe(NOW);
    expect(last[1]).toBeCloseTo(mon(token.marketCap), 0);
    expect(Math.abs(points[0][1] - mon(token.launchCap))).toBeLessThanOrEqual(1);
  });

  test("a shorter range leaves the launch out once it is further back", () => {
    const id = all.find((token) => token.name === "Fernling")?.id ?? "";
    const day = tokenChart(id, "24h", NOW);
    const points = day?.points ?? [];
    expect(day?.launch).toBeUndefined();
    expect(points[0][0]).toBe(NOW - 86_400_000);
    // The card says +21.7% over 24 hours, and so does the line.
    expect(points[points.length - 1][1] / points[0][1] - 1).toBeCloseTo(0.217, 3);
    expect(tokenChart(id, "7d", NOW)?.launch).toBeDefined();
  });

  test("an id finds its token in either case; another finds nothing", () => {
    const [name, id] = ids[0];
    expect(tokenDetails(id.toUpperCase(), NOW)?.name).toBe(name);
    const other = `monad-0x${"0".repeat(40)}`;
    expect(tokenDetails(other, NOW)).toBeUndefined();
    expect(tokenChart(other, "all", NOW)).toBeUndefined();
    expect(walletBalances(other)).toBeUndefined();
  });

  test("the same token looks the same on every request", () => {
    expect(page(ids[3][1])).toEqual(page(ids[3][1]));
  });
});

describe("the page of a token in its auction", () => {
  const soon = openAuctions(NOW);
  const names = soon.map((token) => [token.name, token.id] as const);

  function page(id: string) {
    const token = auctionDetails(id, NOW);
    if (!token) throw new Error(`No auction ${id}`);
    return token;
  }

  test.each(names)("%s: the page and the card agree, and its parts add up", (name, id) => {
    const token = page(id);
    const card = soon.find((other) => other.name === name);
    expect(token).toMatchObject(card ?? {});
    // The link on the card leads here.
    expect(tokenFromParams(card ?? {})?.id).toBe(id);
    expect(tokenDetails(id, NOW)).toBeUndefined();

    expect(scoreFrom(pointsOf(token), foundersLocked(token))).toBe(token.score);
    for (const factor of token.factors) expect(factor.points).toBeLessThanOrEqual(factor.max);
    expect(token.feeSplit.reduce((sum, part) => sum + part.share, 0)).toBeCloseTo(1);
    expect(token.feeSplit.every((part) => part.paid === 0n)).toBe(true);

    expect(token.raised).toBeLessThanOrEqual(token.bids);
    expect(token.newBidders).toBeLessThanOrEqual(token.bidders);
    expect(auctionMinutes(token)).toBeGreaterThanOrEqual(15);
    expect(auctionMinutes(token)).toBeLessThanOrEqual(240);

    const times = token.activity.map((entry) => entry.at);
    expect(times).toEqual(times.toSorted().toReversed());
    expect(token.activity.every((entry) => entry.kind === "bid")).toBe(true);
    for (const time of times) expect(time >= token.startsAt).toBe(true);
  });

  test.each(names)("%s: the price only rises, from its start to the price now", (_name, id) => {
    const token = page(id);
    const caps = token.steps.map(([, cap]) => cap);
    const times = token.steps.map(([at]) => at);
    expect(times[0]).toBe(Date.parse(token.startsAt));
    expect(times).toEqual(times.toSorted((a, b) => a - b));
    expect(times.at(-1)).toBeLessThanOrEqual(NOW);
    expect(caps).toEqual(caps.toSorted((a, b) => a - b));
    expect(BigInt(caps[0]) * 10n ** BigInt(pairDecimals[token.pair])).toBe(token.startCap);
    expect(BigInt(caps[caps.length - 1]) * 10n ** BigInt(pairDecimals[token.pair])).toBe(
      token.marketCap,
    );
  });

  test("a wallet has a balance for each, and a bid whose average price the auction passed", () => {
    for (const [, id] of names) {
      expect(walletBalances(id)?.pair).toBeGreaterThan(0n);
      const bid = walletBid(id);
      if (!bid) continue;
      const token = page(id);
      expect(bid.spent).toBeLessThan(bid.amount);
      const average = averageCap(bid) ?? 0n;
      expect(average).toBeGreaterThanOrEqual(token.startCap);
      expect(average).toBeLessThanOrEqual(bid.maxCap ?? token.marketCap);
    }
    // One for each state of the bid box (tokens-mock.ts).
    expect(names.filter(([, id]) => walletBid(id)).length).toBe(3);
  });
});

describe("the page of a token that missed its minimum", () => {
  // Nothing lists them, so these addresses are the way to their pages.
  const ids = [
    ["Rockrose", "monad-0x3d192191d3c0212500c20ff8cdc01efcaf27eb3f"],
    ["Sandpiper", "monad-0xdda125d5db7c799d0012c044e92715a65f47df43"],
    ["Mudlark", "monad-0x9087107b8ade68d91e40980e55aaac12953a9b61"],
  ] as const;
  const page = (id: string) => {
    const token = missedDetails(id, NOW);
    if (!token) throw new Error(`No missed token ${id}`);
    return token;
  };

  test.each(ids)("%s: its parts add up, and it is in no list", (name, id) => {
    const token = page(id);
    expect(token.name).toBe(name);
    expect(tokenFromParams(token)?.id).toBe(token.id);
    expect(tokenDetails(token.id, NOW)).toBeUndefined();
    expect(auctionDetails(token.id, NOW)).toBeUndefined();
    expect(openAuctions(NOW).some((other) => other.id === token.id)).toBe(false);

    expect(token.raised).toBeLessThan(token.minimum);
    expect(token.raised).toBeLessThanOrEqual(token.bids);
    expect(token.claimed).toBeLessThanOrEqual(token.bids);
    expect(token.claimers).toBeLessThanOrEqual(token.bidders);
    expect(token.claimed === token.bids).toBe(token.claimers === token.bidders);
    expect(Date.parse(token.launchesAt)).toBeLessThan(NOW);

    const times = token.activity.map((entry) => entry.at);
    expect(times).toEqual(times.toSorted().toReversed());
    for (const { kind, at } of token.activity) {
      expect(kind).toBe(at > token.launchesAt ? "refund" : "bid");
      expect(at > token.startsAt && Date.parse(at) <= NOW).toBe(true);
    }
  });

  test("a wallet has a bid to claim back, one that is back, and none", () => {
    const bids = ids.map(([, id]) => walletBid(id, NOW));
    expect(bids.map((bid) => bid && Boolean(bid.refund))).toEqual([false, true, undefined]);
    for (const [index, bid] of bids.entries()) {
      if (!bid) continue;
      const token = page(ids[index][1]);
      expect(bid.at > token.startsAt && bid.at < token.launchesAt).toBe(true);
      if (bid.refund) expect(bid.refund.at > token.launchesAt).toBe(true);
    }
  });
});
