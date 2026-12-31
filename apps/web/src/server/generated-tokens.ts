// More mock tokens, made up from their names, so that the page of every token
// (/tokens) has several pages to turn. They stay the same from one request to
// the next. They are quiet on purpose: older than a day, with few new holders
// and little volume, so Discover's first cards stay the ones written by hand
// (./tokens-mock.ts), which show each state.

import "server-only";
import type { MockToken } from "./tokens-mock";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

const firsts = [
  "Moon",
  "Velvet",
  "Paper",
  "Sunny",
  "Tiny",
  "Copper",
  "Midnight",
  "Fuzzy",
  "Gentle",
];
const seconds = [
  "Otter",
  "Teapot",
  "Lantern",
  "Noodle",
  "Cactus",
  "Pigeon",
  "Marble",
  "Radish",
  "Kite",
  "Walrus",
];

/** Every pair of the two lists; `seeded` gives numbers from 0 to 1 that repeat for a name. */
export function generateTokens(seeded: (seed: string) => () => number): MockToken[] {
  return firsts.flatMap((first) =>
    seconds.map((second) => generate(first, second, seeded(`${first} ${second} generated`))),
  );
}

function generate(first: string, second: string, random: () => number): MockToken {
  /** From `low` to `high`; a larger `lean` makes the low end more common. */
  const between = (low: number, high: number, lean = 1) => low + (high - low) * random() ** lean;
  const whole = (low: number, high: number, lean = 1) => Math.round(between(low, high, lean));
  const oneOf = <T>(options: T[]) => options[Math.floor(random() * options.length)];
  const change = (most: number) => Number(between(-most, most).toFixed(3));

  const lockDays = oneOf([0, 0, 0, 14, 30, 60, 90]);
  const auction = random() < 0.3;
  const holders = whole(12, 640, 2);
  return {
    name: `${first} ${second}`,
    ticker: `${first.slice(0, 2)}${second.slice(0, 2)}`.toUpperCase(),
    points: [
      lockDays && Math.round(8 + lockDays / 3.2),
      whole(8, 29),
      // What a pool's part of the fee can give (`supportPoints`).
      oneOf([0, 0, 6, 12, 15]),
      10,
    ],
    spread: auction ? whole(0, 5) : undefined,
    marketCap: whole(24, 380, 3) * 100,
    change1h: change(0.05),
    change24h: change(0.24),
    volume24h: whole(1, 30, 2) * 100,
    holders,
    holders24h: Math.min(holders, whole(0, 18, 2)),
    age: whole((1.1 * DAY) / MINUTE, (120 * DAY) / MINUTE, 2) * MINUTE,
    launch: auction ? "auction" : "instant",
    founders: Array.from({ length: oneOf([1, 1, 2, 3]) }, (_, index) => ({
      name: index === 0 && random() < 0.5 ? `${first}${second}.eth`.toLowerCase() : undefined,
      lockDays,
    })),
  };
}
