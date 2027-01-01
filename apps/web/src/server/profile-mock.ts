// A wallet's page until the indexer exists: the mock tokens it founded
// (./tokens-mock.ts), so its page and theirs agree. ./wallets-mock.ts says
// which founders are the same wallet. Only src/lib/profile-queries.ts
// imports this.

import "server-only";
import type { FoundedToken, Profile } from "~/lib/profile";
import type { PageToken } from "~/lib/token";

import { tokensFoundedBy, traderName } from "./tokens-mock";

/** The token as the page of one of its founders shows it, or nothing for a wallet that isn't one. */
function toFounded(token: PageToken, address: string): FoundedToken | undefined {
  const founder = token.founders.find((candidate) => candidate.address === address);
  if (!founder) return undefined;
  const { id, chain, name, ticker, picture, color, pair } = token;
  const row = { id, chain, address: token.address, name, ticker, picture, color, pair };
  const shared = {
    share: founder.share,
    lock: { lockDays: founder.lockDays, releaseDays: founder.releaseDays },
    others: token.founders.filter((other) => other !== founder),
  };
  if (token.state === "missed") {
    return { ...shared, token: row, state: "missed", since: token.launchesAt };
  }
  const { known, similar, score, marketCap } = token;
  const scored = { ...shared, token: { ...row, known, similar }, score, marketCap };
  return token.state === "auction"
    ? { ...scored, state: "auction", since: token.startsAt }
    : {
        ...scored,
        state: "launched",
        since: token.launchedAt,
        auctionMinutes: token.auction?.minutes,
      };
}

/** Any address has a page; `address` is in lower case. */
export function walletProfile(address: string, now = Date.now()): Profile {
  const tokens = tokensFoundedBy(address, now);
  const self = tokens
    .flatMap((token) => token.founders)
    .find((founder) => founder.address === address && (founder.name ?? founder.picture));
  return {
    address,
    name: self?.name ?? traderName(address),
    picture: self?.picture,
    founded: tokens
      .flatMap((token) => toFounded(token, address) ?? [])
      .sort((a, b) => b.since.localeCompare(a.since)),
  };
}
