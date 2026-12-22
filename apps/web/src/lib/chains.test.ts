import { describe, expect, test } from "vite-plus/test";

import { chains, networkInfo } from "./chains";

describe("networkInfo", () => {
  test("Monad comes first, with its key and logo", () => {
    expect(chains[0].id).toBe(143);
    expect(networkInfo(143)).toMatchObject({ key: "monad", name: "Monad" });
    expect(networkInfo(143).Icon).toBeDefined();
  });

  test("names other networks a wallet may be on, by number at worst", () => {
    expect(networkInfo(8453)).toEqual({ name: "Base" });
    expect(networkInfo(31337)).toEqual({ name: "Chain 31337" });
  });
});
