import { describe, expect, test } from "vite-plus/test";

import { addressOnExplorer, chains, networkInfo, transactionOnExplorer } from "./chains";

test("an address's page and a transaction's on their network's explorer", () => {
  expect(addressOnExplorer("monad", "0x1234")).toEqual({
    name: "Monadscan",
    href: "https://monadscan.com/address/0x1234",
  });
  expect(transactionOnExplorer("monad", "0x5678").href).toBe("https://monadscan.com/tx/0x5678");
});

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
