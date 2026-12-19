// Mock tokens for Discover until the indexer exists: the tokens of the Figma
// designs, launched and in countdown. Times are offsets from the request, so
// ages and countdowns stay live however long the dev server runs. Only
// src/lib/tokens.ts imports this; the indexer replaces it.

import "server-only";
import {
  type CountdownToken,
  type Founder,
  foundersLocked,
  type Pair,
  pairDecimals,
  STRONG_SCORE,
  sortOf,
  type Token,
  type TokenFilter,
  type TokenPage,
  type TokenSortKey,
} from "~/lib/token";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Whole units (or tenths) of the pair token in base units. */
const units = (amount: number, pair: Pair = "MON") =>
  BigInt(Math.round(amount * 10)) * 10n ** BigInt(pairDecimals[pair] - 1);

/** A stable, made-up address from a name (FNV-1a, stretched to 20 bytes). */
function fakeAddress(name: string): string {
  let hex = "";
  let hash = 0x811c9dc5;
  while (hex.length < 40) {
    for (const char of `${name}${hex.length}`) {
      hash ^= char.charCodeAt(0);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    hex += hash.toString(16).padStart(8, "0");
  }
  return `0x${hex.slice(0, 40)}`;
}

type MockFounder = { name?: string; address?: string; picture?: string; lockDays: number };

/** A picture of one flat colour, to test how founder rings hold up on it. */
const flat = (hex: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect width="1" height="1" fill="${hex}"/></svg>`)}`;

type MockToken = {
  name: string;
  ticker: string;
  /** A picture from public/mock-tokens/ (the Figma designs' art); none draws the letter. */
  art?: string;
  /** The picture's colour; tokens without a picture take one from their address. */
  color?: string;
  score: number;
  /** In whole units of the pair token. */
  marketCap: number;
  change1h: number;
  change24h: number;
  volume24h: number;
  holders: number;
  holders24h: number;
  /** How long ago it launched, in ms. */
  age: number;
  countdown: boolean;
  lpSupport: boolean;
  founders: MockFounder[];
};

const tokens: MockToken[] = [
  {
    name: "Fernling",
    ticker: "FERN",
    art: "moss",
    color: "#7fa23c",
    score: 84,
    marketCap: 231_400,
    change1h: 0.024,
    change24h: 0.217,
    volume24h: 48_200,
    holders: 2_310,
    holders24h: 140,
    age: 6 * DAY + 2 * HOUR,
    countdown: true,
    lpSupport: true,
    founders: [{ name: "mossy.eth", lockDays: 90 }, { lockDays: 60 }],
  },
  {
    name: "Hoot",
    ticker: "HOOT",
    art: "driftwood",
    color: "#d98b45",
    score: 81,
    marketCap: 108_200,
    change1h: -0.006,
    change24h: 0.031,
    volume24h: 21_500,
    holders: 1_204,
    holders24h: 96,
    age: 2 * DAY + 5 * HOUR,
    countdown: true,
    lpSupport: false,
    founders: [{ name: "barn.eth", lockDays: 30 }],
  },
  {
    name: "Glowworm",
    ticker: "GLOW",
    art: "lumen",
    color: "#2f7bff",
    score: 79,
    marketCap: 38_500,
    change1h: 0.011,
    change24h: 0.077,
    volume24h: 9_800,
    holders: 911,
    holders24h: 73,
    age: 5 * DAY + 3 * HOUR,
    countdown: true,
    lpSupport: true,
    founders: [{ address: "0x9c04e1b2c3d4e5f60718293a4b5c6d7e8f9071ab", lockDays: 180 }],
  },
  {
    name: "Mustard",
    ticker: "MUST",
    score: 71,
    marketCap: 67_100,
    change1h: 0.003,
    change24h: 0.049,
    volume24h: 7_400,
    holders: 802,
    holders24h: 57,
    age: 3 * DAY + 8 * HOUR,
    countdown: false,
    lpSupport: true,
    founders: [{ name: "dijon.eth", lockDays: 45 }, { lockDays: 45 }],
  },
  {
    name: "Skipstone",
    ticker: "SKIP",
    art: "pebble",
    color: "#8fa3b5",
    score: 62,
    marketCap: 21_400,
    change1h: 0.058,
    change24h: 0.124,
    volume24h: 5_600,
    holders: 312,
    holders24h: 48,
    age: 3 * HOUR + 20 * MINUTE,
    countdown: true,
    lpSupport: false,
    founders: [{ name: "skip.eth", lockDays: 0 }],
  },
  {
    name: "Quarry",
    ticker: "QRRY",
    score: 66,
    marketCap: 17_000,
    change1h: -0.004,
    change24h: 0.012,
    volume24h: 2_800,
    holders: 455,
    holders24h: 40,
    age: DAY + 6 * HOUR,
    countdown: false,
    lpSupport: false,
    founders: [{ lockDays: 30 }, { lockDays: 30 }],
  },
  {
    name: "Kindle",
    ticker: "KNDL",
    art: "ember-club",
    color: "#e8743b",
    score: 55,
    marketCap: 7_300,
    change1h: -0.031,
    change24h: -0.082,
    volume24h: 4_100,
    holders: 188,
    holders24h: 31,
    age: 9 * HOUR,
    countdown: false,
    lpSupport: true,
    founders: [{ name: "kindling.eth", lockDays: 0 }, { lockDays: 14 }],
  },
  {
    name: "Inkwell",
    ticker: "INK",
    art: "quill",
    color: "#d8c39a",
    score: 77,
    marketCap: 45_200,
    change1h: 0.002,
    change24h: 0.006,
    volume24h: 6_100,
    holders: 640,
    holders24h: 22,
    age: 4 * DAY + 11 * HOUR,
    countdown: true,
    lpSupport: true,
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
    score: 44,
    marketCap: 9_300,
    change1h: -0.019,
    change24h: -0.024,
    volume24h: 3_200,
    holders: 97,
    holders24h: 12,
    age: HOUR + 10 * MINUTE,
    countdown: false,
    lpSupport: false,
    founders: [{ address: "0x7a3f9d1e2b4c6a8e0f1d3b5c7e9a2b4d6f8ac21e", lockDays: 0 }],
  },
  {
    name: "Seagrass",
    ticker: "SGRS",
    score: 38,
    marketCap: 11_800,
    change1h: -0.046,
    change24h: -0.153,
    volume24h: 1_900,
    holders: 143,
    holders24h: 9,
    age: 12 * HOUR,
    countdown: false,
    lpSupport: false,
    founders: [{ lockDays: 0 }],
  },
  {
    name: "Comet Pals",
    ticker: "CMET",
    art: "nova-pals",
    color: "#c86bd9",
    score: 49,
    marketCap: 6_400,
    change1h: -0.009,
    change24h: -0.009,
    volume24h: 2_200,
    holders: 61,
    holders24h: 5,
    age: 40 * MINUTE,
    countdown: true,
    lpSupport: false,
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
    score: 29,
    marketCap: 2_900,
    change1h: -0.125,
    change24h: -0.31,
    volume24h: 900,
    holders: 44,
    holders24h: 2,
    age: 2 * HOUR + 15 * MINUTE,
    countdown: false,
    lpSupport: false,
    founders: [{ lockDays: 0 }],
  },
  // Founders with black, grey and white pictures, each once as the lead and
  // once dimmed, to check the rings separate them from the band.
  {
    name: "Basalt",
    ticker: "BSLT",
    score: 68,
    marketCap: 14_600,
    change1h: 0.017,
    change24h: 0.042,
    volume24h: 2_400,
    holders: 520,
    holders24h: 128,
    age: 5 * HOUR,
    countdown: false,
    lpSupport: true,
    founders: [
      { name: "obsidian.eth", picture: flat("#000000"), lockDays: 30 },
      { picture: flat("#ffffff"), lockDays: 30 },
    ],
  },
  {
    name: "Pewter",
    ticker: "PWTR",
    score: 57,
    marketCap: 8_900,
    change1h: 0.005,
    change24h: -0.018,
    volume24h: 1_700,
    holders: 340,
    holders24h: 112,
    age: 2 * DAY,
    countdown: false,
    lpSupport: false,
    founders: [
      { name: "tin.eth", picture: flat("#808080"), lockDays: 14 },
      { picture: flat("#000000"), lockDays: 0 },
    ],
  },
  {
    name: "Chalk",
    ticker: "CHLK",
    score: 61,
    marketCap: 5_200,
    change1h: 0.036,
    change24h: 0.093,
    volume24h: 1_100,
    holders: 270,
    holders24h: 104,
    age: 7 * HOUR,
    countdown: true,
    lpSupport: false,
    founders: [
      { name: "limestone.eth", picture: flat("#ffffff"), lockDays: 60 },
      { picture: flat("#808080"), lockDays: 60 },
    ],
  },
];

type MockCountdown = {
  name: string;
  ticker: string;
  pair: Pair;
  score: number;
  committed: number;
  committers: number;
  /** Countdown length and time left, in ms. */
  window: number;
  left: number;
};

const countdowns: MockCountdown[] = [
  {
    name: "Tidepool",
    ticker: "TIDE",
    pair: "MON",
    score: 74,
    committed: 4_820,
    committers: 38,
    window: 30 * MINUTE,
    left: 12 * MINUTE + 41_000,
  },
  {
    name: "Larkspur",
    ticker: "LARK",
    pair: "MON",
    score: 81,
    committed: 1_960,
    committers: 21,
    window: 15 * MINUTE,
    left: 3 * MINUTE + 12_000,
  },
  {
    name: "Bramble",
    ticker: "BRMB",
    pair: "USDC",
    score: 58,
    committed: 2_140,
    committers: 9,
    window: HOUR,
    left: 47 * MINUTE + 5_000,
  },
  {
    name: "Saltmarsh",
    ticker: "SALT",
    pair: "MON",
    score: 63,
    committed: 1_310,
    committers: 14,
    window: HOUR,
    left: 52 * MINUTE + 30_000,
  },
  {
    name: "Cinder",
    ticker: "CNDR",
    pair: "MON",
    score: 46,
    committed: 420,
    committers: 5,
    window: HOUR,
    left: 58 * MINUTE + 10_000,
  },
];

function toFounder(founder: MockFounder, token: string, index: number): Founder {
  return {
    address: founder.address ?? fakeAddress(`${token} founder ${index}`),
    name: founder.name,
    picture: founder.picture,
    lockDays: founder.lockDays,
  };
}

function toToken(mock: MockToken, now: number): Token {
  const address = fakeAddress(mock.name);
  return {
    id: `monad-${address}`,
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
    score: mock.score,
    launchedAt: new Date(now - mock.age).toISOString(),
    countdown: mock.countdown,
    lpSupport: mock.lpSupport,
    founders: mock.founders.map((founder, index) => toFounder(founder, mock.name, index)),
  };
}

function toCountdown(mock: MockCountdown, now: number): CountdownToken {
  const address = fakeAddress(`${mock.name} escrow`);
  const launchesAt = now + mock.left;
  return {
    id: `monad-${address}`,
    chain: "monad",
    address,
    name: mock.name,
    ticker: mock.ticker,
    pair: mock.pair,
    committed: units(mock.committed, mock.pair),
    committers: mock.committers,
    score: mock.score,
    startsAt: new Date(launchesAt - mock.window).toISOString(),
    launchesAt: new Date(launchesAt).toISOString(),
  };
}

/**
 * Whether a token matches the search: "$" looks at tickers only, anything
 * else at names, tickers and founder names.
 */
export function matchesSearch(token: Token, q: string): boolean {
  const query = q.trim().toLowerCase();
  if (!query) return true;
  const term = query.replace(/^[$@]/, "");
  if (!term) return true;
  const ticker = token.ticker.toLowerCase().includes(term);
  if (query.startsWith("$")) return ticker;
  const founder = token.founders.some((f) => f.name?.toLowerCase().startsWith(term));
  if (query.startsWith("@")) return founder;
  return token.name.toLowerCase().includes(term) || ticker || founder;
}

type Order = (a: Token, b: Token) => number;

const newest: Order = (a, b) => b.launchedAt.localeCompare(a.launchedAt);
const trending: Order = (a, b) => b.holders24h - a.holders24h || newest(a, b);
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

export function listTokens(filter: TokenFilter, limit: number, now = Date.now()): TokenPage {
  const sort = sortOf(filter);
  const sign = sort.dir === "desc" ? 1 : -1;
  const order: Order = (a, b) => sign * columns[sort.key](a, b) || trending(a, b);
  const matches = tokens
    .map((mock) => toToken(mock, now))
    .filter((token) => keep[filter.chip](token) && matchesSearch(token, filter.q))
    .sort(order);
  return { tokens: matches.slice(0, limit), total: matches.length };
}

/** The most traded tokens of the last 24 hours, for the lane when countdowns are off. */
export function topTokens(now = Date.now(), count = 8): Token[] {
  return tokens
    .map((mock) => toToken(mock, now))
    .sort((a, b) => byBigint(a.volume24h, b.volume24h))
    .slice(0, count);
}

/** Tokens in their countdown, launching soonest first. */
export function launchingSoon(now = Date.now()): CountdownToken[] {
  return countdowns
    .map((mock) => toCountdown(mock, now))
    .sort((a, b) => a.launchesAt.localeCompare(b.launchesAt));
}
