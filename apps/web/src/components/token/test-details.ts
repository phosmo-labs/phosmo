// A token for the token page's tests: Fernling of the Figma designs with
// everything its page shows, launched six days before NOW.

import { NOW, testToken } from "~/components/discover/test-token";
import type { Activity, TokenChart, TokenDetails } from "~/lib/token";

const MINUTE = 60_000;
const DAY = 86_400_000;

/** Whole MON, or whole tokens, in base units. */
export const whole = (amount: number) => BigInt(amount) * 10n ** 18n;

const address = (digit: string) => `0x${digit.repeat(40)}`;

const ago = (minutes: number) => new Date(NOW.getTime() - minutes * MINUTE).toISOString();

const activity: Activity[] = [
  {
    id: "1",
    at: ago(2),
    kind: "buy",
    who: { name: "sol.eth", address: address("a") },
    tokens: whole(41_200),
    amount: 9_500_000_000_000_000_000n,
  },
  {
    id: "2",
    at: ago(5),
    kind: "sell",
    who: { address: address("b") },
    tokens: whole(120_000),
    amount: 27_800_000_000_000_000_000n,
  },
  {
    id: "3",
    at: ago(31),
    kind: "claim",
    who: { name: "mossy.eth", address: address("1") },
    amount: whole(92),
  },
];

/** `count` buys, the latest first. */
export const buys = (count: number): Activity[] =>
  Array.from({ length: count }, (_, index) => ({
    ...activity[0],
    id: `buy ${index}`,
    at: ago(index + 1),
  }));

export function testDetails(change: Partial<TokenDetails> = {}): TokenDetails {
  const founders: TokenDetails["founders"] = [
    {
      address: address("1"),
      name: "mossy.eth",
      role: "issuer",
      share: 0.04,
      lockDays: 90,
      releaseDays: 60,
      past: { launches: 2, trading: 2 },
    },
    {
      address: address("2"),
      role: "co-founder",
      share: 0.025,
      lockDays: 90,
      releaseDays: 60,
      past: { launches: 0, trading: 0 },
    },
  ];
  return {
    ...testToken(),
    id: `monad-${testToken().address}`,
    founders,
    launchCap: whole(50_000),
    trades24h: 1_204,
    liquidity: whole(96_400),
    batch: { minutes: 30, committers: 212, largest: 0.04 },
    factors: [
      { key: "share", points: 17, max: 20 },
      { key: "locks", points: 20, max: 25 },
      { key: "countdown", points: 15, max: 15 },
      { key: "spread", points: 12, max: 15 },
      { key: "support", points: 5, max: 10 },
      { key: "declared", points: 15, max: 15 },
    ],
    feeSplit: [
      { kind: "pool", share: 0.1, paid: whole(520) },
      { kind: "founder", to: founders[0], share: 0.5, paid: whole(2_600) },
      { kind: "team", to: { address: address("5") }, share: 0.4, paid: whole(2_080) },
    ],
    activity,
    topHolders: [
      { kind: "pool", address: `0x${"c".repeat(64)}`, share: 0.584 },
      { kind: "wallet", address: founders[0].address, name: "mossy.eth", share: 0.04 },
      { kind: "wallet", address: founders[1].address, share: 0.025 },
      { kind: "wallet", address: address("d"), share: 0.022 },
    ],
    about: ["Fernling started as a sketch of a moss creature on a lamp post."],
    edits: 2,
    links: { x: "https://example.com/x/fernling", website: "https://example.com/fernling" },
    contracts: {
      pool: `0x${"c".repeat(64)}`,
      poolLock: address("8"),
      founderLocks: address("9"),
    },
    ...change,
  };
}

/** Six days from the launch to now, a point a day. */
export const testChart: TokenChart = {
  points: [50_000, 120_000, 180_000, 298_000, 176_000, 200_000, 231_400].map((cap, day) => [
    NOW.getTime() - (6 - day) * DAY,
    cap,
  ]),
  launch: { at: NOW.getTime() - 6 * DAY, marketCap: 50_000 },
};
