// Mock tokens for Discover and the token page until the indexer exists: the
// tokens of the Figma designs, launched and in countdown. Times are offsets
// from the request, so ages and countdowns stay live however long the dev
// server runs. Only src/lib/tokens.ts imports this; the indexer replaces it.
//
// Made up here because nothing has settled it yet (docs/open-tasks.md): how
// much each factor can add to the score (`factorMax`).

import "server-only";
import {
  type Activity,
  type ChartRange,
  type CountdownToken,
  type FeeShare,
  type Founder,
  foundersLocked,
  type Holder,
  type Pair,
  pairDecimals,
  type Party,
  type ScoreFactorKey,
  STRONG_SCORE,
  sortOf,
  type Token,
  type TokenChart,
  type TokenDetails,
  type TokenFilter,
  type TokenFounder,
  type TokenPage,
  type TokenSortKey,
  TOTAL_SUPPLY,
  TRADING_FEE,
  type WalletBalances,
} from "~/lib/token";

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

/**
 * The most each factor adds, in the page's order: the figures of the Figma
 * design, not a decision. The quick-launch score's weights are still open.
 */
const factorMax = {
  share: 20,
  locks: 25,
  countdown: 15,
  spread: 15,
  support: 10,
  declared: 15,
} satisfies Record<ScoreFactorKey, number>;

/** Points per factor, in `factorMax`'s order. */
type Points = [
  share: number,
  locks: number,
  countdown: number,
  spread: number,
  support: number,
  declared: number,
];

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
  /** The issuer's launches before this one. */
  past?: { launches: number; trading: number };
  auction?: { minutes: number; bidders: number; largest: number };
  poolShare?: number;
  /** A team wallet's part of the trading fee. */
  teamFee?: number;
  about?: string[];
  edits?: number;
  links?: { x?: string; website?: string };
};

type MockToken = {
  name: string;
  ticker: string;
  /** A picture from public/mock-tokens/ (the Figma designs' art); none draws the letter. */
  art?: string;
  /** The picture's colour; tokens without a picture take one from their address. */
  color?: string;
  /** The score is their sum. */
  points: Points;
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
  founders: MockFounder[];
  page?: MockPage;
};

const tokens: MockToken[] = [
  {
    name: "Fernling",
    ticker: "FERN",
    art: "moss",
    color: "#7fa23c",
    points: [15, 18, 15, 11, 10, 15],
    marketCap: 231_400,
    change1h: 0.024,
    change24h: 0.217,
    volume24h: 48_200,
    holders: 2_310,
    holders24h: 140,
    age: 6 * DAY + 2 * HOUR,
    countdown: true,
    founders: [{ name: "mossy.eth", lockDays: 90 }, { lockDays: 60 }],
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
      past: { launches: 2, trading: 2 },
      auction: { minutes: 30, bidders: 212, largest: 0.04 },
      poolShare: 0.584,
      teamFee: 0.18,
      about: [
        "Fernling started as a sketch of a moss creature on a lamp post. Holders vote on the next sticker drop and get first access to the plush run.",
        "Every drop is posted with photos, so you can see what the fees paid for.",
      ],
      edits: 2,
      links: { x: "https://example.com/x/fernling", website: "https://example.com/fernling" },
    },
  },
  {
    name: "Hoot",
    ticker: "HOOT",
    art: "driftwood",
    color: "#d98b45",
    points: [18, 18, 15, 15, 0, 15],
    marketCap: 108_200,
    change1h: -0.006,
    change24h: 0.031,
    volume24h: 21_500,
    holders: 1_204,
    holders24h: 96,
    age: 2 * DAY + 5 * HOUR,
    countdown: true,
    founders: [{ name: "barn.eth", lockDays: 30 }],
  },
  {
    name: "Glowworm",
    ticker: "GLOW",
    art: "lumen",
    color: "#2f7bff",
    points: [16, 22, 15, 6, 5, 15],
    marketCap: 38_500,
    change1h: 0.011,
    change24h: 0.077,
    volume24h: 9_800,
    holders: 911,
    holders24h: 73,
    age: 5 * DAY + 3 * HOUR,
    countdown: true,
    founders: [{ address: "0x9c04e1b2c3d4e5f60718293a4b5c6d7e8f9071ab", lockDays: 180 }],
  },
  {
    name: "Mustard",
    ticker: "MUST",
    points: [19, 21, 0, 0, 10, 15],
    marketCap: 67_100,
    change1h: 0.003,
    change24h: 0.049,
    volume24h: 7_400,
    holders: 802,
    holders24h: 57,
    age: 3 * DAY + 8 * HOUR,
    countdown: false,
    founders: [{ name: "dijon.eth", lockDays: 45 }, { lockDays: 45 }],
  },
  {
    name: "Skipstone",
    ticker: "SKIP",
    art: "pebble",
    color: "#8fa3b5",
    points: [18, 0, 15, 14, 0, 15],
    marketCap: 21_400,
    change1h: 0.058,
    change24h: 0.124,
    volume24h: 5_600,
    holders: 312,
    holders24h: 48,
    age: 3 * HOUR + 20 * MINUTE,
    countdown: true,
    founders: [{ name: "skip.eth", lockDays: 0 }],
    page: { about: [] },
  },
  {
    name: "Quarry",
    ticker: "QRRY",
    points: [19, 19, 0, 0, 0, 15],
    marketCap: 17_000,
    change1h: -0.004,
    change24h: 0.012,
    volume24h: 2_800,
    holders: 455,
    holders24h: 40,
    age: DAY + 6 * HOUR,
    countdown: false,
    founders: [{ lockDays: 30 }, { lockDays: 30 }],
  },
  {
    name: "Kindle",
    ticker: "KNDL",
    art: "ember-club",
    color: "#e8743b",
    points: [15, 6, 0, 0, 10, 15],
    marketCap: 7_300,
    change1h: -0.031,
    change24h: -0.082,
    volume24h: 4_100,
    holders: 188,
    holders24h: 31,
    age: 9 * HOUR,
    countdown: false,
    founders: [{ name: "kindling.eth", lockDays: 0 }, { lockDays: 14 }],
  },
  {
    name: "Inkwell",
    ticker: "INK",
    art: "quill",
    color: "#d8c39a",
    points: [12, 23, 15, 7, 5, 15],
    marketCap: 45_200,
    change1h: 0.002,
    change24h: 0.006,
    volume24h: 6_100,
    holders: 640,
    holders24h: 22,
    age: 4 * DAY + 11 * HOUR,
    countdown: true,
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
    points: [18, 0, 0, 0, 0, 15],
    marketCap: 9_300,
    change1h: -0.019,
    change24h: -0.024,
    volume24h: 3_200,
    holders: 97,
    holders24h: 12,
    age: HOUR + 10 * MINUTE,
    countdown: false,
    founders: [{ address: "0x7a3f9d1e2b4c6a8e0f1d3b5c7e9a2b4d6f8ac21e", lockDays: 0 }],
  },
  {
    name: "Seagrass",
    ticker: "SGRS",
    points: [17, 0, 0, 0, 0, 15],
    marketCap: 11_800,
    change1h: -0.046,
    change24h: -0.153,
    volume24h: 1_900,
    holders: 143,
    holders24h: 9,
    age: 12 * HOUR,
    countdown: false,
    founders: [{ lockDays: 0 }],
  },
  {
    name: "Comet Pals",
    ticker: "CMET",
    art: "nova-pals",
    color: "#c86bd9",
    points: [6, 4, 15, 9, 0, 15],
    marketCap: 6_400,
    change1h: -0.009,
    change24h: -0.009,
    volume24h: 2_200,
    holders: 61,
    holders24h: 5,
    age: 40 * MINUTE,
    countdown: true,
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
    points: [14, 0, 0, 0, 0, 15],
    marketCap: 2_900,
    change1h: -0.125,
    change24h: -0.31,
    volume24h: 900,
    holders: 44,
    holders24h: 2,
    age: 2 * HOUR + 15 * MINUTE,
    countdown: false,
    founders: [{ lockDays: 0 }],
  },
  // Founders with black, grey and white pictures, each once as the lead and
  // once dimmed, to check the rings separate them from the band.
  {
    name: "Basalt",
    ticker: "BSLT",
    points: [20, 18, 0, 0, 10, 15],
    marketCap: 14_600,
    change1h: 0.017,
    change24h: 0.042,
    volume24h: 2_400,
    holders: 520,
    holders24h: 128,
    age: 5 * HOUR,
    countdown: false,
    founders: [
      { name: "obsidian.eth", picture: flat("#000000"), lockDays: 30 },
      { picture: flat("#ffffff"), lockDays: 30 },
    ],
  },
  {
    name: "Pewter",
    ticker: "PWTR",
    points: [17, 5, 0, 0, 0, 15],
    marketCap: 8_900,
    change1h: 0.005,
    change24h: -0.018,
    volume24h: 1_700,
    holders: 340,
    holders24h: 112,
    age: 2 * DAY,
    countdown: false,
    founders: [
      { name: "tin.eth", picture: flat("#808080"), lockDays: 14 },
      { picture: flat("#000000"), lockDays: 0 },
    ],
  },
  {
    name: "Chalk",
    ticker: "CHLK",
    points: [8, 19, 15, 4, 0, 15],
    marketCap: 5_200,
    change1h: 0.036,
    change24h: 0.093,
    volume24h: 1_100,
    holders: 270,
    holders24h: 104,
    age: 7 * HOUR,
    countdown: true,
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

/** The token page's id: the chain and the token's address. */
const idOf = (mock: MockToken) => `monad-${fakeAddress(mock.name)}`;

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
    score: mock.points.reduce((sum, points) => sum + points),
    launchedAt: new Date(now - mock.age).toISOString(),
    countdown: mock.countdown,
    lpSupport: mock.points[4] > 0,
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
function trader(mock: MockToken, index: number, random: () => number): Party {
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

/**
 * The fee's split: LP support's part, then the founders by their share, then a
 * team wallet. Half to the pool is the default, and takes all of LP support's
 * points here; how less scores isn't settled.
 */
function toFeeSplit(mock: MockToken, founders: TokenFounder[]): FeeShare[] {
  const support = mock.points[4] / 20;
  const team = mock.page?.teamFee ?? 0;
  const paid = mock.volume24h * TRADING_FEE * Math.max(1, (mock.age / DAY) * 1.77);
  const held = founders.reduce((sum, founder) => sum + founder.share, 0);
  let left = 1 - support - team;
  const split: Omit<FeeShare, "paid">[] = support > 0 ? [{ kind: "pool", share: support }] : [];
  founders.forEach((founder, index) => {
    const last = index === founders.length - 1;
    const share = last ? left : round(((1 - support - team) * founder.share) / held, 2);
    left = round(left - share, 2);
    split.push({ kind: "founder", to: founder, share });
  });
  if (team > 0) {
    split.push({ kind: "team", to: { address: fakeAddress(`${mock.name} team`) }, share: team });
  }
  return split.map((part) => ({ ...part, paid: units(Math.round(paid * part.share)) }));
}

const factorKeys = Object.keys(factorMax) as ScoreFactorKey[];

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
    past: (index === 0 && page.past) || { launches: 0, trading: 0 },
  }));
  // A pool's id in the exchange is a 32-byte hash, not an address.
  const pool = fakeAddress(`${mock.name} pool`, 64);
  return {
    ...token,
    founders,
    launchCap: units(Math.round(launchCap(mock))),
    trades24h: page.trades24h ?? Math.max(3, Math.round(mock.volume24h / (30 + 20 * random()))),
    liquidity: units(page.liquidity ?? Math.round(mock.marketCap * (0.35 + 0.1 * random()))),
    auction: mock.countdown
      ? (page.auction ?? {
          minutes: [15, 30, 60][Math.floor(random() * 3)],
          bidders: Math.max(6, Math.round(mock.holders * (0.05 + 0.1 * random()))),
          largest: round(0.03 + 0.12 * random(), 2),
        })
      : undefined,
    factors: factorKeys.map((key, index) => ({
      key,
      points: mock.points[index],
      max: factorMax[key],
    })),
    feeSplit: toFeeSplit(mock, founders),
    activity: toActivity(mock, founders, now),
    topHolders: toHolders(mock, founders, pool),
    about: page.about ?? [
      `${mock.name} is a mock token for building this page. Here its founders say what it is and what the trading fees pay for.`,
    ],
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
  return tokens.some((token) => idOf(token) === id.toLowerCase())
    ? { pair: units(84.2), token: 0n }
    : undefined;
}
