// Feature flags, decided at build time from the client env (env.ts).

import { env } from "virtual:solid-env/client";

import type { LaunchType } from "~/lib/token";

/**
 * Auction launches are on: Discover's lane slot shows the open auctions.
 * Off, the slot shows Top tokens by 24h volume (docs/design/app-structure.md,
 * "Discover").
 */
export const auctions = env.VITE_FEATURE_AUCTIONS;

/** The URL key that picks the lane in development. */
const LANE_KEY = "lane";

/**
 * Whether Discover's lane shows the open auctions, for a URL's
 * search string. In development `?lane=top` or `?lane=auctions` overrides the
 * flag, to see either lane without a rebuild; a production build ignores it.
 */
export function showsAuctions(search: string): boolean {
  if (import.meta.env.DEV) {
    const lane = new URLSearchParams(search).get(LANE_KEY);
    if (lane === "top") return false;
    if (lane === "auctions") return true;
  }
  return auctions;
}

/** The URL key that opens both launch types in development. */
const TYPES_KEY = "types";

/**
 * The launch types Create lets a founder pick. With one there is nothing to
 * choose, so it is picked already; with both, nothing is until they do.
 * Auctions have no contract yet (docs/open-tasks.md, "Auction launch"). In
 * development `?types=both` opens them, to see Create with a choice to make.
 */
export function launchTypes(search: string): LaunchType[] {
  const both = import.meta.env.DEV && new URLSearchParams(search).get(TYPES_KEY) === "both";
  return both ? ["instant", "auction"] : ["instant"];
}

/** Development only: the search string that shows the other lane. */
export function otherLaneSearch(search: string): string {
  return `?${LANE_KEY}=${showsAuctions(search) ? "top" : "auctions"}`;
}
