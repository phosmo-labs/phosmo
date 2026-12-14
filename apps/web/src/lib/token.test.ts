import { STRONG_MIN } from "@phosmo/score";
import { describe, expect, test } from "vite-plus/test";

import {
  type Founder,
  foundersForCard,
  foundersLocked,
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

test("the Strong score chip starts where the formula's strong band does", () => {
  expect(STRONG_SCORE).toBe(STRONG_MIN);
});
