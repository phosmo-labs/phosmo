import { STRONG_MIN } from "@phosmo/score";
import { describe, expect, test } from "vite-plus/test";

import {
  afterAuction,
  auctionMinutes,
  type Founder,
  foundersForCard,
  foundersLocked,
  minimumReached,
  priceFromCap,
  shortestLock,
  STRONG_SCORE,
  tokenFromParams,
  tokenHref,
  tokenId,
} from "./token";

const founder = (lockDays: number, name?: string): Founder => ({
  address: `0x${String(lockDays).padStart(40, "0")}`,
  name,
  lockDays,
});

describe("founders", () => {
  test("locked only when every founder is, and there is one", () => {
    expect(foundersLocked({ founders: [founder(30), founder(90)] })).toBe(true);
    expect(foundersLocked({ founders: [founder(30), founder(0)] })).toBe(false);
    expect(foundersLocked({ founders: [] })).toBe(false);
  });

  test("a lock of less than a week is one, but doesn't make the token locked", () => {
    expect(foundersLocked({ founders: [founder(7)] })).toBe(true);
    expect(foundersLocked({ founders: [founder(6)] })).toBe(false);
    expect(foundersLocked({ founders: [founder(90), founder(1)] })).toBe(false);
  });

  test("a founder without tokens has nothing to lock", () => {
    const none = { lockDays: 0, share: 0 };
    expect(foundersLocked({ founders: [{ lockDays: 30, share: 0.02 }, none] })).toBe(true);
    expect(shortestLock({ founders: [{ lockDays: 30, share: 0.02 }, none] })).toBe(30);
    expect(foundersLocked({ founders: [none] })).toBe(false);
  });

  test("the shortest lock is what the lock signal names", () => {
    expect(shortestLock({ founders: [founder(90), founder(30), founder(45)] })).toBe(30);
  });

  test("a card names the named founders first, each group in declared order", () => {
    const order = foundersForCard([
      founder(1),
      founder(2, "b.eth"),
      founder(3),
      founder(4, "d.eth"),
    ]);
    expect(order.map((f) => f.lockDays)).toEqual([2, 4, 1, 3]);
  });
});

describe("the token page's URL", () => {
  const address = "0x5F1e9d1e2b4c6a8e0f1d3b5c7e9a2b4d6f8a77aa";
  const id = "monad-0x5f1e9d1e2b4c6a8e0f1d3b5c7e9a2b4d6f8a77aa";

  test("is the chain, then the address", () => {
    expect(tokenHref({ chain: "monad", address })).toBe(`/token/monad/${address}`);
  });

  test("names the same token in either case", () => {
    expect(tokenId({ chain: "monad", address })).toBe(id);
    expect(tokenFromParams({ chain: "monad", address })).toEqual({ id, chain: "monad", address });
    expect(tokenFromParams({ chain: "Monad", address: address.toUpperCase() })?.id).toBe(id);
  });

  test.each([
    [undefined, undefined],
    ["monad", undefined],
    ["monad", "0xabc"],
    ["monad", `${address}0`],
    ["base", address],
  ])("names none for %j and %j", (chain, wrong) => {
    expect(tokenFromParams({ chain, address: wrong })).toBeUndefined();
  });
});

test("a token's price is its market cap over the supply, to the last digit", () => {
  expect(priceFromCap(231_400n * 10n ** 18n, "MON")).toBe("0.0002314");
  expect(priceFromCap(1n, "MON")).toBe("0.000000000000000000000000001");
  expect(priceFromCap(50_000n * 10n ** 6n, "USDC")).toBe("0.00005");
});

test("the Strong score chip starts where the formula's strong band does", () => {
  expect(STRONG_SCORE).toBe(STRONG_MIN);
});

describe("an auction", () => {
  test("its length", () => {
    expect(
      auctionMinutes({ startsAt: "2026-12-14T14:02:00Z", launchesAt: "2026-12-14T14:32:00Z" }),
    ).toBe(30);
  });

  test("launches only with its minimum raise, when it has one", () => {
    expect(minimumReached({ raised: 2n, minimum: 3n })).toBe(false);
    expect(minimumReached({ raised: 3n, minimum: 3n })).toBe(true);
    expect(minimumReached({ raised: 0n })).toBe(true);
    expect(afterAuction({ raised: 2n, minimum: 3n })).toBe("Ended");
    expect(afterAuction({ raised: 3n, minimum: 3n })).toBe("Launching");
  });
});
