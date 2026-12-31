import Lock from "@lucide/solid/icons/lock";
import LockOpen from "@lucide/solid/icons/lock-open";
import Timer from "@lucide/solid/icons/timer";
import X from "@lucide/solid/icons/x";
import Zap from "@lucide/solid/icons/zap";
import { For, Match, Show, Switch } from "solid-js";

import { CardScore } from "~/components/discover/card-score";
import { FounderFaces } from "~/components/discover/founder-faces";
import { PairAmount } from "~/components/discover/token-card";
import { TokenPicture } from "~/components/discover/token-picture";
import { frame, row } from "~/components/discover/token-table";
import { RowTitle, TokenCell } from "~/components/portfolio/section";
import { founderLock } from "~/components/token/locks";
import { PartyName } from "~/components/token/party-name";
import { shortMinutes } from "~/components/token/token-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { TimeAgo } from "~/components/ui/time-ago";
import { cn } from "~/lib/cn";
import { formatCount, formatPercent } from "~/lib/format";
import type { FoundedToken } from "~/lib/profile";
import { foundersForCard } from "~/lib/token";

// The tokens a wallet founded, the latest first: how each launched or that it
// didn't, its score and market cap, the wallet's own part of the supply with
// its lock, and who else founded it. From lg up a table; below, rows of three
// lines. Each row is one link to the token, as on Discover.

type FoundedProps = { founded: FoundedToken };

export function FoundedList(props: { founded: FoundedToken[] }) {
  return (
    <>
      <div class={cn(frame, "max-lg:hidden")}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead class="w-full first:pl-4">Token</TableHead>
              <TableHead>Launch</TableHead>
              <TableHead>Score</TableHead>
              <TableHead numeric>Market cap</TableHead>
              <TableHead>Founder share</TableHead>
              <TableHead>Founded with</TableHead>
              <TableHead numeric class="last:pr-4">
                Age
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <For each={props.founded} keyed={(founded) => founded.token.id}>
              {(founded) => (
                <TableRow class={row}>
                  <TokenCell token={founded().token} />
                  <TableCell>
                    <LaunchKind founded={founded()} />
                  </TableCell>
                  <TableCell>
                    <Score founded={founded()} />
                  </TableCell>
                  <TableCell numeric>
                    <MarketCap founded={founded()} />
                  </TableCell>
                  <TableCell>
                    <Show when={founded().state !== "missed"} fallback={<None />}>
                      <span class="flex flex-col">
                        <span class="leading-4.5 tabular-nums">
                          {formatPercent(founded().share, 1)}
                        </span>
                        <LockLine founded={founded()} />
                      </span>
                    </Show>
                  </TableCell>
                  <TableCell>
                    <Others founded={founded()} />
                  </TableCell>
                  <TableCell numeric class="text-text-muted last:pr-4">
                    <Age founded={founded()} />
                  </TableCell>
                </TableRow>
              )}
            </For>
          </TableBody>
        </Table>
      </div>
      <ul class={cn(frame, "lg:hidden")}>
        <For each={props.founded} keyed={(founded) => founded.token.id}>
          {(founded) => (
            <li class={cn(row, "flex gap-3 border-b border-border p-3 last:border-0")}>
              <TokenPicture token={founded().token} size="sm" />
              <div class="flex min-w-0 flex-1 flex-col gap-1 text-sm">
                <RowTitle token={founded().token}>
                  <MarketCap founded={founded()} label="Market cap" />
                </RowTitle>
                <div class="flex items-center justify-between gap-3">
                  <span class="flex items-center gap-3">
                    <Show when={founded().score !== undefined}>
                      <Score founded={founded()} />
                    </Show>
                    <LaunchKind founded={founded()} />
                  </span>
                  <span class="text-text-muted">
                    <Age founded={founded()} />
                  </span>
                </div>
                <Show when={founded().state !== "missed"}>
                  <div class="flex items-center justify-between gap-3">
                    <LockLine founded={founded()} withShare />
                    <OtherFaces founded={founded()} />
                  </div>
                </Show>
              </div>
            </li>
          )}
        </For>
      </ul>
    </>
  );
}

/** For a figure a token that never launched doesn't have. */
function None() {
  return (
    <span class="text-text-muted">
      <span aria-hidden="true">–</span>
      <span class="sr-only">None</span>
    </span>
  );
}

/** At once or after an auction, in its colour; that it still runs, or that it came to nothing. */
function LaunchKind(props: FoundedProps) {
  return (
    <span class="whitespace-nowrap">
      <Switch>
        <Match when={props.founded.state === "missed"}>
          <span class="flex items-center gap-1.5 text-danger-text">
            <X aria-hidden="true" class="size-3.5" />
            Didn't launch
          </span>
        </Match>
        <Match when={props.founded.state === "auction"}>
          <span class="flex items-center gap-1.5 text-signal-auction">
            <Timer aria-hidden="true" class="size-3.5 -translate-y-px" />
            In auction
          </span>
        </Match>
        <Match when={props.founded.auctionMinutes}>
          {(minutes) => (
            <span class="flex items-center gap-1.5 text-signal-auction">
              <Timer aria-hidden="true" class="size-3.5 -translate-y-px" />
              {shortMinutes(minutes())} auction
            </span>
          )}
        </Match>
        <Match when={props.founded.state === "launched"}>
          <span class="flex items-center gap-1.5 text-signal-instant">
            <Zap aria-hidden="true" class="size-3.5" />
            Instant
          </span>
        </Match>
      </Switch>
    </span>
  );
}

function Score(props: FoundedProps) {
  return (
    <Show when={props.founded.score !== undefined} fallback={<None />}>
      <CardScore
        score={props.founded.score ?? 0}
        soFar={props.founded.state === "auction"}
        class="gap-1.5 font-semibold"
      />
    </Show>
  );
}

function MarketCap(props: FoundedProps & { label?: string }) {
  return (
    <Show when={props.founded.marketCap !== undefined} fallback={<None />}>
      <PairAmount
        value={props.founded.marketCap ?? 0n}
        pair={props.founded.token.pair}
        compact
        label={props.label}
        unitClass="text-text-muted"
      />
    </Show>
  );
}

/** What the lock on this wallet's share does now, or did; `withShare` says of how much. */
function LockLine(props: FoundedProps & { withShare?: boolean }) {
  const lock = () => founderLock(props.founded);
  return (
    <span class="flex items-center gap-1 text-xs leading-4 whitespace-nowrap text-text-muted">
      <Show when={lock().locked} fallback={<LockOpen aria-hidden="true" class="size-3" />}>
        <Lock aria-hidden="true" class="size-3" />
      </Show>
      <span class="tabular-nums">
        {props.withShare
          ? `${formatPercent(props.founded.share, 1)} share, ${lowerFirst(lock().text)}`
          : lock().text}
      </span>
    </span>
  );
}

const lowerFirst = (text: string) => text.replace(/^./, (first) => first.toLowerCase());

/** A phone's row has room for the others' faces, not their names. */
function OtherFaces(props: FoundedProps) {
  return (
    <Show when={props.founded.others.length > 0}>
      <span class="flex shrink-0 items-center">
        <FounderFaces founders={props.founded.others} />
        <span class="sr-only">
          With <OtherNames founded={props.founded} />
        </span>
      </span>
    </Show>
  );
}

/** The one Discover would name first, then how many more: "mossy.eth +1". */
function OtherNames(props: FoundedProps) {
  const more = () => props.founded.others.length - 1;
  return (
    <>
      <For each={foundersForCard(props.founded.others).slice(0, 1)}>
        {(lead) => <PartyName party={lead} />}
      </For>
      <Show when={more() > 0}>
        <span class="shrink-0 whitespace-pre tabular-nums">
          <span aria-hidden="true"> +{formatCount(more())}</span>
          <span class="sr-only"> and {formatCount(more())} more</span>
        </span>
      </Show>
    </>
  );
}

function Others(props: FoundedProps) {
  return (
    <Show
      when={props.founded.others.length > 0}
      fallback={<span class="text-text-muted">Alone</span>}
    >
      <span class="flex max-w-40 items-center gap-1.5">
        <FounderFaces founders={props.founded.others} />
        <span class="flex min-w-0 items-center text-[0.8125rem] text-text-muted">
          <OtherNames founded={props.founded} />
        </span>
      </span>
    </Show>
  );
}

const ages = {
  launched: "Launched",
  auction: "Auction started",
  missed: "Auction ended",
} satisfies Record<FoundedToken["state"], string>;

function Age(props: FoundedProps) {
  return (
    <span class="text-[0.8125rem]">
      <span class="sr-only">{ages[props.founded.state]} </span>
      <TimeAgo from={props.founded.since} short />
    </span>
  );
}
