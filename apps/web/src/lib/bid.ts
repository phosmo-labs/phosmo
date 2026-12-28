// What a bid in a countdown would buy, and where a wallet's bid stands. The
// auction's price is kept as a market cap, like every price in the app: the
// supply never changes, so one says the other.

import { fromDecimal } from "~/lib/format";
import {
  type CountdownDetails,
  type Pair,
  pairDecimals,
  TOKEN_DECIMALS,
  TOTAL_SUPPLY,
  type WalletBid,
} from "~/lib/token";

const supply = TOTAL_SUPPLY * 10n ** BigInt(TOKEN_DECIMALS);

/**
 * Tokens for an amount at the price now, in base units. An estimate: a bid
 * buys bit by bit until launch, and the price can rise on the way.
 */
export function quoteBid(marketCap: bigint, amount: bigint): bigint {
  return marketCap > 0n ? (amount * supply) / marketCap : 0n;
}

/** The digits a price per token can have after the point: a market cap of one base unit still shows. */
export const priceDecimals = (pair: Pair) => pairDecimals[pair] + String(TOTAL_SUPPLY).length - 1;

/** The market cap at a price per token, the way back from `priceFromCap`. */
export const capFromPrice = (price: string, pair: Pair) => fromDecimal(price, priceDecimals(pair));

/** What a bid paid for each token so far, as a market cap; nothing before it has bought. */
export function averageCap(bid: Pick<WalletBid, "spent" | "bought">): bigint | undefined {
  return bid.bought > 0n ? (bid.spent * supply) / bid.bought : undefined;
}

/** Whether the price passed the bid's highest price. It can't fall, so such a bid never buys again. */
export function hasStopped(
  token: Pick<CountdownDetails, "marketCap">,
  bid: Pick<WalletBid, "maxCap">,
): boolean {
  return bid.maxCap !== undefined && token.marketCap > bid.maxCap;
}
