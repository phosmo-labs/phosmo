import Clock from "@lucide/solid/icons/clock";
import Users from "@lucide/solid/icons/users";
import type { JSX } from "@solidjs/web";
import { For, Match, Repeat, Switch } from "solid-js";

import { NameHintIcon } from "~/components/app/name-hint";
import { PriceChange } from "~/components/ui/price";
import { Skeleton } from "~/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  type TableSort,
} from "~/components/ui/table";
import { TimeAgo } from "~/components/ui/time-ago";
import { cn } from "~/lib/cn";
import { formatCount } from "~/lib/format";
import type { AuctionToken, EndedAuction, Token, TokenSort, TokenSortKey } from "~/lib/token";
import { nextSort, sorts } from "~/lib/tokens";

import { CardScore } from "./card-score";
import { FounderFaces, FounderName } from "./founder-faces";
import { Holders, PairAmount, Signals } from "./token-card";
import { TokenLink } from "./token-link";
import { TokenPicture } from "./token-picture";

// Discover's table view (Figma "Token table / v1"). From lg up, a table: the
// token, the score, market cap, 1h and 24h change, volume, holders, new
// holders, the founders and the age. The token's cell is its name over its
// ticker and signals; the name takes whatever width the other columns leave,
// so a long one truncates only there. Below xl the cells sit closer and the
// founders show as faces, their names left to screen readers, so every
// column fits at 1024. Below lg, a list of two-line rows: the name and the
// market cap, then the score and founders beside the figure the list is
// sorted by. Each row is one link to the token page, as a card is; the score
// and the signals carry tips above it for pointers that hover.

/** The table's box, rounded like a card. The portfolio's lists have the same. */
export const frame =
  "overflow-hidden rounded-[calc(var(--radius)+6px)] border border-border bg-surface";

// The founders' gap is the row's paint, which lightens on hover. WebKit
// before 2026 doesn't make a relative <tr> the containing block of the
// stretched link (bug 240961); a transform does, everywhere.
export const row =
  "relative [transform:translate(0)] transition-colors [--band:var(--color-surface)] hover:bg-surface-hover hover:[--band:var(--color-surface-hover)]";

/** The name's link, stretched over its row, with the focus ring on the row. */
export const rowLink =
  "outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-focus-ring";

// The name's place in a row, for the auctions too (auction-table.tsx, ended-auctions.tsx).
type NamedToken = Token | AuctionToken | EndedAuction;

/** A table row's header: the picture, and the name over the ticker and what comes after it. */
export function NameCell(props: { token: NamedToken; children?: JSX.Element }) {
  return (
    // max-w-0 with the column's w-full: the name takes what the other
    // columns leave and truncates there, however wide the table.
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
          <span class="flex min-w-0 items-center gap-2 text-xs leading-4 text-text-muted">
            <span class="truncate">${props.token.ticker}</span>
            {props.children}
          </span>
        </span>
      </span>
    </th>
  );
}

/** A phone row: the picture beside two lines. */
export const phoneRow = cn(
  row,
  "flex h-16 items-center gap-3 border-b border-border px-3 last:border-0",
);

/** The name and the ticker on a phone row's first line. */
export function RowName(props: { token: NamedToken }) {
  return (
    <div class="flex min-w-0 items-center gap-1.5">
      <h3 class="min-w-0">
        <TokenLink token={props.token} class={cn(rowLink, "flex min-w-0 items-baseline gap-1.5")}>
          <span class="truncate text-[0.9375rem] leading-4.75 font-semibold">
            {props.token.name}
          </span>
          <span class="text-[0.8125rem] text-text-muted">${props.token.ticker}</span>
        </TokenLink>
      </h3>
      <NameHintIcon token={props.token} />
    </div>
  );
}

const toTableSort = (sort: TokenSort): TableSort =>
  sort.dir === "asc" ? "ascending" : "descending";

const option = (key: TokenSortKey) => sorts.find((sort) => sort.value === key);

type TokenTableProps = {
  tokens: Token[];
  sort: TokenSort;
  onSort: (sort: TokenSort) => void;
  class?: string;
};

export function TokenTable(props: TokenTableProps) {
  // Left-aligned, Score's arrow trails its name; the rest are figures.
  const SortHead = (head: { column: TokenSortKey; numeric?: boolean; class?: string }) => (
    <TableHead
      numeric={head.numeric}
      class={head.class}
      sort={props.sort.key === head.column ? toTableSort(props.sort) : undefined}
      onSort={() => props.onSort(nextSort(props.sort, head.column))}
      tip={option(head.column)?.tip}
    >
      {option(head.column)?.label}
    </TableHead>
  );
  return (
    <div class={cn(frame, props.class)}>
      <Table class="text-sm max-xl:[&_td]:px-2.5 max-xl:[&_th]:px-2.5">
        <TableHeader>
          <TableRow>
            <TableHead class="w-full first:pl-4">Token</TableHead>

            <SortHead column="score" />
            <SortHead column="mcap" numeric />
            <SortHead column="change1h" numeric />
            <SortHead column="change24h" numeric />
            <SortHead column="volume" numeric />
            <SortHead column="holders" numeric />
            <SortHead column="new" numeric />
            <TableHead>Founders</TableHead>
            <SortHead column="age" numeric class="last:pr-4" />
          </TableRow>
        </TableHeader>
        <TableBody>
          <For each={props.tokens} keyed={(token) => token.id}>
            {(token) => (
              <TableRow class={row}>
                <NameCell token={token()}>
                  <Signals token={token()} class="shrink-0 gap-1.5 [&_svg]:size-3" />
                </NameCell>
                <TableCell>
                  <CardScore score={token().score} class="gap-1.5 font-semibold" />
                </TableCell>
                <TableCell numeric>
                  <PairAmount
                    value={token().marketCap}
                    pair={token().pair}
                    compact
                    unitClass="text-text-muted"
                  />
                </TableCell>
                <TableCell numeric>
                  <PriceChange value={token().change1h} icon="triangle" class="text-[0.8125rem]" />
                </TableCell>
                <TableCell numeric>
                  <PriceChange value={token().change24h} icon="triangle" class="text-[0.8125rem]" />
                </TableCell>
                <TableCell numeric>
                  <PairAmount
                    value={token().volume24h}
                    pair={token().pair}
                    compact
                    unitClass="text-text-muted"
                  />
                </TableCell>
                <TableCell numeric>{formatCount(token().holders)}</TableCell>
                <TableCell numeric>+{formatCount(token().holders24h)}</TableCell>
                <TableCell>
                  <span class="flex max-w-44 items-center gap-1.5">
                    <FounderFaces founders={token().founders} />
                    <FounderName
                      founders={token().founders}
                      class="text-[0.8125rem] max-xl:sr-only"
                    />
                  </span>
                </TableCell>
                <TableCell numeric class="last:pr-4">
                  <TimeAgo
                    from={token().launchedAt}
                    short
                    class="text-[0.8125rem] text-text-muted"
                  />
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
 * The figure a phone row shows bottom right: the one the list is sorted by.
 * Score and market cap are on the row already, so those sorts show the 24h
 * change.
 */
function SortFigure(props: { token: Token; sort: TokenSortKey }) {
  return (
    <span class="flex shrink-0 items-center text-[0.8125rem] leading-4 font-medium">
      <Switch
        fallback={
          <span class="flex">
            <span class="sr-only">24h change </span>
            <PriceChange value={props.token.change24h} icon="triangle" />
          </span>
        }
      >
        <Match when={props.sort === "change1h"}>
          <span class="flex">
            <span class="sr-only">1h change </span>
            <PriceChange value={props.token.change1h} icon="triangle" />
          </span>
        </Match>
        <Match when={props.sort === "new"}>
          <span class="flex items-center gap-1 tabular-nums">
            <Users aria-hidden="true" class="size-3 text-text-muted" />
            <span class="sr-only">New holders (24h): </span>+{formatCount(props.token.holders24h)}
          </span>
        </Match>
        <Match when={props.sort === "holders"}>
          <Holders count={props.token.holders} class="text-[0.8125rem] text-text" />
        </Match>
        <Match when={props.sort === "age"}>
          <span class="flex items-center gap-1">
            <Clock aria-hidden="true" class="size-3 text-text-muted" />
            <span class="sr-only">Launched </span>
            <TimeAgo from={props.token.launchedAt} short />
          </span>
        </Match>
        <Match when={props.sort === "volume"}>
          <PairAmount
            value={props.token.volume24h}
            pair={props.token.pair}
            compact
            label="24h volume"
            unitClass="text-text-muted"
          />
        </Match>
      </Switch>
    </span>
  );
}

/** The table on a phone: two lines a token, the sort's figure bottom right. */
export function TokenRows(props: { tokens: Token[]; sort: TokenSort; class?: string }) {
  return (
    <ul class={cn(frame, props.class)}>
      <For each={props.tokens} keyed={(token) => token.id}>
        {(token) => (
          <li class={phoneRow}>
            <TokenPicture token={token()} size="sm" />
            <div class="flex min-w-0 flex-1 flex-col gap-1.25">
              <div class="flex items-center justify-between gap-2">
                <RowName token={token()} />
                <PairAmount
                  value={token().marketCap}
                  pair={token().pair}
                  compact
                  label="Market cap"
                  unitClass="text-text-muted"
                  class="shrink-0 text-sm leading-4.25"
                />
              </div>
              <div class="flex h-4 items-center justify-between gap-2">
                <div class="flex min-w-0 items-center gap-2">
                  <CardScore score={token().score} class="gap-1.5 text-[0.8125rem] font-semibold" />
                  <span class="flex min-w-0 items-center gap-1.25">
                    <FounderFaces founders={token().founders} />
                    <FounderName founders={token().founders} />
                  </span>
                </div>
                <SortFigure token={token()} sort={props.sort.key} />
              </div>
            </div>
          </li>
        )}
      </For>
    </ul>
  );
}

/** Rows while tokens load, `rows` if their number is known: the table's shape from lg up, the list's below. */
export function TokenTableSkeleton(props: { rows?: number; class?: string }) {
  return (
    <div aria-busy="true" class={cn(frame, props.class)}>
      <div class="flex h-10 items-center border-b border-border px-4 max-lg:hidden">
        <Skeleton class="h-2.5 w-10 rounded-full" />
      </div>
      <Repeat count={props.rows ?? 8}>
        {(index) => (
          <div
            class={cn(
              "flex h-16 items-center gap-3 border-b border-border px-3 last:border-0 lg:h-14 lg:px-4",
              props.rows === undefined && index > 5 && "max-lg:hidden",
            )}
          >
            <Skeleton class="size-10 shrink-0 rounded-md lg:size-9" />
            <div class="flex flex-1 flex-col gap-2">
              <Skeleton class="h-3 w-24 rounded-full" />
              <Skeleton class="h-2.5 w-14 rounded-full" />
            </div>
            <Skeleton class="h-3 w-16 rounded-full" />
          </div>
        )}
      </Repeat>
    </div>
  );
}
