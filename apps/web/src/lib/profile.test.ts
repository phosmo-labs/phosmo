import { describe, expect, test } from "vite-plus/test";

import {
  countStates,
  firstLaunch,
  type FoundedToken,
  walletFromParam,
  walletHref,
  walletViewers,
} from "./profile";

const address = "0x71C7656EC7ab88b098defB751B7401B5f6d8976F";
const lower = address.toLowerCase();

describe("a wallet's URL", () => {
  test("is its address in lower case, however a wallet writes it", () => {
    expect(walletHref(address)).toBe(`/wallet/${lower}`);
    expect(walletFromParam(address)).toBe(lower);
    expect(walletFromParam(address.toUpperCase().replace("0X", "0x"))).toBe(lower);
  });

  test.each([undefined, "", "mossy.eth", "@mossy", "0x71C7", `${address}0`, `${address} `])(
    "%j is no address",
    (param) => {
      expect(walletFromParam(param)).toBeUndefined();
    },
  );
});

test("the viewers open the wallet's own page on each site", () => {
  expect(walletViewers(lower).map(({ name, href }) => [name, href])).toEqual([
    ["Monadscan", `https://monadscan.com/address/${lower}`],
    ["Uniswap", `https://app.uniswap.org/portfolio/${lower}`],
  ]);
});

describe("the totals", () => {
  const founded = (state: FoundedToken["state"], since: string): FoundedToken => ({
    token: { id: since, chain: "monad", address, name: "Fernling", ticker: "FERN", pair: "MON" },
    state,
    since,
    share: 0.04,
    lock: { lockDays: 30, releaseDays: 0 },
    others: [],
  });
  const all = [
    founded("auction", "2026-12-14T11:00:00Z"),
    founded("launched", "2026-12-08T12:00:00Z"),
    founded("launched", "2026-11-02T12:00:00Z"),
    founded("missed", "2026-10-01T12:00:00Z"),
  ];

  test("count the tokens by their state", () => {
    expect(countStates(all)).toEqual({ launched: 2, auction: 1, missed: 1 });
    expect(countStates([])).toEqual({ launched: 0, auction: 0, missed: 0 });
  });

  test("the first launch is one that launched, not an auction that missed its minimum", () => {
    expect(firstLaunch(all)).toBe("2026-11-02T12:00:00Z");
    expect(firstLaunch([all[0], all[3]])).toBeUndefined();
  });
});
