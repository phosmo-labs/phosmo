import { describe, expect, test } from "vite-plus/test";

import { quoteTrade, tradeUnits } from "./quote";

const mon = (whole: number) => BigInt(whole) * 10n ** 18n;
const pool = { marketCap: mon(200_000), liquidity: mon(100_000) };

describe("quoteTrade", () => {
  test("a small buy comes out close to the price, less the fee", () => {
    const quote = quoteTrade(pool, "buy", mon(10));
    expect(quote.fee).toBe(mon(10) / 200n);
    // 9.95 MON at 0.0002 is 49,750 tokens, less a touch for its own weight.
    expect(Number(quote.out / 10n ** 18n)).toBeCloseTo(49_745, 0);
    expect(quote.impact).toBeCloseTo(0.0001, 4);
  });

  test("a buy as large as the pool halves what it gets for its money", () => {
    expect(quoteTrade(pool, "buy", mon(100_503)).impact).toBeCloseTo(0.5, 3);
  });

  test("a sell takes its fee from what comes out", () => {
    const quote = quoteTrade(pool, "sell", mon(50_000));
    const gross = quote.out + quote.fee;
    expect(quote.fee).toBe(gross / 200n);
    expect(Number(gross / 10n ** 15n) / 1e3).toBeCloseTo(9.999, 2);
  });

  test("buying and selling back loses the two fees, never gains", () => {
    const bought = quoteTrade(pool, "buy", mon(100)).out;
    expect(quoteTrade(pool, "sell", bought).out).toBeLessThan((mon(100) * 995n) / 1000n);
  });

  test("nothing in, or an empty pool, gives nothing", () => {
    const none = { out: 0n, fee: 0n, impact: 0 };
    expect(quoteTrade(pool, "buy", 0n)).toEqual(none);
    expect(quoteTrade({ marketCap: 0n, liquidity: 0n }, "sell", 5n)).toEqual(none);
  });
});

test("each side's units: the pair in and tokens out, or the other way round", () => {
  const token = { ticker: "FERN", pair: "USDC" } as const;
  expect(tradeUnits("buy", token).in).toEqual({ symbol: "USDC", decimals: 6 });
  expect(tradeUnits("sell", token).in).toEqual({ symbol: "FERN", decimals: 18 });
  expect(tradeUnits("sell", token).out).toEqual({ symbol: "USDC", decimals: 6 });
});
