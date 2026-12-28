// A mock wallet's portfolio until the contracts and the indexer exist, the
// same for whichever wallet asks. It is put together from the mock tokens
// (./tokens-mock.ts), so a token's page and this one agree on what the wallet
// holds, bid and founded. Only src/lib/tokens.ts imports it.

import "server-only";
import { hasStopped } from "~/lib/bid";
import {
  type Claim,
  type Holding,
  holdingValue,
  type OwnLaunch,
  type Portfolio,
  type PortfolioToken,
  type RunningBid,
  unlockedPart,
} from "~/lib/portfolio";
import {
  minimumReached,
  pairDecimals,
  type Token,
  TOKEN_DECIMALS,
  TOTAL_SUPPLY,
  tokenId,
} from "~/lib/token";

import {
  countdownDetails,
  launchingSoon,
  listTokens,
  tokenDetails,
  walletBalances,
  walletBid,
} from "./tokens-mock";

const whole = (tokens: number) => BigInt(tokens) * 10n ** BigInt(TOKEN_DECIMALS);
/** Tenths of MON in base units. */
const mon = (amount: number) =>
  BigInt(Math.round(amount * 10)) * 10n ** BigInt(pairDecimals.MON - 1);

/**
 * The tokens the wallet founded, by which founder it is: the ones without a
 * name. `claimed` is what it already took of its unlocked share, `waiting` the
 * fees it hasn't claimed yet.
 */
const founded = [
  { name: "Juniper", founder: 0, claimed: whole(6_000_000), waiting: mon(41.8) },
  { name: "Fernling", founder: 1, claimed: 0n, waiting: 0n },
];

const ROCKROSE = "0x3d192191d3c0212500c20ff8cdc01efcaf27eb3f";

/** Its countdown missed the minimum raise, so no list has it. */
const rockrose: PortfolioToken = {
  id: tokenId({ chain: "monad", address: ROCKROSE }),
  chain: "monad",
  address: ROCKROSE,
  name: "Rockrose",
  ticker: "ROCK",
  pair: "MON",
};

const toRow = (token: PortfolioToken): PortfolioToken => ({
  id: token.id,
  chain: token.chain,
  address: token.address,
  name: token.name,
  ticker: token.ticker,
  picture: token.picture,
  color: token.color,
  pair: token.pair,
});

function toHoldings(tokens: Token[]): Holding[] {
  return tokens
    .map((token) => ({
      token: { ...toRow(token), marketCap: token.marketCap, change24h: token.change24h },
      amount: walletBalances(token.id)?.token ?? 0n,
    }))
    .filter((holding) => holding.amount > 0n)
    .sort((a, b) => Number(holdingValue(b) - holdingValue(a)));
}

function toBids(now: number): RunningBid[] {
  return launchingSoon(now).flatMap(({ id }) => {
    const token = countdownDetails(id, now);
    const bid = walletBid(id);
    if (!token || !bid) return [];
    const { marketCap, raised, minimum, launchesAt } = token;
    return [
      {
        token: { ...toRow(token), marketCap, raised, minimum, launchesAt },
        amount: bid.amount,
        spent: bid.spent,
        bought: bid.bought,
        maxCap: bid.maxCap,
      },
    ];
  });
}

/** The tokens the wallet founded, and what waits for it from each. */
function toLaunches(tokens: Token[], now: number): { launches: OwnLaunch[]; claims: Claim[] } {
  const launches: OwnLaunch[] = [];
  const claims: Claim[] = [];
  for (const { name, founder: index, claimed, waiting } of founded) {
    const listed = tokens.find((token) => token.name === name);
    const token = listed && tokenDetails(listed.id, now);
    const founder = token?.founders[index];
    if (!token || !founder) continue;
    const row = toRow(token);
    const paid = token.feeSplit.find((part) => part.to?.address === founder.address)?.paid ?? 0n;
    const lock = {
      launchedAt: token.launchedAt,
      lockDays: founder.lockDays,
      releaseDays: founder.releaseDays,
    };
    // In tenths of a percent of the supply, as the mock's shares are set.
    const share =
      (whole(Number(TOTAL_SUPPLY)) * BigInt(Math.round(founder.share * 1_000))) / 1_000n;
    launches.push({
      token: { ...row, marketCap: token.marketCap },
      fees: paid + waiting,
      share,
      lock,
    });
    const free = (share * BigInt(Math.floor(unlockedPart(lock, now) * 1e6))) / 1_000_000n;
    if (free > claimed) {
      claims.push({
        id: `${row.id}-unlocked`,
        kind: "unlocked",
        token: row,
        tokens: free - claimed,
      });
    }
    if (waiting > 0n) {
      claims.push({ id: `${row.id}-fees`, kind: "fees", token: row, amount: waiting });
    }
  }
  return { launches, claims };
}

/** What a connected wallet has, what waits for it first: money back, then what it bought, then a founder's. */
export function walletPortfolio(now = Date.now()): Portfolio {
  const { tokens } = listTokens({ chip: "top", launch: "all", q: "" }, Infinity, now);
  const bids = toBids(now);
  const own = toLaunches(tokens, now);
  const claims: Claim[] = [
    { id: `${rockrose.id}-refund`, kind: "refund", token: rockrose, amount: mon(25) },
  ];
  for (const bid of bids) {
    // What a stopped bid has left can be taken back once the minimum is reached.
    if (hasStopped(bid.token, bid) && minimumReached(bid.token)) {
      claims.push({
        id: `${bid.token.id}-unspent`,
        kind: "unspent",
        token: toRow(bid.token),
        amount: bid.amount - bid.spent,
      });
    }
  }
  const comet = tokens.find((token) => token.name === "Comet Pals");
  if (comet) {
    claims.push({
      id: `${comet.id}-bought`,
      kind: "bought",
      token: toRow(comet),
      tokens: whole(2_640_000),
      amount: mon(3.1),
    });
  }
  return {
    claims: [...claims, ...own.claims],
    bids,
    launches: own.launches,
    holdings: toHoldings(tokens),
  };
}
