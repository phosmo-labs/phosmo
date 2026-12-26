import { expect, test } from "vite-plus/test";

import { averageCap, capFromPrice, hasStopped, priceDecimals, quoteBid } from "./bid";
import { priceFromCap } from "./token";

const mon = (whole: number) => BigInt(whole) * 10n ** 18n;

test("what a bid would buy at the price now", () => {
  // 0.000013 MON each: 25 MON is 1,923,076.92 tokens.
  expect(quoteBid(mon(13_000), mon(25)) / 10n ** 18n).toBe(1_923_076n);
  // USDC has six decimals, a token still eighteen.
  expect(quoteBid(5_600n * 10n ** 6n, 56n * 10n ** 6n)).toBe(10_000_000n * 10n ** 18n);
  expect(quoteBid(mon(13_000), 0n)).toBe(0n);
  expect(quoteBid(0n, mon(25))).toBe(0n);
});

test("a price and its market cap say the same, to the last digit", () => {
  expect(capFromPrice("0.000013", "MON")).toBe(mon(13_000));
  expect(capFromPrice("0.0000056", "USDC")).toBe(5_600n * 10n ** 6n);
  expect(priceDecimals("USDC")).toBe(15);
  expect(capFromPrice(priceFromCap(1n, "USDC"), "USDC")).toBe(1n);
});

test("the average price so far; none before the first token", () => {
  const bid = { amount: mon(25), spent: mon(9), bought: mon(2_000_000) };
  expect(averageCap(bid)).toBe(mon(4_500));
  expect(averageCap({ ...bid, spent: 0n, bought: 0n })).toBeUndefined();
});

test("a bid stops once the price is past its highest, not at it", () => {
  const bid = { amount: mon(25), spent: mon(9), bought: mon(2_000_000), maxCap: mon(5_000) };
  expect(hasStopped({ marketCap: mon(5_000) }, bid)).toBe(false);
  expect(hasStopped({ marketCap: mon(5_000) + 1n }, bid)).toBe(true);
  expect(hasStopped({ marketCap: mon(900_000) }, { ...bid, maxCap: undefined })).toBe(false);
});
