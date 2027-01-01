// The order of the page of open auctions (routes/auctions.tsx), and where its
// URL keeps it. Auctions are few, since each is over within hours, so the page
// has all of them and sorts them itself: another order needs no answer from
// the server.

import { type AuctionToken, pairDecimals, type TokenView } from "~/lib/token";

export type AuctionOrder = "ending" | "opened" | "bids";

type OrderOption = {
  value: AuctionOrder;
  label: string;
  /** What the label leaves open. */
  tip?: string;
  /** For screen readers, after "12 auctions, ". */
  sorted: string;
};

/** The orders, each a chip and a column of the table; the first is the default. */
export const auctionOrders = [
  { value: "ending", label: "Ending soon", sorted: "ending soonest first" },
  { value: "opened", label: "Just opened", sorted: "latest opened first" },
  {
    value: "bids",
    label: "Most bids",
    tip: "The most bid in total, by everyone together.",
    sorted: "most bid first",
  },
] as const satisfies OrderOption[];

/** How the page opens: a few auctions to look at, as on Discover. */
export const auctionsView: TokenView = "cards";

const ORDER_KEY = "order";

/** The order in a URL's search string; anything unknown is the default. */
export function auctionOrderFromSearch(search: string): AuctionOrder {
  const value = new URLSearchParams(search).get(ORDER_KEY);
  return auctionOrders.find((order) => order.value === value)?.value ?? auctionOrders[0].value;
}

/** The query change for an order: the default drops its key. */
export function queryForAuctionOrder(order: AuctionOrder): Record<string, string | undefined> {
  return { [ORDER_KEY]: order === auctionOrders[0].value ? undefined : order };
}

/** As if a MON and a USDC were worth the same: the mock data has no price to compare them by. */
const amountBid = ({ bids, pair }: AuctionToken) => bids * 10n ** BigInt(18 - pairDecimals[pair]);

type Order = (a: AuctionToken, b: AuctionToken) => number;

const soonest: Order = (a, b) =>
  Date.parse(a.launchesAt) - Date.parse(b.launchesAt) || a.id.localeCompare(b.id);

// A tie goes to the one that ends first.
const orders = {
  ending: soonest,
  opened: (a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt) || soonest(a, b),
  bids: (a, b) => {
    const [one, other] = [amountBid(a), amountBid(b)];
    return one === other ? soonest(a, b) : one > other ? -1 : 1;
  },
} satisfies Record<AuctionOrder, Order>;

/** Whether an auction still takes bids at a moment, in Unix ms. */
export const isOpen = (token: AuctionToken, at: number) => Date.parse(token.launchesAt) > at;

/** The auctions in an order, without those that were over by `since`. */
export function arrangeAuctions(
  tokens: AuctionToken[],
  order: AuctionOrder,
  since: number,
): AuctionToken[] {
  return tokens.filter((token) => isOpen(token, since)).sort(orders[order]);
}
