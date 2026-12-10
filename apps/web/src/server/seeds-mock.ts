// Mock seeds for Discover until the indexer exists: a spread of presales in
// every stage, scored by the real formula from made-up sale terms. Times are
// offsets from the request, so the countdowns stay live however long the dev
// server runs. Only src/lib/seeds.ts imports this; the indexer replaces it.

import "server-only";
import {
  pastMinimum,
  type PlatformStats,
  type Seed,
  type SeedFilter,
  type SeedPage,
  type SeedStage,
  stageStatus,
} from "~/lib/seed";
import { type SaleTerms, summarizeScore } from "~/lib/seed-score";

const HOUR = 3_600_000;

/** Whole MON (or hundredths) in base units, 18 decimals. */
const mon = (amount: number) => BigInt(Math.round(amount * 100)) * 10n ** 16n;

// A few sets of terms, from generous to backers to barely bounded
// (concept, "Release defaults and bounds").
const terms = {
  // Long vesting, little MON at launch, declared founder buying.
  committed: {
    liquidityShare: 0.8,
    founderTokens: { share: 0.1, vesting: { cliffMonths: 3, linearMonths: 12 } },
    treasuryShare: 0,
    founderMon: { atLaunch: 0.1, streamMonths: 12 },
    declaredFounderBuying: 0.05,
  },
  // The wizard's defaults.
  defaults: {
    liquidityShare: 0.7,
    founderTokens: { share: 0.15, vesting: { cliffMonths: 1, linearMonths: 5 } },
    treasuryShare: 0,
    founderMon: { atLaunch: 0.3, streamMonths: 6 },
    declaredFounderBuying: 0,
  },
  // Short vesting, half the MON at launch, a treasury.
  quick: {
    liquidityShare: 0.6,
    founderTokens: { share: 0.15, vesting: { cliffMonths: 0, linearMonths: 3 } },
    treasuryShare: 0.05,
    founderMon: { atLaunch: 0.5, streamMonths: 3 },
    declaredFounderBuying: 0,
  },
  // Vesting off (allowed below 5%), all MON at launch: capped at Weak.
  noVesting: {
    liquidityShare: 0.5,
    founderTokens: { share: 0.04, vesting: null },
    treasuryShare: 0,
    founderMon: { atLaunch: 1, streamMonths: 1 },
    declaredFounderBuying: 0,
  },
  // A month of vesting, all MON at launch, the largest treasury.
  thin: {
    liquidityShare: 0.5,
    founderTokens: { share: 0.15, vesting: { cliffMonths: 0, linearMonths: 1 } },
    treasuryShare: 0.1,
    founderMon: { atLaunch: 1, streamMonths: 1 },
    declaredFounderBuying: 0,
  },
} satisfies Record<string, SaleTerms>;

type MockSeed = {
  name: string;
  ticker: string;
  stage: SeedStage;
  founders: string[];
  /** In whole MON. */
  committed: number;
  minimum: number;
  maximum: number;
  backers: number;
  backers24h: number;
  /** The logo colour. */
  color: string;
  /** A cover from public/mock-seeds/ (the Figma mockups' art), used as the icon too; none draws the placeholder. */
  art?: string;
  /** Hours from now: negative is past. Open and finalizing seeds close here, upcoming ones open. */
  at: number;
  /** Window length in hours; 72 (the default) when left out. */
  window?: number;
  /** Hours between go-live and the window opening. */
  lead?: number;
  terms: keyof typeof terms;
};

const mocks: MockSeed[] = [
  // Open
  {
    name: "Lumen",
    ticker: "LUMN",
    stage: "open",
    founders: ["mira", "kai", "juno"],
    committed: 412,
    minimum: 600,
    maximum: 1500,
    backers: 212,
    backers24h: 64,
    at: 14.4,
    terms: "defaults",
    color: "#4aa8ff",
    art: "lumen",
  },
  {
    name: "Driftwood",
    ticker: "DRFT",
    stage: "open",
    founders: ["tess"],
    committed: 1120,
    minimum: 800,
    maximum: 2000,
    backers: 530,
    backers24h: 96,
    at: 50,
    window: 120,
    terms: "committed",
    color: "#e8a46a",
    art: "driftwood",
  },
  {
    name: "Ember Club",
    ticker: "EMBR",
    stage: "open",
    founders: [
      "ada",
      "rio",
      "noor",
      "ezra",
      "lev",
      "ines",
      "omar",
      "pia",
      "sage",
      "theo",
      "uma",
      "vik",
    ],
    committed: 86,
    minimum: 500,
    maximum: 1200,
    backers: 41,
    backers24h: 22,
    at: 5.2,
    terms: "quick",
    color: "#ff7a2f",
    art: "ember-club",
  },
  {
    name: "Halcyon",
    ticker: "HALC",
    stage: "open",
    founders: ["wren", "otto"],
    committed: 300,
    minimum: 330,
    maximum: 900,
    backers: 150,
    backers24h: 4,
    at: 9.1,
    terms: "defaults",
    color: "#7ad0ff",
  },
  {
    name: "Kelp",
    ticker: "KELP",
    stage: "open",
    founders: ["finn"],
    committed: 22,
    minimum: 600,
    maximum: 1000,
    backers: 9,
    backers24h: 5,
    at: 74,
    window: 96,
    terms: "noVesting",
    color: "#37e2da",
  },
  {
    name: "Moss",
    ticker: "MOSS",
    stage: "open",
    founders: ["lark", "bo", "cyd", "dax"],
    committed: 2000,
    minimum: 1000,
    maximum: 2000,
    backers: 880,
    backers24h: 142,
    at: 19,
    terms: "committed",
    color: "#8fd16a",
    art: "moss",
  },
  {
    name: "Tidepool",
    ticker: "TIDE",
    stage: "open",
    founders: ["marlo", "jun"],
    committed: 640,
    minimum: 1000,
    maximum: 2500,
    backers: 260,
    backers24h: 3,
    at: 30,
    terms: "quick",
    color: "#5ec8b8",
  },
  {
    name: "Saffron",
    ticker: "SAFF",
    stage: "open",
    founders: ["sol", "nia", "eli"],
    committed: 150,
    minimum: 400,
    maximum: 800,
    backers: 70,
    backers24h: 41,
    at: 0.7,
    window: 48,
    terms: "defaults",
    color: "#ffa921",
  },
  {
    name: "Quill",
    ticker: "QUIL",
    stage: "open",
    founders: ["hale"],
    committed: 900,
    minimum: 700,
    maximum: 1800,
    backers: 310,
    backers24h: 18,
    at: 100,
    window: 168,
    terms: "thin",
    color: "#c9b28a",
    art: "quill",
  },
  {
    name: "Granite",
    ticker: "GRNT",
    stage: "open",
    founders: ["kit", "ren", "ash", "ivo", "may", "zed"],
    committed: 1300,
    minimum: 1200,
    maximum: 3000,
    backers: 402,
    backers24h: 31,
    at: 26,
    terms: "committed",
    color: "#d3b4f9",
  },
  // Finalizing: closed with the minimum met, finalize still to run
  {
    name: "Pebble",
    ticker: "PBBL",
    stage: "finalizing",
    founders: ["ola", "tam"],
    committed: 1450,
    minimum: 1000,
    maximum: 1500,
    backers: 512,
    backers24h: 38,
    at: -3,
    terms: "defaults",
    color: "#c7b9a6",
    art: "pebble",
  },
  // Upcoming
  {
    name: "Nova Pals",
    ticker: "NOVA",
    stage: "upcoming",
    founders: ["vera", "luz"],
    committed: 0,
    minimum: 500,
    maximum: 1200,
    backers: 0,
    backers24h: 0,
    at: 23.5,
    lead: 1,
    terms: "defaults",
    color: "#ff4fd8",
    art: "nova-pals",
  },
  {
    name: "Juniper",
    ticker: "JNPR",
    stage: "upcoming",
    founders: ["gus"],
    committed: 0,
    minimum: 900,
    maximum: 2000,
    backers: 0,
    backers24h: 0,
    at: 60,
    lead: 62,
    terms: "committed",
    color: "#9be15d",
  },
  // Launched: `at` is when the window closed
  {
    name: "Orbit",
    ticker: "ORBT",
    stage: "launched",
    founders: ["ray", "sky", "ivy", "max", "ned"],
    committed: 2400,
    minimum: 1200,
    maximum: 2400,
    backers: 1204,
    backers24h: 12,
    at: -49,
    terms: "committed",
    color: "#5aa9ff",
    art: "orbit",
  },
  {
    name: "Basalt",
    ticker: "BSLT",
    stage: "launched",
    founders: ["hugo", "lia", "pax"],
    committed: 900,
    minimum: 600,
    maximum: 1500,
    backers: 340,
    backers24h: 0,
    at: -145,
    terms: "defaults",
    color: "#b0b8c4",
  },
  {
    name: "Marlin",
    ticker: "MRLN",
    stage: "launched",
    founders: ["coby"],
    committed: 1500,
    minimum: 800,
    maximum: 1500,
    backers: 610,
    backers24h: 0,
    at: -290,
    terms: "quick",
    color: "#3fa7f5",
  },
  {
    name: "Starling",
    ticker: "STAR",
    stage: "launched",
    founders: ["aya", "bex", "cora", "dov", "esi", "fen", "gio", "hal"],
    committed: 3100,
    minimum: 2000,
    maximum: 4000,
    backers: 1530,
    backers24h: 0,
    at: -480,
    terms: "committed",
    color: "#ffd23f",
  },
  {
    name: "Copperleaf",
    ticker: "CPLF",
    stage: "launched",
    founders: ["jem", "kip"],
    committed: 760,
    minimum: 500,
    maximum: 1000,
    backers: 288,
    backers24h: 0,
    at: -31,
    terms: "defaults",
    color: "#e07a3f",
  },
  // Failed
  {
    name: "Cinder",
    ticker: "CNDR",
    stage: "missed",
    founders: ["bea", "cal", "dot", "eve", "fox"],
    committed: 180,
    minimum: 500,
    maximum: 700,
    backers: 96,
    backers24h: 0,
    at: -30,
    terms: "quick",
    color: "#fc3f79",
  },
  {
    name: "Wisp",
    ticker: "WISP",
    stage: "missed",
    founders: ["nyx"],
    committed: 120,
    minimum: 800,
    maximum: 1600,
    backers: 58,
    backers24h: 0,
    at: -72,
    terms: "noVesting",
    color: "#c3c9ff",
  },
  {
    name: "Rivet",
    ticker: "RVT",
    stage: "missed",
    founders: ["oz", "pim"],
    committed: 340,
    minimum: 1000,
    maximum: 2000,
    backers: 131,
    backers24h: 0,
    at: -216,
    terms: "quick",
    color: "#ff6b6b",
  },
  {
    name: "Lantern",
    ticker: "LNTN",
    stage: "refunding",
    founders: ["quin", "rue", "sid"],
    committed: 1200,
    minimum: 1000,
    maximum: 2000,
    backers: 455,
    backers24h: 0,
    at: -120,
    terms: "defaults",
    color: "#ffc857",
  },
];

/** A stable, made-up contract address from a name (FNV-1a, stretched to 20 bytes). */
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

/** Window timing from `at`: open and finalizing seeds close there, upcoming ones open there, finished ones closed there. */
function times(mock: MockSeed, now: number) {
  const window = (mock.window ?? 72) * HOUR;
  const lead = (mock.lead ?? 12) * HOUR;
  const at = now + mock.at * HOUR;
  const opensAt = mock.stage === "upcoming" ? at : at - window;
  const closesAt = mock.stage === "upcoming" ? at + window : at;
  return {
    createdAt: new Date(opensAt - lead).toISOString(),
    opensAt: new Date(opensAt).toISOString(),
    closesAt: new Date(closesAt).toISOString(),
    // Finalize ran within the hour after close.
    launchedAt: mock.stage === "launched" ? new Date(closesAt + HOUR / 2).toISOString() : undefined,
  };
}

function toSeed(mock: MockSeed, now: number): Seed {
  const address = fakeAddress(mock.name);
  return {
    id: `monad-${address}`,
    name: mock.name,
    ticker: mock.ticker,
    chain: "monad",
    kind: "presale",
    stage: mock.stage,
    address,
    founders: mock.founders.length,
    founderHandles: mock.founders,
    committed: mon(mock.committed),
    minimum: mon(mock.minimum),
    maximum: mon(mock.maximum),
    backers: mock.backers,
    backers24h: mock.backers24h,
    ...times(mock, now),
    color: mock.color,
    cover: mock.art && `/mock-seeds/${mock.art}.jpg`,
    icon: mock.art && `/mock-seeds/${mock.art}.jpg`,
    score: summarizeScore(terms[mock.terms]),
  };
}

/**
 * Whether a seed matches the search: "$" looks at tickers only, "@" at
 * founder handles only, anything else at all three.
 */
export function matchesSearch(seed: Seed, q: string): boolean {
  const query = q.trim().toLowerCase();
  if (!query) return true;
  const term = query.replace(/^[$@]/, "");
  if (!term) return true;
  const ticker = seed.ticker.toLowerCase().includes(term);
  const handle = seed.founderHandles.some((h) => h.toLowerCase().startsWith(term));
  if (query.startsWith("$")) return ticker;
  if (query.startsWith("@")) return handle;
  return seed.name.toLowerCase().includes(term) || ticker || handle;
}

const sorters = {
  backers24h: (a: Seed, b: Seed) =>
    b.backers24h - a.backers24h || b.createdAt.localeCompare(a.createdAt),
  newest: (a: Seed, b: Seed) => b.createdAt.localeCompare(a.createdAt),
} satisfies Record<SeedFilter["sort"], (a: Seed, b: Seed) => number>;

export function listSeeds(filter: SeedFilter, now = Date.now()): SeedPage {
  const matches = mocks
    .map((mock) => toSeed(mock, now))
    .filter(
      (seed) =>
        seed.kind === filter.kind &&
        (filter.status === "all" ||
          (filter.status === "past-minimum"
            ? pastMinimum(seed)
            : stageStatus[seed.stage] === filter.status)) &&
        (filter.chain === "all" || seed.chain === filter.chain) &&
        matchesSearch(seed, filter.q),
    )
    .sort(sorters[filter.sort]);
  return { seeds: matches.slice(0, filter.limit), total: matches.length };
}

/** The indexer's platform-wide totals; fixed numbers until it exists. */
export function platformStats(): PlatformStats {
  return { committed: mon(48_210), launched: 126, refunded: 31, backers: 9_804 };
}
