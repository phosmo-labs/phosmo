import type { JSX } from "@solidjs/web";
import { createUniqueId, Show } from "solid-js";

import { NameHintIcon } from "~/components/app/name-hint";
import { TokenLink } from "~/components/discover/token-link";
import { TokenPicture } from "~/components/discover/token-picture";
import { rowLink } from "~/components/discover/token-table";
import { cn } from "~/lib/cn";
import { formatAmount } from "~/lib/format";
import type { PortfolioToken } from "~/lib/portfolio";
import { type Token, TOKEN_DECIMALS } from "~/lib/token";

// What the portfolio's lists share: a heading over a list, the token at the
// start of a row, and amounts. From lg up a list is a table; below, rows of
// two lines or more, as on Discover.

/** A list under its heading, with a few words beside it. */
export function PortfolioSection(props: { title: string; note?: string; children: JSX.Element }) {
  const id = createUniqueId();
  return (
    <section aria-labelledby={id} class="flex min-w-0 flex-col gap-3">
      <div class="flex items-baseline gap-2">
        <h2 id={id} class="text-lg font-semibold">
          {props.title}
        </h2>
        <Show when={props.note}>
          <p class="text-sm text-text-muted">{props.note}</p>
        </Show>
      </div>
      {props.children}
    </section>
  );
}

/** With what its name may be mistaken for, where the list knows it. */
type RowToken = PortfolioToken & Pick<Token, "known" | "similar">;

/** A table row's first cell: the token, whose link covers the row. */
export function TokenCell(props: { token: RowToken }) {
  return (
    <th scope="row" class="h-14 max-w-0 pr-3 text-left font-normal first:pl-4">
      <span class="flex items-center gap-3">
        <TokenPicture token={props.token} size="xs" />
        <span class="flex min-w-0 flex-col">
          <span class="flex min-w-0 items-center gap-1.5">
            <TokenLink token={props.token} class={cn(rowLink, "flex min-w-0")}>
              <span class="truncate leading-4.5 font-semibold">{props.token.name}</span>
            </TokenLink>
            <NameHintIcon token={props.token} />
          </span>
          <span class="truncate text-xs leading-4 text-text-muted">${props.token.ticker}</span>
        </span>
      </span>
    </th>
  );
}

/** The first line of a row below lg: the token, whose link covers the row, and one figure. */
export function RowTitle(props: { token: RowToken; children: JSX.Element }) {
  return (
    <div class="flex items-baseline justify-between gap-3">
      <span class="flex min-w-0 items-center gap-1.5">
        <h3 class="min-w-0">
          <TokenLink token={props.token} class={cn(rowLink, "flex min-w-0")}>
            <span class="truncate text-base leading-5 font-semibold">{props.token.name}</span>
          </TokenLink>
        </h3>
        <NameHintIcon token={props.token} />
      </span>
      <span class="shrink-0 font-medium tabular-nums">{props.children}</span>
    </div>
  );
}

/** Whole tokens: "1,250,000". A part of one is nothing at these prices. */
export const tokenCount = (amount: bigint) =>
  formatAmount(amount, { decimals: TOKEN_DECIMALS, fractionDigits: 0 });
