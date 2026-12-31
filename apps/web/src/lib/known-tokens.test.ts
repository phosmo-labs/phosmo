import { isAddress } from "viem";
import { describe, expect, test } from "vite-plus/test";

import { knownMatch } from "./known-tokens";

const match = (name: string, ticker: string) => knownMatch({ chain: "monad", name, ticker });

describe("knownMatch", () => {
  test("a well-known name or ticker, and which of the two it is", () => {
    expect(match("USD Coin", "USDC")).toEqual({
      label: "Circle's USDC",
      shares: "name and ticker",
      address: "0x754704Bc059F8C67012fEd69BC8A327a5aafb603",
    });
    expect(match("Bitcoin", "ORANGE")).toMatchObject({ label: "Bitcoin", shares: "name" });
    expect(match("Big Tasty Cat", "BTC")).toMatchObject({ label: "Bitcoin", shares: "ticker" });
  });

  test.each([
    ["other letters", "Віtсоіn"],
    ["zeros", "Bitc0in"],
    ["a capital I for an l", "SoIana"],
    ["spaces", "U S D C"],
    ["a dollar sign for an s", "U$DC"],
    ["Tether's own sign", "USD₮0"],
    ["Bitcoin's own sign", "₿itcoin"],
  ])("however it is written: %s", (_how, name) => {
    expect(match(name, "XYZ")).toMatchObject({ shares: "name" });
  });

  test.each([
    ["Cake Cat", "CAKE"],
    ["Missing Link", "LINK"],
    ["Unicorn", "UNI"],
    ["Hype Train", "HYPE"],
  ])("a ticker that is a word stays free: %s $%s", (name, ticker) => {
    expect(match(name, ticker)).toBeUndefined();
  });

  test.each(["PancakeSwap", "Chainlink", "Uniswap", "Hyperliquid"])(
    "the project's own name doesn't: %s",
    (name) => {
      expect(match(name, "XYZ")).toMatchObject({ shares: "name" });
    },
  );

  test.each([
    ["Bitcoin Cat", "BCAT"],
    ["Monad Moss", "MMOSS"],
    ["Pocket Comet", "COMET"],
    ["🐸", "FROG"],
  ])("a longer or another name is one of its own: %s $%s", (name, ticker) => {
    expect(match(name, ticker)).toBeUndefined();
  });

  test("the name decides when the ticker is another one's", () => {
    expect(match("Tether", "ETH")).toMatchObject({ label: "Tether's USDT", shares: "name" });
  });

  test("a coin of another network has no address to send anyone to", () => {
    expect(match("Bitcoin", "BTC")?.address).toBeUndefined();
  });

  test("every address is written with its checksum, so a typo shows", () => {
    const words = "WMON aprMON gMON sMON shMON USDC USDT AUSD USDe USD1 WBTC cbBTC WETH".split(" ");
    const addresses = words.map((word) => match(word, word)?.address ?? "");
    expect(addresses.filter((address) => !isAddress(address, { strict: true }))).toEqual([]);
    expect(new Set(addresses).size).toBe(words.length);
  });
});
