// Feature flags, decided at build time from the client env (env.ts).

import { env } from "virtual:solid-env/client";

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

/** Development only: the search string that shows the other lane. */
export function otherLaneSearch(search: string): string {
  return `?${LANE_KEY}=${showsAuctions(search) ? "top" : "auctions"}`;
}
