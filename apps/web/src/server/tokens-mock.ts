// Mock tokens for Discover and the token page until the indexer exists: the
// tokens of the Figma designs, launched, in their auction and after one that missed
// its minimum. Times are offsets from the request, so ages and clocks stay
// live however long the dev server runs. Only src/lib/tokens.ts and
// launch-queries.ts import this; the indexer replaces it. apps/web/README.md
// says how to open each state.

import "server-only";
import { knownMatch } from "~/lib/known-tokens";
import {
  type NamedToken,
  nameKeys,
  type SimilarToken,
  similarToken,
  sameName,
} from "~/lib/same-name";
import { auctionBonus, scoreFactors, scoreFrom, supportPoints } from "~/lib/score-factors";
import {
  type Activity,
  type AllTokensFilter,
  type AllTokensPage,
  type AuctionDetails,
  type AuctionToken,
  type EndedAuction,
  type ChartRange,
  type FeeShare,
  type Founder,
  foundersLocked,
  holdsTokens,
  type Holder,
  type LaunchType,
  type MissedDetails,
  type PageToken,
  type Pair,
  pairDecimals,
  type Party,
  PHOSMO_FEE,
  type ScoreFactor,
  type ScoreFactorKey,
  STRONG_SCORE,
  sortOf,
  type Token,
  type TokenChart,
  type TokenDetails,
  type TokenFilter,
  type TokenFounder,
  type TokenLinks,
  type TokenPage,
  type TokenSortKey,
  TOKEN_DECIMALS,
  TOTAL_SUPPLY,
  TRADING_FEE,
  tokenId,
  type WalletBalances,
  type WalletBid,
} from "~/lib/token";

import { generateTokens } from "./generated-tokens";
import { founderSeed } from "./wallets-mock";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Whole units (or tenths) of the pair token in base units. */
const units = (amount: number, pair: Pair = "MON") =>
  BigInt(Math.round(amount * 10)) * 10n ** BigInt(pairDecimals[pair] - 1);

/** A stable, made-up address from a name (FNV-1a, stretched to 20 bytes, or more for a hash). */
function fakeAddress(name: string, digits = 40): string {
  let hex = "";
  let hash = 0x811c9dc5;
  while (hex.length < digits) {
    for (const char of `${name}${hex.length}`) {
      hash ^= char.charCodeAt(0);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    hex += hash.toString(16).padStart(8, "0");
  }
  return `0x${hex.slice(0, digits)}`;
}

type MockFounder = { name?: string; address?: string; picture?: string; lockDays: number };

/** A picture of one flat colour, to test how founder rings hold up on it. */
const flat = (hex: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect width="1" height="1" fill="${hex}"/></svg>`)}`;

/** Points per factor, in `scoreFactors`' order. */
type Points = [locks: number, share: number, support: number, declared: number];

/** What a mock token's score is made of. */
type MockScore = {
  points: Points;
  /** With an auction: the part of its bonus that its bids' spread earned. */
  spread?: number;
  founders: (Pick<MockFounder, "lockDays"> & { share?: number })[];
};

/** What the token page shows beyond the card; anything left out is made up from the name. */
type MockPage = {
  /** Market cap at launch, in whole pair tokens; a token under a day old takes it from its 24h change. */
  launchCap?: number;
  /** The line between launch and a day ago: how far along (0 to 1), and the market cap there. */
  path?: [progress: number, cap: number][];
  liquidity?: number;
  trades24h?: number;
  /** Each founder's part of the supply. */
  shares?: number[];
  releaseDays?: number;
  auction?: { minutes: number; bidders: number; largest: number };
  poolShare?: number;
  /** A team wallet's part of the trading fee. */
  teamFee?: number;
  about?: string[];
  edits?: number;
  links?: TokenLinks;
};

export type MockToken = {
  name: string;
  ticker: string;
  /** A picture from public/mock-tokens/ (the Figma designs' art); none draws the letter. */
  art?: string;
  /** The picture's colour; tokens without a picture take one from their address. */
  color?: string;
  /** The score is their sum with the auction's bonus, under the caps (`scoreFrom`). */
  points: Points;
  spread?: number;
  /** In whole units of the pair token. */
  marketCap: number;
  change1h: number;
  change24h: number;
  volume24h: number;
  holders: number;
  holders24h: number;
  /** How long ago it launched, in ms. */
  age: number;
  launch: LaunchType;
  founders: MockFounder[];
  /** Whole tokens any connected wallet holds; none by default. */
  held?: number;
  page?: MockPage;
};

const writtenTokens: MockToken[] = [
  {
    name: "Fernling",
    ticker: "FERN",
    art: "moss",
    color: "#7fa23c",
    points: [32, 23, 12, 10],
    spread: 4,
    marketCap: 231_400,
    change1h: 0.024,
    change24h: 0.217,
    volume24h: 48_200,
    holders: 2_310,
    holders24h: 140,
    age: 6 * DAY + 2 * HOUR,
    launch: "auction",
    founders: [{ name: "mossy.eth", lockDays: 90 }, { lockDays: 60 }],
    held: 1_250_000,
    page: {
      launchCap: 50_000,
      path: [
        [0.25, 180_000],
        [0.37, 130_000],
        [0.66, 297_000],
        [0.8, 176_000],
      ],
      liquidity: 96_400,
      trades24h: 1_204,
      shares: [0.04, 0.025],
      releaseDays: 60,
      auction: { minutes: 30, bidders: 212, largest: 0.04 },
      poolShare: 0.584,
      teamFee: 0.18,
      about: [
        "Fernling started as a sketch of a moss creature on a lamp post. Holders vote on the next sticker drop and get first access to the plush run.",
        "Every drop is posted with photos, so you can see what the fees paid for.",
      ],
      edits: 2,
      links: {
        x: "https://example.com/x/fernling",
        telegram: "https://example.com/telegram/fernling",
        website: "https://example.com/fernling",
      },
    },
  },
  {
    name: "Hoot",
    ticker: "HOOT",
    art: "driftwood",
    color: "#d98b45",
    points: [32, 27, 0, 10],
    spread: 5,
    marketCap: 108_200,
    change1h: -0.006,
    change24h: 0.031,
    volume24h: 21_500,
    holders: 1_204,
    holders24h: 96,
    age: 2 * DAY + 5 * HOUR,
    launch: "auction",
    founders: [{ name: "barn.eth", lockDays: 30 }],
  },
  {
    name: "Glowworm",
    ticker: "GLOW",
    art: "lumen",
    color: "#2f7bff",
    points: [40, 24, 6, 10],
    spread: 2,
    marketCap: 38_500,
    change1h: 0.011,
    change24h: 0.077,
    volume24h: 9_800,
    holders: 911,
    holders24h: 73,
    age: 5 * DAY + 3 * HOUR,
    launch: "auction",
    founders: [{ address: "0x9c04e1b2c3d4e5f60718293a4b5c6d7e8f9071ab", lockDays: 180 }],
    held: 4_000_000,
  },
  {
    name: "Mustard",
    ticker: "MUST",
    points: [37, 29, 15, 10],
    marketCap: 67_100,
    change1h: 0.003,
    change24h: 0.049,
    volume24h: 7_400,
    holders: 802,
    holders24h: 57,
    age: 3 * DAY + 8 * HOUR,
    launch: "instant",
    founders: [{ name: "dijon.eth", lockDays: 45 }, { lockDays: 45 }],
  },
  {
    name: "Skipstone",
    ticker: "SKIP",
    art: "pebble",
    color: "#8fa3b5",
    points: [0, 27, 0, 10],
    spread: 5,
    marketCap: 21_400,
    change1h: 0.058,
    change24h: 0.124,
    volume24h: 5_600,
    holders: 312,
    holders24h: 48,
    age: 3 * HOUR + 20 * MINUTE,
    launch: "auction",
    founders: [{ name: "skip.eth", lockDays: 0 }],
    held: 5_200_000,
    page: { about: [] },
  },
  {
    name: "Quarry",
    ticker: "QRRY",
    points: [34, 29, 0, 10],
    marketCap: 17_000,
    change1h: -0.004,
    change24h: 0.012,
    volume24h: 2_800,
    holders: 455,
    holders24h: 40,
    age: DAY + 6 * HOUR,
    launch: "instant",
    founders: [{ lockDays: 30 }, { lockDays: 30 }],
  },
  {
    name: "Kindle",
    ticker: "KNDL",
    art: "ember-club",
    color: "#e8743b",
    points: [11, 23, 12, 10],
    marketCap: 7_300,
    change1h: -0.031,
    change24h: -0.082,
    volume24h: 4_100,
    holders: 188,
    holders24h: 31,
    age: 9 * HOUR,
    launch: "instant",
    founders: [{ name: "kindling.eth", lockDays: 0 }, { lockDays: 14 }],
    held: 3_100_000,
  },
  {
    name: "Inkwell",
    ticker: "INK",
    art: "quill",
    color: "#d8c39a",
    points: [41, 18, 6, 10],
    spread: 2,
    marketCap: 45_200,
    change1h: 0.002,
    change24h: 0.006,
    volume24h: 6_100,
    holders: 640,
    holders24h: 22,
    age: 4 * DAY + 11 * HOUR,
    launch: "auction",
    founders: [
      { name: "quill.eth", lockDays: 120 },
      { name: "nib.eth", lockDays: 90 },
      { lockDays: 90 },
    ],
  },
  {
    name: "Satellite",
    ticker: "SATL",
    art: "orbit",
    color: "#3563e9",
    points: [0, 27, 0, 10],
    marketCap: 9_300,
    change1h: -0.019,
    change24h: -0.024,
    volume24h: 3_200,
    holders: 97,
    holders24h: 12,
    age: HOUR + 10 * MINUTE,
    launch: "instant",
    founders: [{ address: "0x7a3f9d1e2b4c6a8e0f1d3b5c7e9a2b4d6f8ac21e", lockDays: 0 }],
  },
  {
    name: "Seagrass",
    ticker: "SGRS",
    points: [0, 26, 0, 10],
    marketCap: 11_800,
    change1h: -0.046,
    change24h: -0.153,
    volume24h: 1_900,
    holders: 143,
    holders24h: 9,
    age: 12 * HOUR,
    launch: "instant",
    founders: [{ lockDays: 0 }],
  },
  {
    name: "Comet Pals",
    ticker: "CMET",
    art: "nova-pals",
    color: "#c86bd9",
    points: [7, 9, 0, 10],
    spread: 3,
    marketCap: 6_400,
    change1h: -0.009,
    change24h: -0.009,
    volume24h: 2_200,
    holders: 61,
    holders24h: 5,
    age: 40 * MINUTE,
    launch: "auction",
    founders: [
      { name: "cometpals.eth", lockDays: 7 },
      { lockDays: 7 },
      { lockDays: 0 },
      { lockDays: 0 },
    ],
  },
  {
    name: "Soot",
    ticker: "SOOT",
    points: [0, 21, 0, 10],
    marketCap: 2_900,
    change1h: -0.125,
    change24h: -0.31,
    volume24h: 900,
    holders: 44,
    holders24h: 2,
    age: 2 * HOUR + 15 * MINUTE,
    launch: "instant",
    founders: [{ lockDays: 0 }],
  },
  // Founders with black, grey and white pictures, each once as the lead and
  // once dimmed, to check the rings separate them from the band.
  {
    name: "Basalt",
    ticker: "BSLT",
    points: [32, 30, 12, 10],
    marketCap: 14_600,
    change1h: 0.017,
    change24h: 0.042,
    volume24h: 2_400,
    holders: 520,
    holders24h: 128,
    age: 5 * HOUR,
    launch: "instant",
    founders: [
      { name: "obsidian.eth", picture: flat("#000000"), lockDays: 30 },
      { picture: flat("#ffffff"), lockDays: 30 },
    ],
  },
  {
    name: "Pewter",
    ticker: "PWTR",
    points: [9, 26, 0, 10],
    marketCap: 8_900,
    change1h: 0.005,
    change24h: -0.018,
    volume24h: 1_700,
    holders: 340,
    holders24h: 112,
    age: 2 * DAY,
    launch: "instant",
    founders: [
      { name: "tin.eth", picture: flat("#808080"), lockDays: 14 },
      { picture: flat("#000000"), lockDays: 0 },
    ],
  },
  {
    name: "Chalk",
    ticker: "CHLK",
    points: [34, 12, 0, 10],
    spread: 1,
    marketCap: 5_200,
    change1h: 0.036,
    change24h: 0.093,
    volume24h: 1_100,
    holders: 270,
    holders24h: 104,
    age: 7 * HOUR,
    launch: "auction",
    founders: [
      { name: "limestone.eth", picture: flat("#ffffff"), lockDays: 60 },
      { picture: flat("#808080"), lockDays: 60 },
    ],
  },
  // Old enough for its founder's lock to be releasing: a quarter of it is free.
  {
    name: "Juniper",
    ticker: "JNPR",
    points: [25, 14, 6, 10],
    marketCap: 26_000,
    change1h: 0.001,
    change24h: -0.012,
    volume24h: 1_300,
    holders: 388,
    holders24h: 4,
    age: 45.37 * DAY,
    launch: "instant",
    founders: [{ lockDays: 30 }],
    page: { shares: [0.04], releaseDays: 60 },
  },
  // Its founder took no tokens: nothing to lock, which is neither good nor bad.
  {
    name: "Puddle",
    ticker: "PUDL",
    points: [0, 30, 12, 10],
    marketCap: 6_800,
    change1h: 0.007,
    change24h: 0.038,
    volume24h: 1_200,
    holders: 118,
    holders24h: 14,
    age: DAY + 11 * HOUR,
    launch: "instant",
    founders: [{ name: "heron.eth", lockDays: 0 }],
    page: { shares: [0] },
  },
  // Names that were taken before: Fernling's twice, once with its ticker, and
  // Hoot's with zeros for its o's. The last two mark nobody: Comet
  // has only its ticker in common with the later Comet Pals, and Glow Worm came
  // before Glowworm but stayed small, as a name does that someone grabbed.
  {
    name: "FERNLING",
    ticker: "FERN",
    // A copy takes the picture too. No mark ever changes what a token shows.
    art: "moss",
    color: "#7fa23c",
    points: [0, 14, 0, 10],
    marketCap: 3_800,
    change1h: -0.014,
    change24h: -0.066,
    volume24h: 700,
    holders: 58,
    holders24h: 3,
    age: 2 * DAY + 9 * HOUR,
    launch: "instant",
    founders: [{ lockDays: 0 }],
  },
  {
    name: "Fern Ling",
    ticker: "LING",
    points: [12, 20, 0, 10],
    marketCap: 4_600,
    change1h: 0.008,
    change24h: 0.051,
    volume24h: 800,
    holders: 73,
    holders24h: 8,
    age: 5 * HOUR + 30 * MINUTE,
    launch: "instant",
    founders: [{ name: "ling.eth", lockDays: 14 }],
  },
  {
    name: "H00t",
    ticker: "HOOT",
    points: [0, 11, 0, 10],
    marketCap: 3_100,
    change1h: -0.022,
    change24h: -0.118,
    volume24h: 600,
    holders: 39,
    holders24h: 1,
    age: DAY + 2 * HOUR,
    launch: "instant",
    founders: [{ lockDays: 0 }],
  },
  {
    name: "Comet",
    ticker: "CMET",
    points: [21, 19, 6, 10],
    marketCap: 12_700,
    change1h: 0.004,
    change24h: 0.019,
    volume24h: 1_000,
    holders: 214,
    holders24h: 7,
    age: 3 * DAY + 20 * HOUR,
    launch: "instant",
    founders: [{ name: "halley.eth", lockDays: 30 }],
  },
  {
    name: "Glow Worm",
    ticker: "WORM",
    points: [0, 16, 0, 10],
    marketCap: 3_300,
    change1h: 0,
    change24h: -0.004,
    volume24h: 20,
    holders: 27,
    holders24h: 0,
    age: 19 * DAY,
    launch: "instant",
    founders: [{ lockDays: 0 }],
  },
  // Well-known names, which Discover leaves out: one by both, one by its ticker
  // alone. Cake Cat's ticker is a word as well as a well-known one, so it stays.
  {
    name: "USD Coin",
    ticker: "USDC",
    points: [0, 9, 0, 10],
    marketCap: 24_800,
    change1h: 0.031,
    change24h: 0.264,
    volume24h: 19_400,
    holders: 402,
    holders24h: 118,
    age: 4 * HOUR + 10 * MINUTE,
    launch: "instant",
    founders: [{ lockDays: 0 }],
  },
  {
    name: "Orange Cat",
    ticker: "BTC",
    points: [18, 15, 0, 10],
    marketCap: 5_900,
    change1h: 0.002,
    change24h: -0.031,
    volume24h: 900,
    holders: 84,
    holders24h: 5,
    age: DAY + 19 * HOUR,
    launch: "instant",
    founders: [{ name: "tabby.eth", lockDays: 30 }],
  },
  {
    name: "Cake Cat",
    ticker: "CAKE",
    points: [24, 21, 6, 10],
    marketCap: 8_100,
    change1h: 0.006,
    change24h: 0.043,
    volume24h: 1_400,
    holders: 131,
    holders24h: 9,
    age: 2 * DAY + 14 * HOUR,
    launch: "instant",
    founders: [{ name: "biscuit.eth", lockDays: 60 }],
  },
];

const tokens = [...writtenTokens, ...generateTokens(seeded)];

type MockAuction = {
  name: string;
  ticker: string;
  pair: Pair;
  points: Points;
  spread: number;
  /** Amounts in whole units of the pair token, from here on. */
  bids: number;
  bidders: number;
  newBidders: number;
  largest: number;
  raised: number;
  minimum?: number;
  startCap: number;
  marketCap: number;
  /** The prices between those two: how far into the time gone (0 to 1), and the market cap there. */
  path?: [progress: number, cap: number][];
  founders: (MockFounder & { bid: number; share: number })[];
  releaseDays: number;
  about?: string[];
  links?: TokenLinks;
  /** What any connected wallet has bid; none shows the bid form. */
  walletBid?: { amount: number; spent: number; tokens: number; maxCap?: number };
  /** Auction length and time left, in ms. */
  window: number;
  left: number;
};

// Between them they show each state of the bid box: Tidepool and Cinder have
// the form, Bramble a bid that is buying, Larkspur one that stopped and can be
// taken back, Saltmarsh one that stopped before the minimum raise is reached.
const auctions: MockAuction[] = [
  {
    name: "Tidepool",
    ticker: "TIDE",
    pair: "MON",
    points: [18, 23, 12, 10],
    spread: 3,
    bids: 4_820,
    bidders: 38,
    newBidders: 6,
    largest: 0.09,
    raised: 2_080,
    minimum: 3_000,
    startCap: 4_000,
    marketCap: 13_000,
    path: [
      [0.145, 4_600],
      [0.23, 5_200],
      [0.316, 5_600],
      [0.4, 6_300],
      [0.49, 6_900],
      [0.576, 7_400],
      [0.65, 8_100],
      [0.775, 8_900],
      [0.825, 11_000],
      [0.885, 11_300],
      [0.94, 12_400],
    ],
    founders: [
      { name: "kel.eth", lockDays: 30, bid: 300, share: 0.035 },
      { name: "rua.eth", lockDays: 30, bid: 200, share: 0.016 },
    ],
    releaseDays: 30,
    about: [
      "Tidepool funds a small team mapping rock pools along the west coast. Holders pick the next stretch of shore to survey.",
      "Every survey is posted with photos and a map, so you can see what the fees paid for.",
    ],
    links: { x: "https://example.com/x/tidepool", website: "https://example.com/tidepool" },
    window: 30 * MINUTE,
    left: 12 * MINUTE + 41_000,
  },
  {
    name: "Larkspur",
    ticker: "LARK",
    pair: "MON",
    points: [32, 27, 6, 10],
    spread: 3,
    bids: 1_960,
    bidders: 21,
    newBidders: 4,
    largest: 0.12,
    raised: 1_730,
    minimum: 1_500,
    startCap: 4_000,
    marketCap: 5_200,
    founders: [{ name: "petal.eth", lockDays: 60, bid: 90, share: 0.018 }],
    releaseDays: 30,
    walletBid: { amount: 25, spent: 9.2, tokens: 2_090_000, maxCap: 5_000 },
    window: 15 * MINUTE,
    left: 3 * MINUTE + 12_000,
  },
  {
    name: "Bramble",
    ticker: "BRMB",
    pair: "USDC",
    points: [14, 24, 0, 10],
    spread: 1,
    bids: 2_140,
    bidders: 9,
    newBidders: 5,
    largest: 0.34,
    raised: 495,
    startCap: 4_000,
    marketCap: 5_600,
    founders: [
      { name: "thorn.eth", lockDays: 14, bid: 150, share: 0.012 },
      { lockDays: 14, bid: 60, share: 0.005 },
    ],
    releaseDays: 0,
    walletBid: { amount: 40, spent: 6.4, tokens: 1_255_000 },
    window: HOUR,
    left: 47 * MINUTE + 5_000,
  },
  {
    name: "Saltmarsh",
    ticker: "SALT",
    pair: "MON",
    points: [22, 21, 0, 10],
    spread: 2,
    bids: 1_310,
    bidders: 14,
    newBidders: 14,
    largest: 0.18,
    raised: 270,
    minimum: 2_000,
    startCap: 4_000,
    marketCap: 4_800,
    founders: [{ name: "reed.eth", lockDays: 45, bid: 120, share: 0.006 }],
    releaseDays: 0,
    walletBid: { amount: 25, spent: 1.1, tokens: 256_000, maxCap: 4_500 },
    window: HOUR,
    left: 52 * MINUTE + 30_000,
  },
  {
    name: "Cinder",
    ticker: "CNDR",
    pair: "MON",
    points: [0, 18, 0, 10],
    spread: 1,
    bids: 420,
    bidders: 5,
    newBidders: 1,
    largest: 0.45,
    raised: 61,
    minimum: 800,
    startCap: 4_000,
    marketCap: 4_000,
    founders: [{ lockDays: 0, bid: 40, share: 0.001 }],
    releaseDays: 0,
    about: [],
    window: 4 * HOUR,
    left: 2 * HOUR + 47 * MINUTE + 10_000,
  },
];

type MockMissed = Pick<
  MockAuction,
  "name" | "ticker" | "pair" | "bids" | "bidders" | "raised" | "about" | "links" | "window"
> & {
  minimum: number;
  /** Claimed back so far, by how many. */
  claimed: number;
  claimers: number;
  /** `refunded` is how long ago they claimed their bid back, in ms. */
  founders: (MockFounder & { bid: number; refunded?: number })[];
  /** What any connected wallet has bid, and how long ago it claimed that back. */
  walletBid?: { amount: number; refunded?: number };
  /** How long ago the auction ended, in ms. */
  ended: number;
};

// Auctions that missed their minimum. Discover lists none of them: the
// auctions page does for a day, and after that their pages open by address only
// (listed in apps/web/README.md). Between them they
// show each state of the refund box: Rockrose has a bid to claim back,
// Sandpiper one already claimed, Mudlark none.
const missed: MockMissed[] = [
  {
    name: "Rockrose",
    ticker: "ROCK",
    pair: "MON",
    bids: 2_240,
    bidders: 31,
    raised: 2_240,
    minimum: 3_000,
    claimed: 1_460,
    claimers: 19,
    founders: [
      { name: "kel.eth", lockDays: 30, bid: 300, refunded: 2 * HOUR },
      { name: "rua.eth", lockDays: 30, bid: 200 },
    ],
    about: [
      "Rockrose funds a small team planting rock gardens along the west coast. Holders pick the next stretch to plant.",
      "Every garden is posted with photos and a map, so you can see what the fees paid for.",
    ],
    links: { x: "https://example.com/x/rockrose", website: "https://example.com/rockrose" },
    walletBid: { amount: 25 },
    window: 30 * MINUTE,
    ended: 3 * HOUR + 8 * MINUTE,
  },
  {
    name: "Sandpiper",
    ticker: "PIPE",
    pair: "USDC",
    bids: 1_120,
    bidders: 12,
    // Some bids stopped at their highest price, so it raised less than was bid.
    raised: 830,
    minimum: 1_000,
    claimed: 1_120,
    claimers: 12,
    founders: [{ name: "wader.eth", lockDays: 60, bid: 90, refunded: 5 * DAY }],
    walletBid: { amount: 40, refunded: 4 * DAY },
    window: 2 * HOUR,
    ended: 6 * DAY,
  },
  {
    name: "Mudlark",
    ticker: "MUDL",
    pair: "MON",
    bids: 85,
    bidders: 3,
    raised: 85,
    minimum: 1_500,
    claimed: 0,
    claimers: 0,
    founders: [{ lockDays: 0, bid: 0 }],
    about: [],
    window: 15 * MINUTE,
    ended: 6 * MINUTE,
  },
];

function toFounder(founder: MockFounder, token: string, index: number): Founder {
  return {
    address: founder.address ?? fakeAddress(founder.name ?? founderSeed(token, index)),
    name: founder.name,
    picture: founder.picture,
    lockDays: founder.lockDays,
  };
}

const idOf = (mock: { name: string }) =>
  tokenId({ chain: "monad", address: fakeAddress(mock.name) });

function toToken(mock: MockToken, now: number): Token {
  const address = fakeAddress(mock.name);
  return {
    id: idOf(mock),
    chain: "monad",
    address,
    name: mock.name,
    ticker: mock.ticker,
    picture: mock.art && `/mock-tokens/${mock.art}.jpg`,
    color: mock.color,
    pair: "MON",
    marketCap: units(mock.marketCap),
    change1h: mock.change1h,
    change24h: mock.change24h,
    volume24h: units(mock.volume24h),
    holders: mock.holders,
    holders24h: mock.holders24h,
    score: scoreOf({ ...mock, founders: withShares(mock) }),
    launchedAt: new Date(now - mock.age).toISOString(),
    launch: mock.launch,
    lpSupport: mock.points[2] > 0,
    founders: mock.founders.map((founder, index) => toFounder(founder, mock.name, index)),
    known: knownMatch({ ...mock, chain: "monad" }),
  };
}

const toBonus = ({ spread }: MockScore) =>
  spread === undefined ? undefined : auctionBonus.used + spread;

/** With the shares the token sets, which the score asks for: founders without tokens have nothing to lock. */
const withShares = (mock: MockToken) =>
  mock.founders.map((founder, index) => ({ ...founder, share: mock.page?.shares?.[index] }));

function scoreOf(mock: MockScore): number {
  const points = mock.points.reduce((sum, part) => sum + part, toBonus(mock) ?? 0);
  return scoreFrom(points, !mock.founders.some(holdsTokens) || foundersLocked(mock));
}

function toAuction(mock: MockAuction, now: number): AuctionToken {
  const launchesAt = now + mock.left;
  return {
    id: idOf(mock),
    chain: "monad",
    address: fakeAddress(mock.name),
    name: mock.name,
    ticker: mock.ticker,
    pair: mock.pair,
    bids: units(mock.bids, mock.pair),
    bidders: mock.bidders,
    score: scoreOf(mock),
    startsAt: new Date(launchesAt - mock.window).toISOString(),
    launchesAt: new Date(launchesAt).toISOString(),
  };
}

/** Whether a name or ticker has the searched text in it, or is the same however either is written. */
function nameMatches(text: string, term: string): boolean {
  const { spelled } = nameKeys(term);
  return (
    text.toLowerCase().includes(term.toLowerCase()) ||
    sameName(text, term) ||
    (spelled !== "" && nameKeys(text).spelled.includes(spelled))
  );
}

/** What a search looks for, without the "$" or "@" that narrows it. Empty when nothing is searched. */
const searched = (q: string) => q.trim().replace(/^[$@]/, "");

/** What a search reads. */
type Searchable = Pick<Token, "name" | "ticker"> & { founders: Pick<Founder, "name">[] };

/**
 * Whether a token matches the search: "$" looks at tickers only, anything
 * else at names, tickers and founder names. It finds every token of the same
 * name, since Create links here for them.
 */
export function matchesSearch(token: Searchable, q: string): boolean {
  const query = q.trim();
  const written = searched(q);
  const term = written.toLowerCase();
  if (!term) return true;
  const ticker = nameMatches(token.ticker, written);
  if (query.startsWith("$")) return ticker;
  const founder = token.founders.some((f) => f.name?.toLowerCase().startsWith(term));
  if (query.startsWith("@")) return founder;
  return nameMatches(token.name, written) || ticker || founder;
}

type Order = (a: Token, b: Token) => number;

const newest: Order = (a, b) => b.launchedAt.localeCompare(a.launchedAt);
// The id settles what is still equal: without a last word of its own, a token
// could stand on two pages of a list, or on none.
const trending: Order = (a, b) =>
  b.holders24h - a.holders24h || newest(a, b) || a.id.localeCompare(b.id);
const byBigint = (a: bigint, b: bigint) => (b > a ? 1 : b < a ? -1 : 0);

// Each column's order, most first (for Age, the oldest). A tie goes to
// Trending's order, whichever way the column runs.
const columns = {
  score: (a, b) => b.score - a.score,
  mcap: (a, b) => byBigint(a.marketCap, b.marketCap),
  change1h: (a, b) => b.change1h - a.change1h,
  change24h: (a, b) => b.change24h - a.change24h,
  volume: (a, b) => byBigint(a.volume24h, b.volume24h),
  holders: (a, b) => b.holders - a.holders,
  new: (a, b) => b.holders24h - a.holders24h,
  age: (a, b) => -newest(a, b),
} satisfies Record<TokenSortKey, Order>;

// Each chip is a list of its own: which tokens it keeps. Its order is its
// column in lib/token.ts (`chipSort`), or the table's sort.
const keep = {
  trending: () => true,
  new: () => true,
  top: () => true,
  strong: (token) => token.score >= STRONG_SCORE,
  locked: (token) => foundersLocked(token),
} satisfies Record<TokenFilter["chip"], (token: Token) => boolean>;

// The launch menu narrows whichever list the chip picked.
const launched = {
  all: () => true,
  instant: (token) => token.launch === "instant",
  auction: (token) => token.launch === "auction",
} satisfies Record<TokenFilter["launch"], (token: Token) => boolean>;

/** A chip's whole list, or what a search finds in it, in its order: well-known names too. */
function matching(filter: TokenFilter, now: number): Token[] {
  const sort = sortOf(filter);
  const sign = sort.dir === "desc" ? 1 : -1;
  const order: Order = (a, b) => sign * columns[sort.key](a, b) || trending(a, b);
  return tokens
    .map((mock) => toToken(mock, now))
    .filter(
      (token) =>
        keep[filter.chip](token) &&
        launched[filter.launch](token) &&
        matchesSearch(token, filter.q),
    )
    .sort(order);
}

/**
 * The first tokens of a chip's list. A token with a well-known one's name is
 * left out (docs/design/name-checks.md).
 */
export function listTokens(filter: TokenFilter, limit: number, now = Date.now()): TokenPage {
  const listed = matching(filter, now).filter((token) => !token.known);
  return { tokens: listed.slice(0, limit), total: listed.length };
}

/**
 * One page of every token, or of what a search finds. Tokens with a well-known
 * one's name are left out until they are asked for, but a search always finds
 * them. Past the last page it is the last one.
 */
export function listAllTokens(
  filter: AllTokensFilter,
  size: number,
  now = Date.now(),
): AllTokensPage {
  const searching = searched(filter.q) !== "";
  const matches = matching(filter, now);
  const listed = searching || filter.showKnown ? matches : matches.filter((token) => !token.known);
  const pages = Math.max(1, Math.ceil(listed.length / size));
  const page = Math.min(pages, Math.max(1, Math.trunc(filter.page) || 1));
  const tokensOnPage = listed.slice((page - 1) * size, page * size);
  const named = searching ? namedTokens(now) : [];
  return {
    // Only a search looks for tokens with a similar name: the list without one shows none.
    tokens: searching
      ? tokensOnPage.map((token) => ({ ...token, similar: similarAmong(named, token.id) }))
      : tokensOnPage,
    total: listed.length,
    page,
    pages,
    known: searching ? 0 : matches.filter((token) => token.known).length,
    auctions: searching && filter.launch !== "instant" ? findAuctions(filter.q, named, now) : [],
  };
}

/** The open auctions a search finds, launching soonest first. */
function findAuctions(q: string, named: NamedToken[], now: number): AuctionToken[] {
  return openAuctions(now)
    .filter((token) => {
      const founders = findAuction(token.id)?.founders ?? [];
      return matchesSearch({ ...token, founders }, q);
    })
    .map((token) => ({
      ...token,
      known: knownMatch(token),
      similar: similarAmong(named, token.id),
    }));
}

/**
 * The tokens a name can be shared with: launched ones and those in
 * their auction. One that missed its minimum gives its name up.
 */
function namedTokens(now: number): NamedToken[] {
  const named = (mock: { name: string; marketCap: number }, createdAt: number): NamedToken => ({
    id: idOf(mock),
    chain: "monad",
    address: fakeAddress(mock.name),
    name: mock.name,
    createdAt,
    // As if a MON and a USDC were worth the same, like the made-up amounts.
    marketCap: mock.marketCap,
  });
  return [
    ...tokens.map((mock) =>
      named(mock, now - mock.age - (toPastAuction(mock)?.minutes ?? 0) * MINUTE),
    ),
    ...auctions.map((mock) => named(mock, now + mock.left - mock.window)),
  ];
}

/** The larger token that had this one's name first, if there is one. */
function similarTo(id: string, now: number): SimilarToken | undefined {
  return similarAmong(namedTokens(now), id);
}

function similarAmong(all: NamedToken[], id: string): SimilarToken | undefined {
  const token = all.find((named) => named.id === id);
  return token && similarToken(token, all);
}

/** Tokens a new one with this name would share it with. */
export function countNamed(name: string, now = Date.now()): number {
  return namedTokens(now).filter((token) => sameName(token.name, name)).length;
}

/** The most traded tokens of the last 24 hours, for the lane when auctions are off. */
export function topTokens(now = Date.now(), count = 8): Token[] {
  return tokens
    .map((mock) => toToken(mock, now))
    .filter((token) => !token.known)
    .sort((a, b) => byBigint(a.volume24h, b.volume24h))
    .slice(0, count);
}

/** Every token in its auction, launching soonest first. */
export function openAuctions(now = Date.now()): AuctionToken[] {
  return auctions
    .map((mock) => toAuction(mock, now))
    .sort((a, b) => a.launchesAt.localeCompare(b.launchesAt));
}

/** Those Discover shows: none with a well-known token's name. A bidder still sees theirs in the portfolio. */
export function listedAuctions(now = Date.now()): AuctionToken[] {
  return openAuctions(now).filter((token) => !knownMatch(token));
}

/** The auctions that ended in the last 24 hours, launched or not, latest first: none with a well-known token's name. */
export function endedAuctions(now = Date.now()): EndedAuction[] {
  const launched = tokens
    .filter((mock) => mock.launch === "auction" && mock.age <= DAY)
    .map((mock): EndedAuction => {
      const token = toToken(mock, now);
      // Half the supply is sold, below the final price for the most part.
      const part = 0.25 + 0.15 * seeded(`${mock.name} raised`)();
      return {
        id: token.id,
        chain: token.chain,
        address: token.address,
        name: token.name,
        ticker: token.ticker,
        picture: token.picture,
        color: token.color,
        pair: token.pair,
        state: "launched",
        bidders: toPastAuction(mock)?.bidders ?? 0,
        raised: units(Math.round(launchCap(mock) * part)),
        endedAt: token.launchedAt,
        score: token.score,
        marketCap: token.marketCap,
        sinceLaunch: token.change24h,
      };
    });
  const short = missed
    .filter((mock) => mock.ended <= DAY)
    .map((mock): EndedAuction => ({
      id: idOf(mock),
      chain: "monad",
      address: fakeAddress(mock.name),
      name: mock.name,
      ticker: mock.ticker,
      pair: mock.pair,
      state: "missed",
      bidders: mock.bidders,
      raised: units(mock.raised, mock.pair),
      minimum: units(mock.minimum, mock.pair),
      endedAt: new Date(now - mock.ended).toISOString(),
    }));
  return [...launched, ...short]
    .filter((token) => !knownMatch(token))
    .sort((a, b) => b.endedAt.localeCompare(a.endedAt));
}

// ---------------------------------------------------------------------------
// The token page. What a mock token doesn't set is drawn from its name, so it
// stays the same from one request to the next.

/** Numbers from 0 to 1 that look random and repeat for the same seed (mulberry32). */
function seeded(seed: string): () => number {
  let state = Number.parseInt(fakeAddress(seed).slice(2, 10), 16);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

const round = (value: number, digits: number) => Number(value.toFixed(digits));

/** The market cap at launch: a token under a day old has moved its 24h change since. */
function launchCap(mock: MockToken): number {
  if (mock.age <= DAY) return mock.marketCap / (1 + mock.change24h);
  return mock.page?.launchCap ?? mock.marketCap * (0.25 + 0.4 * seeded(`${mock.name} launch`)());
}

/**
 * The market cap `at` ms after launch, in whole pair tokens. It passes through
 * every figure the page states (the launch, a day ago, an hour ago, now) and
 * wanders between them.
 */
function capOverTime(mock: MockToken): (at: number) => number {
  const stops: [at: number, cap: number][] = [[0, launchCap(mock)]];
  for (const [progress, cap] of mock.page?.path ?? []) stops.push([progress * mock.age, cap]);
  if (mock.age > DAY) stops.push([mock.age - DAY, mock.marketCap / (1 + mock.change24h)]);
  if (mock.age > HOUR) stops.push([mock.age - HOUR, mock.marketCap / (1 + mock.change1h)]);
  stops.push([mock.age, mock.marketCap]);
  const random = seeded(`${mock.name} line`);
  const waves = [2, 5, 11, 23, 47].map((turns) => ({ turns, phase: random() * 2 * Math.PI }));
  return (at) => {
    const next = Math.max(
      1,
      stops.findIndex(([stop]) => stop >= at),
    );
    const [from, start] = stops[next - 1];
    const [to, end] = stops[next];
    const along = Math.min(1, Math.max(0, (at - from) / (to - from)));
    // Wider swings over a longer stretch, none at the stops themselves.
    const swing = Math.min(0.16, 0.13 * Math.sqrt((to - from) / DAY)) * Math.sin(Math.PI * along);
    const wander = waves.reduce(
      (sum, wave) => sum + Math.sin(along * wave.turns * 2 * Math.PI + wave.phase) / wave.turns,
      0,
    );
    return start * (end / start) ** along * (1 + swing * wander);
  };
}

const people = ["sol.eth", "finn.eth", "mo.eth", "wren.eth", "iris.eth"];

/** Someone who trades: named about half the time. */
function trader(mock: { name: string }, index: number, random: () => number): Party {
  const name = random() < 0.5 ? people[Math.floor(random() * people.length)] : undefined;
  return { name, address: fakeAddress(name ?? `${mock.name} trader ${index}`) };
}

const ACTIVITY = 14;

function toActivity(mock: MockToken, founders: TokenFounder[], now: number): Activity[] {
  const random = seeded(`${mock.name} activity`);
  const cap = capOverTime(mock);
  const step = Math.min(mock.age, 5 * HOUR) / (ACTIVITY + 1);
  let ago = 0;
  return Array.from({ length: ACTIVITY }, (_, index) => {
    ago += step * (0.2 + 0.8 * random());
    const at = new Date(now - ago).toISOString();
    const id = `${mock.ticker}-${index}`;
    const amount = units(round(1 + 90 * random() ** 3, 1));
    // The lead founder claims fees now and then, once some have come in.
    if (mock.age > 6 * HOUR && index % 7 === 3) {
      return { id, at, kind: "claim", who: founders[0], amount };
    }
    const price = BigInt(Math.round(cap(mock.age - ago)));
    return {
      id,
      at,
      kind: random() < (mock.change1h < 0 ? 0.4 : 0.7) ? "buy" : "sell",
      who: trader(mock, index, random),
      tokens: (amount * TOTAL_SUPPLY) / price,
      amount,
    };
  });
}

/** The pool, then the ten largest wallets: the founders among them. */
function toHolders(mock: MockToken, founders: TokenFounder[], pool: string): Holder[] {
  const random = seeded(`${mock.name} holders`);
  let share = 0.024;
  const wallets = Array.from({ length: 10 }, (_, index): Holder => {
    share *= 0.8 + 0.17 * random();
    return { kind: "wallet", ...trader(mock, 100 + index, () => 1), share: round(share, 4) };
  });
  const largest = [
    ...founders.map((founder): Holder => ({
      kind: "wallet",
      address: founder.address,
      name: founder.name,
      share: founder.share,
    })),
    ...wallets,
  ];
  return [
    {
      kind: "pool",
      address: pool,
      share: mock.page?.poolShare ?? round(0.45 + 0.2 * random(), 3),
    },
    ...largest.sort((a, b) => b.share - a.share).slice(0, 10),
  ];
}

/** The parts of the fee the pool gets here: none, 0.1% of a trade, 0.2%, or all but Phosmo's. */
const POOL_PARTS = [0, 0.2, 0.4, 0.8];

/**
 * The fee's split: the pool's part, which its points say, then the founders by
 * their share (evenly when none has any), then a team wallet, then Phosmo. `paid` is all of it so far, in
 * whole pair tokens.
 */
function toFeeSplit(
  mock: { name: string; points: Points; teamFee?: number },
  founders: TokenFounder[],
  paid: number,
): FeeShare[] {
  const support =
    POOL_PARTS.find((part) => Math.round(supportPoints(part)) === mock.points[2]) ?? 0;
  const team = mock.teamFee ?? 0;
  const phosmo = PHOSMO_FEE / TRADING_FEE;
  const forFounders = round(1 - support - team - phosmo, 2);
  const held = founders.reduce((sum, founder) => sum + founder.share, 0);
  let left = forFounders;
  const split: Omit<FeeShare, "paid">[] = [{ kind: "pool", share: support }];
  founders.forEach((founder, index) => {
    const last = index === founders.length - 1;
    const part = held > 0 ? founder.share / held : 1 / founders.length;
    const share = last ? left : round(forFounders * part, 2);
    left = round(left - share, 2);
    split.push({ kind: "founder", to: founder, share });
  });
  if (team > 0) {
    split.push({ kind: "team", to: { address: fakeAddress(`${mock.name} team`) }, share: team });
  }
  split.push({ kind: "phosmo", share: phosmo });
  return split
    .filter((part) => part.share > 0)
    .map((part) => ({ ...part, paid: units(Math.round(paid * part.share)) }));
}

const factorKeys = Object.keys(scoreFactors) as ScoreFactorKey[];

const toFactors = (points: Points): ScoreFactor[] =>
  factorKeys.map((key, index) => ({ key, points: points[index], max: scoreFactors[key].max }));

/** The auction before a launch, or nothing for an instant one. */
function toPastAuction(mock: MockToken): TokenDetails["auction"] {
  if (mock.launch !== "auction") return undefined;
  const random = seeded(`${mock.name} auction`);
  return (
    mock.page?.auction ?? {
      minutes: [15, 60, 240][Math.floor(random() * 3)],
      bidders: Math.max(6, Math.round(mock.holders * (0.05 + 0.1 * random()))),
      largest: round(0.03 + 0.12 * random(), 2),
    }
  );
}

const placeholderAbout = (name: string) => [
  `${name} is a mock token for building this page. Here its founders say what it is and what the trading fees pay for.`,
];

const isFoundedBy = (mock: { name: string; founders: MockFounder[] }, address: string) =>
  mock.founders.some((founder, index) => toFounder(founder, mock.name, index).address === address);

/** What a wallet launched before this token, or up to now. A launched token trades for good. */
function pastOf(address: string, before?: MockToken): TokenFounder["past"] {
  const launches = tokens.filter(
    (mock) => mock.age > (before?.age ?? 0) && isFoundedBy(mock, address),
  ).length;
  return { launches, trading: launches };
}

/** A launched token's page, or nothing when no token has this id. */
export function tokenDetails(id: string, now = Date.now()): TokenDetails | undefined {
  const mock = tokens.find((token) => idOf(token) === id.toLowerCase());
  if (!mock) return undefined;
  const page = mock.page ?? {};
  const random = seeded(`${mock.name} page`);
  const token = toToken(mock, now);
  const releaseDays = page.releaseDays ?? [0, 30, 60][Math.floor(random() * 3)];
  const founders = token.founders.map((founder, index): TokenFounder => ({
    ...founder,
    role: index === 0 ? "issuer" : "co-founder",
    share: page.shares?.[index] ?? round(0.01 + 0.035 * random(), 3),
    releaseDays: founder.lockDays > 0 ? releaseDays : 0,
    past: pastOf(founder.address, mock),
  }));
  // A pool's id in the exchange is a 32-byte hash, not an address.
  const pool = fakeAddress(`${mock.name} pool`, 64);
  return {
    ...token,
    state: "launched",
    founders,
    launchCap: units(Math.round(launchCap(mock))),
    trades24h: page.trades24h ?? Math.max(3, Math.round(mock.volume24h / (30 + 20 * random()))),
    liquidity: units(page.liquidity ?? Math.round(mock.marketCap * (0.35 + 0.1 * random()))),
    auction: toPastAuction(mock),
    similar: similarTo(token.id, now),
    factors: toFactors(mock.points),
    bonus: toBonus(mock),
    feeSplit: toFeeSplit(
      { ...mock, teamFee: page.teamFee },
      founders,
      mock.volume24h * TRADING_FEE * Math.max(1, (mock.age / DAY) * 1.77),
    ),
    activity: toActivity(mock, founders, now),
    topHolders: toHolders(mock, founders, pool),
    about: page.about ?? placeholderAbout(mock.name),
    edits: page.edits ?? 0,
    links: page.links ?? {},
    contracts: {
      pool,
      poolLock: fakeAddress("pool lock"),
      founderLocks: founders.some((founder) => founder.lockDays > 0)
        ? fakeAddress("founder locks")
        : undefined,
    },
  };
}

/** Each price the auction reached, the last one now: `path`, or steps drawn from the name. */
function toSteps(mock: MockAuction, now: number): AuctionDetails["steps"] {
  const elapsed = mock.window - mock.left;
  const started = now - elapsed;
  const random = seeded(`${mock.name} auction`);
  const rise = mock.marketCap / mock.startCap;
  const count = rise > 1 ? 6 : 0;
  const path =
    mock.path ??
    Array.from({ length: count }, (_, index): [number, number] => {
      const progress = (index + 0.4 + 0.5 * random()) / (count + 1);
      return [progress, mock.startCap * rise ** (progress ** 1.5)];
    });
  const steps: AuctionDetails["steps"] = [[started, mock.startCap]];
  for (const [progress, cap] of path) {
    steps.push([Math.round(started + progress * elapsed), Math.round(cap)]);
  }
  if (rise > 1) steps.push([Math.round(started + 0.98 * elapsed), mock.marketCap]);
  return steps;
}

/** The latest bids, each founder's own among them. */
function toBids(mock: MockAuction, founders: TokenFounder[], now: number): Activity[] {
  const random = seeded(`${mock.name} bids`);
  const count = Math.min(mock.bidders, ACTIVITY);
  const step = (mock.window - mock.left) / (count + 1);
  let ago = 0;
  return Array.from({ length: count }, (_, index): Activity => {
    ago += step * (0.2 + 0.8 * random());
    // The issuer bids first, so theirs is the oldest here.
    const founder = founders[count - 1 - index];
    return {
      id: `${mock.ticker}-bid-${index}`,
      at: new Date(now - ago).toISOString(),
      kind: "bid",
      who: founder ?? trader(mock, index, random),
      amount: founder?.bid ?? units(Math.round(2 + 80 * random() ** 2), mock.pair),
    };
  });
}

const findAuction = (id: string) => auctions.find((mock) => idOf(mock) === id.toLowerCase());

/** The page of a token in its auction, or nothing when none has this id. */
export function auctionDetails(id: string, now = Date.now()): AuctionDetails | undefined {
  const mock = findAuction(id);
  if (!mock) return undefined;
  const founders = mock.founders.map((founder, index): TokenFounder => ({
    ...toFounder(founder, mock.name, index),
    role: index === 0 ? "issuer" : "co-founder",
    share: founder.share,
    bid: units(founder.bid, mock.pair),
    releaseDays: founder.lockDays > 0 ? mock.releaseDays : 0,
    past: pastOf(toFounder(founder, mock.name, index).address),
  }));
  return {
    ...toAuction(mock, now),
    state: "auction",
    launch: "auction",
    known: knownMatch({ ...mock, chain: "monad" }),
    similar: similarTo(idOf(mock), now),
    lpSupport: mock.points[2] > 0,
    founders,
    raised: units(mock.raised, mock.pair),
    minimum: mock.minimum === undefined ? undefined : units(mock.minimum, mock.pair),
    newBidders: mock.newBidders,
    largest: mock.largest,
    marketCap: units(mock.marketCap, mock.pair),
    startCap: units(mock.startCap, mock.pair),
    steps: toSteps(mock, now),
    factors: toFactors(mock.points),
    bonus: toBonus(mock),
    feeSplit: toFeeSplit(mock, founders, 0),
    activity: toBids(mock, founders, now),
    about: mock.about ?? placeholderAbout(mock.name),
    edits: 0,
    links: mock.links ?? {},
    contracts: { auction: fakeAddress(`${mock.name} auction`), poolLock: fakeAddress("pool lock") },
  };
}

/** The latest first: refunds since the auction ended, then the bids in it. */
function toMissedActivity(mock: MockMissed, founders: TokenFounder[], now: number): Activity[] {
  const random = seeded(`${mock.name} refunds`);
  const amount = () => units(Math.round(2 + 80 * random() ** 2), mock.pair);
  const row = (kind: "bid" | "refund", index: number, ago: number): Activity => ({
    id: `${mock.ticker}-${kind}-${index}`,
    at: new Date(now - ago).toISOString(),
    kind,
    who: trader(mock, index, random),
    amount: amount(),
  });
  const claims = founders.filter((founder) => founder.refundedAt).length;
  const refunds = Array.from({ length: Math.min(4, mock.claimers - claims) }, (_, index) =>
    row("refund", index, (mock.ended * (index + 0.2 + 0.6 * random())) / 5),
  );
  const bids = Array.from({ length: Math.min(6, mock.bidders) }, (_, index) =>
    row("bid", index, mock.ended + (mock.window * (index + 0.2 + 0.6 * random())) / 7),
  );
  const own = founders.flatMap((founder, index): Activity[] => {
    if (!founder.bid) return [];
    const entry = { who: founder, amount: founder.bid };
    // Founders bid in the first minute, the issuer first.
    const at = new Date(now - mock.ended - mock.window + (index + 1) * 20_000).toISOString();
    const bid: Activity = { ...entry, id: `${mock.ticker}-founder-bid-${index}`, kind: "bid", at };
    if (!founder.refundedAt) return [bid];
    const id = `${mock.ticker}-founder-refund-${index}`;
    return [bid, { ...entry, id, kind: "refund", at: founder.refundedAt }];
  });
  return [...refunds, ...bids, ...own].sort((a, b) => b.at.localeCompare(a.at));
}

const findMissed = (id: string) => missed.find((mock) => idOf(mock) === id.toLowerCase());

/** The page of a token whose auction missed its minimum, or nothing when none has this id. */
export function missedDetails(id: string, now = Date.now()): MissedDetails | undefined {
  const mock = findMissed(id);
  if (!mock) return undefined;
  const founders = mock.founders.map((founder, index): TokenFounder => ({
    ...toFounder(founder, mock.name, index),
    role: index === 0 ? "issuer" : "co-founder",
    share: 0,
    bid: units(founder.bid, mock.pair),
    refundedAt:
      founder.refunded === undefined ? undefined : new Date(now - founder.refunded).toISOString(),
    releaseDays: 0,
    past: pastOf(toFounder(founder, mock.name, index).address),
  }));
  return {
    id: idOf(mock),
    state: "missed",
    chain: "monad",
    address: fakeAddress(mock.name),
    name: mock.name,
    ticker: mock.ticker,
    pair: mock.pair,
    bids: units(mock.bids, mock.pair),
    bidders: mock.bidders,
    raised: units(mock.raised, mock.pair),
    minimum: units(mock.minimum, mock.pair),
    claimed: units(mock.claimed, mock.pair),
    claimers: mock.claimers,
    startsAt: new Date(now - mock.ended - mock.window).toISOString(),
    launchesAt: new Date(now - mock.ended).toISOString(),
    founders,
    activity: toMissedActivity(mock, founders, now),
    about: mock.about ?? placeholderAbout(mock.name),
    edits: 0,
    links: mock.links ?? {},
    contracts: { auction: fakeAddress(`${mock.name} auction`) },
  };
}

/** Every token there is, launched or not. */
export function everyToken(now = Date.now()): PageToken[] {
  return [...tokens, ...auctions, ...missed].flatMap((mock) => toPage(mock, now) ?? []);
}

/** The tokens a wallet founded, alone or with others. Building every token's page to find them would be slow. */
export function tokensFoundedBy(address: string, now = Date.now()): PageToken[] {
  return [...tokens, ...auctions, ...missed]
    .filter((mock) => isFoundedBy(mock, address))
    .flatMap((mock) => toPage(mock, now) ?? []);
}

function toPage(mock: { name: string }, now: number): PageToken | undefined {
  const id = idOf(mock);
  return tokenDetails(id, now) ?? auctionDetails(id, now) ?? missedDetails(id, now);
}

/** The name of someone who only trades. */
export const traderName = (address: string) =>
  people.find((name) => fakeAddress(name) === address.toLowerCase());

const ranges = { "1h": HOUR, "24h": DAY, "7d": 7 * DAY } satisfies Record<
  Exclude<ChartRange, "all">,
  number
>;

/** Enough for a pixel or so of the widest chart each on a phone, and a smooth line on a desktop. */
const CHART_POINTS = 160;

/** A launched token's market cap over a range, back to its launch at most. */
export function tokenChart(
  id: string,
  range: ChartRange,
  now = Date.now(),
): TokenChart | undefined {
  const mock = tokens.find((token) => idOf(token) === id.toLowerCase());
  if (!mock) return undefined;
  const cap = capOverTime(mock);
  const launched = now - mock.age;
  const span = range === "all" ? mock.age : Math.min(mock.age, ranges[range]);
  const from = mock.age - span;
  return {
    points: Array.from({ length: CHART_POINTS }, (_, index) => {
      const at = from + (span * index) / (CHART_POINTS - 1);
      return [Math.round(launched + at), round(cap(at), 2)];
    }),
    launch: from === 0 ? { at: launched, marketCap: round(launchCap(mock), 2) } : undefined,
  };
}

/** What a connected wallet has: the Figma design's figures, for whichever wallet asks. */
export function walletBalances(id: string): WalletBalances | undefined {
  const token = tokens.find((mock) => idOf(mock) === id.toLowerCase());
  const pair = token ? "MON" : findAuction(id)?.pair;
  const held = BigInt(token?.held ?? 0) * 10n ** BigInt(TOKEN_DECIMALS);
  return pair && { pair: units(84.2, pair), token: held };
}

/** What a connected wallet has bid, for whichever wallet asks. */
export function walletBid(id: string, now = Date.now()): WalletBid | undefined {
  return auctionBid(id, now) ?? missedBid(id, now);
}

function missedBid(id: string, now: number): WalletBid | undefined {
  const mock = findMissed(id);
  const bid = mock?.walletBid;
  if (!mock || !bid) return undefined;
  return {
    at: new Date(now - mock.ended - 0.7 * mock.window).toISOString(),
    amount: units(bid.amount, mock.pair),
    // A missed minimum undoes what it spent and bought.
    spent: 0n,
    bought: 0n,
    refund:
      bid.refunded === undefined
        ? undefined
        : {
            at: new Date(now - bid.refunded).toISOString(),
            tx: fakeAddress(`${mock.name} refund`, 64),
          },
  };
}

function auctionBid(id: string, now: number): WalletBid | undefined {
  const mock = findAuction(id);
  const bid = mock?.walletBid;
  if (!mock || !bid) return undefined;
  return {
    at: new Date(now - 0.6 * (mock.window - mock.left)).toISOString(),
    amount: units(bid.amount, mock.pair),
    spent: units(bid.spent, mock.pair),
    bought: BigInt(bid.tokens) * 10n ** BigInt(TOKEN_DECIMALS),
    maxCap: bid.maxCap === undefined ? undefined : units(bid.maxCap, mock.pair),
  };
}
