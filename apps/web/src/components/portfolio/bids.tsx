import { For } from "solid-js";

import { TokenPicture } from "~/components/discover/token-picture";
import { frame, row } from "~/components/discover/token-table";
import { Countdown } from "~/components/ui/countdown";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { hasStopped } from "~/lib/bid";
import { createPassed } from "~/lib/clock";
import { cn } from "~/lib/cn";
import { formatAmount } from "~/lib/format";
import type { RunningBid } from "~/lib/portfolio";
import { afterCountdown, minimumReached, pairDecimals } from "~/lib/token";

import { PortfolioSection, RowTitle, TokenCell, tokenCount } from "./section";

// The wallet's bids in countdowns that still run. What a stopped bid has left
// is a claim, further up; here the bid stays until its token launches.

export function Bids(props: { bids: RunningBid[] }) {
  return (
    <PortfolioSection title="Bids" note="in countdowns running now">
      <div class={cn(frame, "max-lg:hidden")}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead class="w-full first:pl-4">Token</TableHead>
              <TableHead numeric>Spent</TableHead>
              <TableHead numeric>Bought so far</TableHead>
              <TableHead numeric>Status</TableHead>
              <TableHead numeric class="last:pr-4">
                Launches in
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <For each={props.bids} keyed={(bid) => bid.token.id}>
              {(bid) => (
                <TableRow class={row}>
                  <TokenCell token={bid().token} />
                  <TableCell numeric class="pl-8">
                    <Spent bid={bid()} />
                  </TableCell>
                  <TableCell numeric class="pl-8">
                    {tokenCount(bid().bought)} {bid().token.ticker}
                  </TableCell>
                  <TableCell numeric class="pl-8">
                    <BidStatus bid={bid()} />
                  </TableCell>
                  <TableCell numeric class="pl-8 last:pr-4">
                    <TimeLeft bid={bid()} />
                  </TableCell>
                </TableRow>
              )}
            </For>
          </TableBody>
        </Table>
      </div>
      <ul class={cn(frame, "lg:hidden")}>
        <For each={props.bids} keyed={(bid) => bid.token.id}>
          {(bid) => (
            <li class={cn(row, "flex items-center gap-3 border-b border-border p-3 last:border-0")}>
              <TokenPicture token={bid().token} size="sm" />
              <div class="flex min-w-0 flex-1 flex-col gap-0.5 text-sm">
                <RowTitle token={bid().token}>
                  <span class="sr-only">Launches in </span>
                  <TimeLeft bid={bid()} />
                </RowTitle>
                <div class="flex justify-between gap-3 text-text-muted">
                  <span>
                    <Spent bid={bid()} /> spent
                  </span>
                  <BidStatus bid={bid()} />
                </div>
              </div>
            </li>
          )}
        </For>
      </ul>
    </PortfolioSection>
  );
}

/** "9.2 of 25 MON". */
function Spent(props: { bid: RunningBid }) {
  const text = (amount: bigint) =>
    formatAmount(amount, { decimals: pairDecimals[props.bid.token.pair], fractionDigits: 2 });
  return (
    <span class="whitespace-nowrap tabular-nums">
      {text(props.bid.spent)} of {text(props.bid.amount)}{" "}
      <span class="text-text-muted">{props.bid.token.pair}</span>
    </span>
  );
}

/** Whether the bid still buys; once the countdown is over, what comes next. */
function BidStatus(props: { bid: RunningBid }) {
  const over = createPassed(() => props.bid.token.launchesAt);
  const buying = () => !over() && !hasStopped(props.bid.token, props.bid);
  return (
    <span class={["whitespace-nowrap", buying() ? "text-text" : "text-text-muted"]}>
      {over()
        ? minimumReached(props.bid.token)
          ? "Claim after launch"
          : "Minimum missed"
        : buying()
          ? "Buying"
          : "Stopped buying"}
    </span>
  );
}

function TimeLeft(props: { bid: RunningBid }) {
  return (
    <Countdown
      to={props.bid.token.launchesAt}
      clock
      ended={afterCountdown(props.bid.token)}
      class="text-signal-countdown"
    />
  );
}
