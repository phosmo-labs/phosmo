// A seed for the seed components' tests: an open presale below its
// minimum, with the clock at NOW (the tests fake it).

import type { Seed } from "~/lib/seed";

export const NOW = new Date("2026-12-05T12:00:00Z").getTime();
export const HOUR = 3_600_000;
export const mon = (amount: number) => BigInt(amount) * 10n ** 18n;
export const at = (hours: number) => new Date(NOW + hours * HOUR).toISOString();

export function testSeed(change: Partial<Seed> = {}): Seed {
  return {
    id: "monad-0xabc",
    name: "Lumen",
    ticker: "LUMN",
    chain: "monad",
    kind: "presale",
    stage: "open",
    address: "0xabc",
    color: "#37e2da",
    founders: 3,
    founderHandles: ["mira", "kai", "juno"],
    committed: mon(412),
    minimum: mon(600),
    maximum: mon(1_500),
    backers: 212,
    backers24h: 48,
    createdAt: at(-70),
    opensAt: at(-58),
    closesAt: at(14.4),
    score: {
      value: 71,
      capped: false,
      losses: [{ factor: "vesting", label: "Vesting: 6 months", points: 18 }],
    },
    ...change,
  };
}
