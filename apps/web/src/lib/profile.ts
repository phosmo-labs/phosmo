// A wallet's public page: what it launched on Phosmo and how that went. Every
// field is something the indexer can read from the chain, or a name that points
// to the address (ENS). Today src/server/profile-mock.ts fills it. The query is
// `getProfile` in ./profile-queries.ts.

import { addressOnExplorer } from "~/lib/chains";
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
  /** A name that points to the address (ENS). */
  name?: string;
  picture?: string;
  /** The latest first; empty for a wallet that founded nothing. */
  founded: FoundedToken[];
};

/**
 * Where a wallet's page lives (src/routes/wallet/[address].tsx). By its
 * address, on every network: names can change hands, and a name's own page
 * (`/@mossy`) can lead here later without breaking these links. In lower case,
 * as wallets write addresses in mixed case: one wallet has one URL.
 */
export function walletHref(address: string): string {
  return `/wallet/${address.toLowerCase()}`;
}

/** The address a page's URL names, or nothing when it can't be one. */
export function walletFromParam(address = ""): string | undefined {
  return /^0x[\da-f]{40}$/i.test(address) ? address.toLowerCase() : undefined;
}

/** A site that shows any wallet by its address, and what someone finds there. */
type WalletViewer = { name: string; href: string; shows: string };

/**
 * Where to see what a wallet holds and does beyond Phosmo. Other sites show
 * that well and for every network, so its page leads there. Each was checked
 * to open any address on Monad without a wallet connected.
 */
export function walletViewers(address: string): WalletViewer[] {
  return [
    { ...addressOnExplorer("monad", address), shows: "Its transactions on Monad" },
    {
      name: "Uniswap",
      href: `https://app.uniswap.org/portfolio/${address}`,
      shows: "Its tokens on every network",
    },
  ];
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
