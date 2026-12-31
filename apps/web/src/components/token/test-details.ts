// Tokens for the token page's tests: Fernling of the Figma designs with
// everything its page shows, launched six days before NOW, and Tidepool, whose
// auction has 12:41 left, or ended three hours ago below its minimum.

import { NOW, testAuction, testToken } from "~/components/discover/test-token";
import type {
  Activity,
  AuctionDetails,
  MissedDetails,
  TokenChart,
  TokenDetails,
} from "~/lib/token";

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
    state: "launched",
    id: `monad-${testToken().address}`,
    founders,
    launchCap: whole(50_000),
    trades24h: 1_204,
    liquidity: whole(96_400),
    auction: { minutes: 30, bidders: 212, largest: 0.04 },
    factors: [
      { key: "locks", points: 30, max: 45 },
      { key: "share", points: 23, max: 30 },
      { key: "support", points: 12, max: 15 },
      { key: "declared", points: 10, max: 10 },
    ],
    bonus: 9,
    sharedNames: [],
    feeSplit: [
      { kind: "pool", share: 0.4, paid: whole(1_040) },
      { kind: "founder", to: founders[0], share: 0.25, paid: whole(650) },
      { kind: "team", to: { address: address("5") }, share: 0.15, paid: whole(390) },
      { kind: "phosmo", share: 0.2, paid: whole(520) },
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

/** 2,080 of the 3,000 MON it must raise, and a price that rose from 0.000004 to 0.000013 MON. */
export function testAuctionDetails(change: Partial<AuctionDetails> = {}): AuctionDetails {
  const base = testAuction();
  const started = Date.parse(base.startsAt);
  const founders: AuctionDetails["founders"] = [
    {
      address: address("1"),
      name: "kel.eth",
      role: "issuer",
      share: 0.035,
      bid: whole(300),
      lockDays: 30,
      releaseDays: 30,
      past: { launches: 0, trading: 0 },
    },
    {
      address: address("2"),
      name: "rua.eth",
      role: "co-founder",
      share: 0,
      bid: 0n,
      lockDays: 30,
      releaseDays: 30,
      past: { launches: 0, trading: 0 },
    },
  ];
  return {
    ...base,
    state: "auction",
    launch: "auction",
    lpSupport: true,
    founders,
    raised: whole(2_080),
    minimum: whole(3_000),
    newBidders: 6,
    largest: 0.09,
    marketCap: whole(13_000),
    startCap: whole(4_000),
    steps: [
      [started, 4_000],
      [started + 5 * MINUTE, 6_000],
      [started + 15 * MINUTE, 13_000],
    ],
    factors: [
      { key: "locks", points: 18, max: 45 },
      { key: "share", points: 23, max: 30 },
      { key: "support", points: 12, max: 15 },
      { key: "declared", points: 10, max: 10 },
    ],
    bonus: 8,
    sharedNames: [],
    feeSplit: [
      { kind: "pool", share: 0.4, paid: 0n },
      { kind: "founder", to: founders[0], share: 0.4, paid: 0n },
      { kind: "phosmo", share: 0.2, paid: 0n },
    ],
    activity: [
      {
        id: "1",
        at: ago(1),
        kind: "bid",
        who: { name: "sol.eth", address: address("a") },
        amount: whole(12),
      },
      { id: "2", at: ago(3), kind: "bid", who: founders[0], amount: whole(300) },
    ],
    about: ["Tidepool maps rock pools along the west coast."],
    edits: 0,
    links: { x: "https://example.com/x/tidepool" },
    contracts: { auction: address("7"), poolLock: address("8") },
    ...change,
  };
}

/** Three hours after its 30 minutes ended 760 MON short, with 1,460 of 2,240 MON claimed back. */
export function testMissedDetails(change: Partial<MissedDetails> = {}): MissedDetails {
  const { founders, activity, about, edits, links, contracts, ...base } = testAuctionDetails();
  return {
    id: base.id,
    chain: base.chain,
    address: base.address,
    name: base.name,
    ticker: base.ticker,
    pair: base.pair,
    state: "missed",
    startsAt: ago(210),
    launchesAt: ago(180),
    bids: whole(2_240),
    bidders: 31,
    raised: whole(2_240),
    minimum: whole(3_000),
    claimed: whole(1_460),
    claimers: 19,
    founders: [
      { ...founders[0], refundedAt: ago(120) },
      { ...founders[1], bid: whole(200) },
    ],
    activity: [
      {
        id: "refund",
        at: ago(2),
        kind: "refund",
        who: { name: "mo.eth", address: address("b") },
        amount: whole(80),
      },
      ...activity.map((entry) => ({ ...entry, at: ago(185) })),
    ],
    about,
    edits,
    links,
    contracts: { auction: contracts.auction },
    ...change,
  };
}
