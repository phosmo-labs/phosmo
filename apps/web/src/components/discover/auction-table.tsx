import { For, Show } from "solid-js";

import { Countdown } from "~/components/ui/countdown";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { TimeAgo } from "~/components/ui/time-ago";
import type { AuctionOrder } from "~/lib/auctions";
import { cn } from "~/lib/cn";
import { formatCount } from "~/lib/format";
import type { AuctionToken } from "~/lib/token";

import { Bidders } from "./auction-card";
import { CardScore } from "./card-score";
import { PairAmount } from "./token-card";
import { TokenPicture } from "./token-picture";
import { frame, NameCell, phoneRow, row, RowName } from "./token-table";

// The open auctions as a table, in the look of the tokens' one
// (token-table.tsx): from lg up a table, below it a list of two-line rows.
// An auction has no market cap, volume or holders yet, so its columns are its
// own: the time left, what was bid, by how many, and when it opened. Each
// order of the page is a column, lit in the header, and its header picks it.

/** The time left, in the card's colour. Once over, it says so in the same place. */
function TimeLeft(props: { token: AuctionToken; class?: string }) {
  return (
    <Countdown
      to={props.token.launchesAt}
      clock
      ended="Launching"
      suffix={<span class="sr-only"> left</span>}
      class={cn("font-semibold text-accent-text", props.class)}
    />
  );
}

type AuctionTableProps = {
  tokens: AuctionToken[];
  order: AuctionOrder;
  onOrder: (order: AuctionOrder) => void;
  class?: string;
};

export function AuctionTable(props: AuctionTableProps) {
  // An order runs one way only, so its header has nothing to turn round.
  const OrderHead = (head: {
    order: AuctionOrder;
    dir: "ascending" | "descending";
    label: string;
    tip?: string;
    class?: string;
  }) => (
    <TableHead
      numeric
      class={head.class}
      sort={props.order === head.order ? head.dir : undefined}
      onSort={() => props.onOrder(head.order)}
      tip={head.tip}
    >
      {head.label}
    </TableHead>
  );
  return (
    <div class={cn(frame, props.class)}>
      {/* Fewer columns than the tokens' table, so they stand further apart. */}
      <Table class="xl:[&_td]:px-5 xl:[&_th]:px-5">
        <TableHeader>
          <TableRow>
            <TableHead class="w-full first:pl-4">Token</TableHead>
            <TableHead title="The score so far: it can change until launch">Score</TableHead>
            {/* As wide as "Launching", which takes the clock's place. */}
            <OrderHead order="ending" dir="ascending" label="Time left" class="min-w-27" />
            <OrderHead order="bids" dir="descending" label="Bids" tip="All bids added up" />
            <TableHead numeric>Bidders</TableHead>
            <OrderHead
              order="opened"
              dir="ascending"
              label="Opened"
              tip="How long ago the auction opened"
              class="last:pr-4"
            />
          </TableRow>
        </TableHeader>
        <TableBody>
          <For each={props.tokens} keyed={(token) => token.id}>
            {(token) => (
              <TableRow class={row}>
                <NameCell token={token()} />
                <TableCell>
                  <CardScore score={token().score} soFar class="gap-1.5 font-semibold" />
                </TableCell>
                <TableCell numeric>
                  <TimeLeft token={token()} />
                </TableCell>
                <TableCell numeric>
                  <PairAmount
                    value={token().bids}
                    pair={token().pair}
                    compact
                    unitClass="text-text-muted"
                  />
                </TableCell>
                <TableCell numeric>{formatCount(token().bidders)}</TableCell>
                <TableCell numeric class="last:pr-4">
                  <TimeAgo from={token().startsAt} short class="text-[0.8125rem] text-text-muted" />
                </TableCell>
              </TableRow>
            )}
          </For>
        </TableBody>
      </Table>
    </div>
  );
}

/**
 * The table on a phone: the name and the time left, then the score, what was
 * bid and by how many. By the latest opened it says when that was too.
 */
export function AuctionRows(props: {
  tokens: AuctionToken[];
  order: AuctionOrder;
  class?: string;
}) {
  return (
    <ul class={cn(frame, props.class)}>
      <For each={props.tokens} keyed={(token) => token.id}>
        {(token) => (
          <li class={phoneRow}>
            <TokenPicture token={token()} size="sm" />
            <div class="flex min-w-0 flex-1 flex-col gap-1.25">
              <div class="flex items-center justify-between gap-2">
                <RowName token={token()} />
                <TimeLeft token={token()} class="shrink-0 text-sm leading-4.25" />
              </div>
              <div class="flex h-4 items-center justify-between gap-2 text-[0.8125rem] leading-4 max-[22.5rem]:gap-1.5">
                <div class="flex min-w-0 items-center gap-2 max-[22.5rem]:gap-1.5">
                  <CardScore score={token().score} soFar class="gap-1.5 font-semibold" />
                  <Show when={props.order === "opened"}>
                    <span class="truncate text-xs text-text-muted">
                      <span class="max-[22.5rem]:sr-only">Opened </span>
                      <TimeAgo from={token().startsAt} />
                    </span>
                  </Show>
                </div>
                <p class="flex shrink-0 items-center gap-2.5 max-[22.5rem]:gap-1.5">
                  <PairAmount
                    value={token().bids}
                    pair={token().pair}
                    compact
                    label="Bids"
                    unitClass="text-text-muted"
                    class="font-medium"
                  />
                  <Bidders count={token().bidders} />
                </p>
              </div>
            </div>
          </li>
        )}
      </For>
    </ul>
  );
}
