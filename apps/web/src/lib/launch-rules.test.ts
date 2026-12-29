import { describe, expect, it } from "vite-plus/test";

import { formatPercent, formatPrice } from "~/lib/format";
import { buyFeeAfter, START_PRICE } from "~/lib/launch-rules";

describe("buyFeeAfter", () => {
  it("falls evenly from the first block's fee to the trading fee", () => {
    const fees = [0, 10, 20, 30, 40, 50].map((blocks) => formatPercent(buyFeeAfter(blocks)));
    expect(fees).toEqual(["99%", "79.3%", "59.6%", "39.9%", "20.2%", "0.5%"]);
  });

  it("stays at the trading fee from then on", () => {
    expect(buyFeeAfter(51)).toBe(0.005);
    expect(buyFeeAfter(10_000)).toBe(0.005);
  });
});

describe("START_PRICE", () => {
  it("is the starting market cap over the whole supply", () => {
    expect(formatPrice(START_PRICE)).toBe("0.000004");
  });
});
