import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";

import { PairAmount } from "~/components/discover/token-card";
import { TokenPicture } from "~/components/discover/token-picture";
import { frame, row } from "~/components/discover/token-table";
import { Amount } from "~/components/ui/amount";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { cn } from "~/lib/cn";
import { formatPercent } from "~/lib/format";
import { type OwnLaunch, stillLocked, unlockDates, unlockedPart } from "~/lib/portfolio";
import { pairDecimals } from "~/lib/token";

import { PortfolioSection, RowTitle, TokenCell, tokenCount } from "./section";

// The tokens the wallet founded, alone or with others, apart from the ones it
// holds: what each is worth, what it earned in fees, and the founder's lock.
// Only founders have this section. What they can claim is with the other
// claims, so there is one place to look.

export function Launches(props: { launches: OwnLaunch[] }) {
  return (
    <PortfolioSection title="Your launches" note="tokens you founded">
      <div class={cn(frame, "max-lg:hidden")}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead class="w-full first:pl-4">Token</TableHead>
              <TableHead numeric>Market cap</TableHead>
              <TableHead numeric>Fees earned</TableHead>
              <TableHead numeric>Still locked</TableHead>
              <TableHead numeric>Unlocked so far</TableHead>
              <TableHead numeric class="last:pr-4">
                Unlocks
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <For each={props.launches} keyed={(launch) => launch.token.id}>
              {(launch) => (
                <TableRow class={row}>
                  <TokenCell token={launch().token} />
                  <TableCell numeric class="pl-5">
                    <MarketCap launch={launch()} />
                  </TableCell>
                  <TableCell numeric class="pl-5">
                    <Fees launch={launch()} />
                  </TableCell>
                  <TableCell numeric class="pl-5">
                    {tokenCount(stillLocked(launch()))}
                  </TableCell>
                  <TableCell numeric class="pl-5">
                    <span class="inline-flex items-center gap-1">
                      <UnlockBar launch={launch()} class="w-28" />
                      <span class="w-10 self-baseline">{unlockedText(launch())}</span>
                    </span>
                  </TableCell>
                  <TableCell numeric class="pl-5 last:pr-4">
                    {unlockDates(launch().lock)}
                  </TableCell>
                </TableRow>
              )}
            </For>
          </TableBody>
        </Table>
      </div>
      <ul class={cn(frame, "lg:hidden")}>
        <For each={props.launches} keyed={(launch) => launch.token.id}>
          {(launch) => (
            <li class={cn(row, "flex gap-3 border-b border-border p-3 last:border-0")}>
              <TokenPicture token={launch().token} size="sm" />
              <div class="flex min-w-0 flex-1 flex-col gap-0.5 text-sm">
                <RowTitle token={launch().token}>
                  <MarketCap launch={launch()} label="Market cap" />
                </RowTitle>
                <dl class="flex flex-col gap-0.5">
                  <Fact label="Fees earned">
                    <Fees launch={launch()} />
                  </Fact>
                  <Fact label="Still locked">{tokenCount(stillLocked(launch()))}</Fact>
                  <Fact label="Unlocks">
                    {unlockDates(launch().lock)}
                    <span class="sr-only">, {unlockedText(launch())} so far</span>
                  </Fact>
                </dl>
                <UnlockBar launch={launch()} class="mt-1.5 mb-1" />
              </div>
            </li>
          )}
        </For>
      </ul>
    </PortfolioSection>
  );
}

const unlockedText = (launch: OwnLaunch) => formatPercent(unlockedPart(launch.lock), 0);

function MarketCap(props: { launch: OwnLaunch; label?: string }) {
  return (
    <PairAmount
      value={props.launch.token.marketCap}
      pair={props.launch.token.pair}
      compact
      label={props.label}
      unitClass="text-text-muted"
    />
  );
}

function Fees(props: { launch: OwnLaunch }) {
  return (
    <Amount
      value={props.launch.fees}
      decimals={pairDecimals[props.launch.token.pair]}
      fractionDigits={1}
      padded
      symbol={props.launch.token.pair}
    />
  );
}

/** How much of the lock is free. Its figure or its dates always stand beside it. */
function UnlockBar(props: { launch: OwnLaunch; class?: string }) {
  return (
    <Show when={props.launch.lock.lockDays > 0}>
      <span
        aria-hidden="true"
        class={cn("block h-1.5 overflow-hidden rounded-full bg-track", props.class)}
      >
        <span
          style={{ width: `${unlockedPart(props.launch.lock) * 100}%` }}
          class="block h-full rounded-full bg-text-muted"
        />
      </span>
    </Show>
  );
}

function Fact(props: { label: string; children: JSX.Element }) {
  return (
    <div class="flex justify-between gap-3">
      <dt class="text-text-muted">{props.label}</dt>
      <dd class="tabular-nums">{props.children}</dd>
    </div>
  );
}
