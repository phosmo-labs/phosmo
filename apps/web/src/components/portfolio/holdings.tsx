import { For } from "solid-js";

import { TokenPicture } from "~/components/discover/token-picture";
import { frame, row } from "~/components/discover/token-table";
import { Amount } from "~/components/ui/amount";
import { PriceChange } from "~/components/ui/price";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { cn } from "~/lib/cn";
import { type Holding, holdingsTotals, holdingValue } from "~/lib/portfolio";
import { pairDecimals } from "~/lib/token";

import { PortfolioSection, RowTitle, TokenCell, tokenCount } from "./section";

// The tokens in the wallet, worth the most first. A founder's locked share
// isn't in the wallet, so it isn't here either.

export function Holdings(props: { holdings: Holding[] }) {
  return (
    <PortfolioSection title="Tokens" note="in your wallet">
      <div class={cn(frame, "max-lg:hidden")}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead class="w-full first:pl-4">Token</TableHead>
              <TableHead numeric>Amount</TableHead>
              <TableHead numeric>24h</TableHead>
              <TableHead numeric class="last:pr-4">
                Value
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <For each={props.holdings} keyed={(holding) => holding.token.id}>
              {(holding) => (
                <TableRow class={row}>
                  <TokenCell token={holding().token} />
                  <TableCell numeric>{tokenCount(holding().amount)}</TableCell>
                  <TableCell numeric class="pl-20">
                    <PriceChange value={holding().token.change24h} icon="triangle" />
                  </TableCell>
                  <TableCell numeric class="pl-20 last:pr-4">
                    <Value holding={holding()} />
                  </TableCell>
                </TableRow>
              )}
            </For>
          </TableBody>
        </Table>
      </div>
      <ul class={cn(frame, "lg:hidden")}>
        <For each={props.holdings} keyed={(holding) => holding.token.id}>
          {(holding) => (
            <li class={cn(row, "flex items-center gap-3 border-b border-border p-3 last:border-0")}>
              <TokenPicture token={holding().token} size="sm" />
              <div class="flex min-w-0 flex-1 flex-col gap-0.5 text-sm">
                <RowTitle token={holding().token}>
                  <Value holding={holding()} />
                </RowTitle>
                <div class="flex justify-between gap-3 text-text-muted">
                  <span class="tabular-nums">
                    {tokenCount(holding().amount)} {holding().token.ticker}
                  </span>
                  <span class="flex">
                    <span class="sr-only">24h change </span>
                    <PriceChange value={holding().token.change24h} icon="triangle" />
                  </span>
                </div>
              </div>
            </li>
          )}
        </For>
      </ul>
    </PortfolioSection>
  );
}

function Value(props: { holding: Holding }) {
  return (
    <Amount
      value={holdingValue(props.holding)}
      decimals={pairDecimals[props.holding.token.pair]}
      fractionDigits={2}
      padded
      symbol={props.holding.token.pair}
    />
  );
}

/** What they are worth together, beside the page's title: a line for each pair token. */
export function HoldingsTotal(props: { holdings: Holding[]; class?: string }) {
  return (
    <div class={props.class}>
      <p class="text-sm text-text-muted">Tokens you hold</p>
      <For each={holdingsTotals(props.holdings)} keyed={(total) => total.pair}>
        {(total) => (
          <p class="flex items-baseline gap-2 md:justify-end">
            <Amount
              value={total().value}
              decimals={pairDecimals[total().pair]}
              fractionDigits={2}
              padded
              symbol={total().pair}
              class="text-2xl font-semibold"
            />
            <span class="flex items-baseline gap-1 text-sm text-text-muted">
              <PriceChange value={total().change24h} icon="triangle" />
              24h
            </span>
          </p>
        )}
      </For>
    </div>
  );
}
