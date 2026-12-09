import { describe, expect, test } from "vite-plus/test";

import { monNumber, percentOfMinimum, raised, seedHref } from "./seed";

const mon = (amount: number) => BigInt(amount) * 10n ** 18n;

describe("seed helpers", () => {
  test("raised stops at the max: commits past it come back as overflow", () => {
    expect(raised({ committed: mon(900), maximum: mon(1_500) })).toBe(mon(900));
    expect(raised({ committed: mon(2_960), maximum: mon(2_400) })).toBe(mon(2_400));
  });

  test("percent of the minimum is cut, never rounded up", () => {
    expect(percentOfMinimum({ committed: mon(599), minimum: mon(600) })).toBe(99);
    expect(percentOfMinimum({ committed: mon(1_120), minimum: mon(800) })).toBe(140);
    expect(percentOfMinimum({ committed: mon(5), minimum: 0n })).toBe(0);
  });

  test("monNumber keeps two decimals, for a bar's proportions", () => {
    expect(monNumber(mon(412))).toBe(412);
    expect(monNumber(1_234_567_000_000_000_000n)).toBe(1.23);
  });

  test("the seed page's URL escapes the id", () => {
    expect(seedHref({ id: "monad-0xabc" })).toBe("/seed/monad-0xabc");
    expect(seedHref({ id: "a/b" })).toBe("/seed/a%2Fb");
  });
});
