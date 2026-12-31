// A wallet's public page: what it launched on Phosmo and how that went. Every
// field is something the indexer can read from the chain, or a name that points
// to the address (ENS). Today src/server/profile-mock.ts fills it. The query is
// `getProfile` in ./profile-queries.ts.

import type { PortfolioToken } from "~/lib/portfolio";
import type { Founder, PageToken, Token, TokenFounder } from "~/lib/token";

/** A token the wallet founded, alone or with others, in the state it is in. */
export type FoundedToken = {
  token: PortfolioToken & Pick<Token, "known" | "similar">;
  state: PageToken["state"];
  /** ISO time it launched, its auction started, or its auction ended below the minimum. */
  since: string;
  /** How long the auction before its launch ran; none when it launched at once, or not yet. */
  auctionMinutes?: number;
  /** So far, while its auction runs. One that missed its minimum has neither. */
  score?: number;
  marketCap?: bigint;
  /** This wallet's part of the supply, as a fraction, and the lock on it. */
  share: number;
  lock: Pick<TokenFounder, "lockDays" | "releaseDays">;
  /** The other founders, as declared. */
  others: Founder[];
};

export type Profile = {
  address: string;
  /** An ENS name that points to the address. */
  name?: string;
  picture?: string;
  /** The latest first; empty for a wallet that founded nothing. */
  founded: FoundedToken[];
};

/**
 * Where a wallet's page lives (src/routes/wallet/[address].tsx). By its
 * address, on every network: names can change hands, and a name's own page
 * (`/@mossy`) can lead here later without breaking these links.
 */
export function walletHref(address: string): string {
  return `/wallet/${address}`;
}

/** The address a page's URL names, or nothing when it can't be one. */
export function walletFromParam(address = ""): string | undefined {
  return /^0x[\da-f]{40}$/i.test(address) ? address.toLowerCase() : undefined;
}

/** How many of the wallet's tokens are in each state. */
export function countStates(founded: FoundedToken[]): Record<FoundedToken["state"], number> {
  const counts = { launched: 0, auction: 0, missed: 0 };
  for (const { state } of founded) counts[state] += 1;
  return counts;
}

/** When the wallet launched its first token; nothing before that. */
export function firstLaunch(founded: FoundedToken[]): string | undefined {
  return founded
    .filter(({ state }) => state === "launched")
    .map(({ since }) => since)
    .sort()[0];
}
