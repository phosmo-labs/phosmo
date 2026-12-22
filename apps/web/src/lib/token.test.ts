import { STRONG_MIN } from "@phosmo/score";
import { describe, expect, test } from "vite-plus/test";

import {
  type Founder,
  foundersForCard,
  foundersLocked,
  parseTokenId,
  priceFromCap,
  shortestLock,
  STRONG_SCORE,
  tokenHref,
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

test("the token page's URL takes the id", () => {
  expect(tokenHref({ id: "monad-0xabc" })).toBe("/token/monad-0xabc");
});

test("a token page's id: its chain and address, in either case", () => {
  const address = "0x5F1e9d1e2b4c6a8e0f1d3b5c7e9a2b4d6f8a77aa";
  expect(parseTokenId(`monad-${address}`)).toEqual({ chain: "monad", address });
  expect(parseTokenId(`Monad-${address}`)?.chain).toBe("monad");
  for (const id of ["", "monad", address, `base-${address}`, "monad-0xabc", `monad-${address}0`]) {
    expect(parseTokenId(id)).toBeUndefined();
  }
});

test("a token's price is its market cap over the supply, to the last digit", () => {
  expect(priceFromCap(231_400n * 10n ** 18n, "MON")).toBe("0.0002314");
  expect(priceFromCap(1n, "MON")).toBe("0.000000000000000000000000001");
  expect(priceFromCap(50_000n * 10n ** 6n, "USDC")).toBe("0.00005");
});

test("the Strong score chip starts where the formula's strong band does", () => {
  expect(STRONG_SCORE).toBe(STRONG_MIN);
});
