import { describe, expect, test } from "vite-plus/test";

import { walletProfile } from "./profile-mock";
import { everyToken, tokenDetails } from "./tokens-mock";

const NOW = Date.parse("2026-12-14T12:00:00Z");
const tokens = everyToken(NOW);

const foundersOf = (name: string) => {
  const token = tokens.find((candidate) => candidate.name === name);
  if (!token) throw new Error(`No mock token is called ${name}`);
  return token.founders;
};
const profileOf = (name: string, place = 0) => walletProfile(foundersOf(name)[place].address, NOW);
const names = (profile: ReturnType<typeof walletProfile>) =>
  profile.founded.map(({ token }) => token.name);

describe("a mock wallet's profile", () => {
  test("every founder's page lists every token that names them, the latest first", () => {
    const founders = new Set(
      tokens.flatMap((token) => token.founders.map((founder) => founder.address)),
    );
    for (const address of founders) {
      const { founded } = walletProfile(address, NOW);
      const theirs = tokens.filter((token) =>
        token.founders.some((founder) => founder.address === address),
      );
      expect(new Set(founded.map(({ token }) => token.id))).toEqual(
        new Set(theirs.map((token) => token.id)),
      );
      const times = founded.map(({ since }) => since);
      expect(times).toEqual(times.toSorted().toReversed());
    }
  });

  test("one wallet has a token in every state", () => {
    const { founded, name } = profileOf("Quarry");
    expect(name).toBeUndefined();
    expect(new Set(founded.map(({ state }) => state))).toEqual(
      new Set(["launched", "auction", "missed"]),
    );
    for (const { state, score, marketCap } of founded) {
      expect(score === undefined).toBe(state === "missed");
      expect(marketCap === undefined).toBe(state === "missed");
    }
  });

  test("a founder with a name keeps it; the others are listed without them", () => {
    const profile = profileOf("Fernling");
    expect(profile.name).toBe("mossy.eth");
    const fernling = profile.founded.find(({ token }) => token.name === "Fernling");
    expect(fernling?.share).toBe(0.04);
    expect(fernling?.others.map(({ address }) => address)).toEqual([
      foundersOf("Fernling")[1].address,
    ]);
  });

  test("a token's page counts the same launches before it as the profile lists", () => {
    const wallet = foundersOf("Fernling")[1].address;
    expect(names(walletProfile(wallet, NOW))).toEqual(["Fernling", "Juniper"]);
    const fernling = tokens.find((token) => token.name === "Fernling");
    const past = tokenDetails(fernling?.id ?? "", NOW)?.founders.map((founder) => founder.past);
    expect(past).toEqual([
      { launches: 0, trading: 0 },
      { launches: 1, trading: 1 },
    ]);
  });

  test("a wallet that only trades has its name and no launches", () => {
    const fernling = tokens.find((token) => token.name === "Fernling");
    const trader = fernling?.state === "launched" ? fernling.activity : [];
    const finn = trader.find(({ who }) => who.name === "finn.eth");
    expect(walletProfile(finn?.who.address ?? "", NOW)).toMatchObject({
      name: "finn.eth",
      founded: [],
    });
  });

  test("any other address has a page too", () => {
    const address = `0x${"9".repeat(40)}`;
    expect(walletProfile(address, NOW)).toEqual({
      address,
      name: undefined,
      picture: undefined,
      founded: [],
    });
  });
});
