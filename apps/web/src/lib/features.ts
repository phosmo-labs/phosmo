// Feature flags, decided at build time from the client env (env.ts).

import { env } from "virtual:solid-env/client";

/**
 * Countdowns are live: Discover's lane slot shows the tokens launching soon.
 * Off, the slot shows Top tokens by 24h volume (docs/design/app-structure.md,
 * "Discover").
 */
export const countdowns = env.VITE_FEATURE_COUNTDOWNS;

/** The URL key that picks the lane in development. */
const LANE_KEY = "lane";

/**
 * Whether Discover's lane shows the tokens launching soon, for a URL's
 * search string. In development `?lane=top` or `?lane=soon` overrides the
 * flag, to see either lane without a rebuild; a production build ignores it.
 */
export function showsCountdowns(search: string): boolean {
  if (import.meta.env.DEV) {
    const lane = new URLSearchParams(search).get(LANE_KEY);
    if (lane === "top") return false;
    if (lane === "soon") return true;
  }
  return countdowns;
}

/** Development only: the search string that shows the other lane. */
export function otherLaneSearch(search: string): string {
  return `?${LANE_KEY}=${showsCountdowns(search) ? "top" : "soon"}`;
}
