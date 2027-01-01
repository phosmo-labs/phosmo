import { describe, expect, test } from "vite-plus/test";

import {
  arrangeAuctions,
  auctionOrderFromSearch,
  auctionOrders,
  isOpen,
  queryForAuctionOrder,
} from "./auctions";
import type { AuctionToken } from "./token";

const NOW = Date.parse("2026-12-14T12:00:00Z");
const minutes = (from: number) => new Date(NOW + from * 60_000).toISOString();

/** An auction by when it opened and when it ends, in minutes from NOW, and what was bid. */
function auction(
  id: string,
  [opened, ends]: [number, number],
  bids = 0n,
  pair: AuctionToken["pair"] = "MON",
): AuctionToken {
  return {
    id,
    chain: "monad",
    address: `0x${"1".repeat(40)}`,
    name: id,
    ticker: id.toUpperCase(),
    pair,
    bids,
    bidders: 3,
    score: 60,
    startsAt: minutes(opened),
    launchesAt: minutes(ends),
  };
}
const ids = (tokens: AuctionToken[]) => tokens.map((token) => token.id);

describe("the order in the URL", () => {
  test("ending soon is the default, and left out", () => {
    expect(auctionOrderFromSearch("")).toBe("ending");
    expect(queryForAuctionOrder("ending")).toEqual({ order: undefined });
  });

  test("every order reads back from what it writes", () => {
    for (const { value } of auctionOrders) {
      const { order } = queryForAuctionOrder(value);
      expect(auctionOrderFromSearch(order ? `?order=${order}&view=table` : "?view=table")).toBe(
        value,
      );
    }
  });

  test("an order nobody offers is the default", () => {
    for (const search of ["?order=", "?order=nope", "?order=BIDS", "?sort=bids"]) {
      expect(auctionOrderFromSearch(search)).toBe("ending");
    }
  });
});

describe("arrangeAuctions", () => {
  const MON = 10n ** 18n;
  const USDC = 10n ** 6n;
  const long = auction("long", [-10, 200], 50n * MON);
  const short = auction("short", [-20, 5], 900n * USDC, "USDC");
  const middle = auction("middle", [-2, 30], 400n * MON);
  const all = [long, short, middle];

  test("ending soonest first, latest opened first, most bid first", () => {
    expect(ids(arrangeAuctions(all, "ending", NOW))).toEqual(["short", "middle", "long"]);
    expect(ids(arrangeAuctions(all, "opened", NOW))).toEqual(["middle", "long", "short"]);
    // A MON and a USDC count the same, whatever their decimals.
    expect(ids(arrangeAuctions(all, "bids", NOW))).toEqual(["short", "middle", "long"]);
  });

  test("leaves the list it was given as it was", () => {
    arrangeAuctions(all, "ending", NOW);
    expect(ids(all)).toEqual(["long", "short", "middle"]);
  });

  test("a tie goes to the one that ends first, then stays put by id", () => {
    const late = auction("a-late", [-5, 60], MON);
    const early = auction("b-early", [-5, 20], MON);
    const twin = auction("c-twin", [-5, 20], MON);
    for (const order of ["opened", "bids"] as const) {
      expect(ids(arrangeAuctions([late, twin, early], order, NOW))).toEqual([
        "b-early",
        "c-twin",
        "a-late",
      ]);
    }
    expect(ids(arrangeAuctions([twin, early], "ending", NOW))).toEqual(["b-early", "c-twin"]);
  });

  test("leaves out those that were over by then, the last second included", () => {
    const at = NOW + 5 * 60_000;
    expect(isOpen(short, at - 1)).toBe(true);
    expect(isOpen(short, at)).toBe(false);
    expect(ids(arrangeAuctions(all, "ending", at - 1))).toEqual(["short", "middle", "long"]);
    expect(ids(arrangeAuctions(all, "ending", at))).toEqual(["middle", "long"]);
    // 0: before the page has settled, all of them.
    expect(arrangeAuctions(all, "ending", 0)).toHaveLength(3);
  });
});
