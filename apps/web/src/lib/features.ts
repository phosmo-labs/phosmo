// Feature flags, decided at build time from the client env (env.ts).

import { getRequestEvent, isServer, parseCookieHeader, serializeCookie } from "@solidjs/web";
import { env } from "virtual:solid-env/client";

import type { LaunchType } from "~/lib/token";

/**
 * Auction launches are on. Off, nothing offers or promotes them: Discover's
 * lane shows Top tokens instead, and the page of open auctions, the launch type
 * menu, what the score page and portfolio copy say of them, and zero auction
 * totals on wallet pages are gone. Facts on an existing auction token stay intact. Create and How it works
 * still name auctions as coming later. Components ask `useAuctions`
 * (components/app/auctions.tsx), not this.
 */
export const auctions = env.VITE_FEATURE_AUCTIONS;

/** The URL key that turns auctions on or off in development. */
const LANE_KEY = "lane";
/** Development only: keeps that choice for the pages whose URL doesn't name it. */
const LANE_COOKIE = "dev-lane";

const laneInUrl = (search: string) => new URLSearchParams(search).get(LANE_KEY);

/** The choice an earlier page saved, from the request on the server. */
function savedLane(): string | undefined {
  const cookies = isServer ? getRequestEvent()?.request.headers.get("cookie") : document.cookie;
  return parseCookieHeader(cookies)[LANE_COOKIE];
}

/**
 * Whether the app shows auctions, for a URL's search string. In development
 * `?lane=top` (off) or `?lane=auctions` (on) overrides the flag, to see either
 * without a rebuild, and `saveLane` keeps it for the next pages; any other
 * value goes back to the flag. A production build ignores both.
 */
export function showsAuctions(search: string): boolean {
  if (import.meta.env.DEV) {
    const lane = laneInUrl(search) ?? savedLane();
    if (lane === "top") return false;
    if (lane === "auctions") return true;
  }
  return auctions;
}

/** Development only, in the browser: saves the lane a URL names until the browser closes, or forgets it. */
export function saveLane(search: string): void {
  if (!import.meta.env.DEV) return;
  const lane = laneInUrl(search);
  if (lane === null) return;
  // oxlint-disable-next-line unicorn/no-document-cookie -- one plain preference cookie
  document.cookie =
    lane === "top" || lane === "auctions"
      ? serializeCookie(LANE_COOKIE, lane, { sameSite: "lax" })
      : serializeCookie(LANE_COOKIE, "", { maxAge: 0, sameSite: "lax" });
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
