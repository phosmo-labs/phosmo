import { For, Show } from "solid-js";

import { NameHintIcon } from "~/components/app/name-hint";
import { PriceChange } from "~/components/ui/price";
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
import { formatCount } from "~/lib/format";
import { type EndedAuction, pairDecimals } from "~/lib/token";

import { Bidders, box, word } from "./auction-card";
import { CardScore } from "./card-score";
import { cardFace, cardLift, cardLink, PairAmount } from "./token-card";
import { TokenLink } from "./token-link";
import { TokenPicture } from "./token-picture";
import { frame, NameCell, phoneRow, row, RowName } from "./token-table";

// The auctions that just ended, on the auctions page: cards, or a table that
// is a list of two-line rows below lg. What became of each comes first: the
// market cap and its change since launch, or that the minimum was missed. A
// missed one is listed too, or every auction would look like a success. It has
// no score, which settles only at launch.

const asLaunched = (token: EndedAuction) => (token.state === "launched" ? token : undefined);
const asMissed = (token: EndedAuction) => (token.state === "missed" ? token : undefined);

/** From here on, an amount on a card is short ("12.3K"). */
const LONG_AMOUNT = 10_000n;

const MISSED = "Minimum missed";

/** What the auction raised, and for one that missed its minimum how much it had to. */
function Raised(props: { token: EndedAuction; compact?: boolean; class?: string }) {
  const compact = () =>
    props.compact ||
    props.token.raised >= LONG_AMOUNT * 10n ** BigInt(pairDecimals[props.token.pair]);
  return (
    <span class={cn("whitespace-nowrap", props.class)}>
      <PairAmount
        value={props.token.raised}
        pair={props.token.pair}
        compact={compact()}
        label="Raised"
        unitClass={asMissed(props.token) ? "sr-only" : undefined}
      />
      <Show when={asMissed(props.token)}>
        {(missed) => (
          <>
            {" of "}
            <PairAmount value={missed().minimum} pair={missed().pair} compact={compact()} />
          </>
        )}
      </Show>
    </span>
  );
}

function SinceLaunch(props: { value: number; class?: string }) {
  return (
    <span title="Change since launch" class="flex">
      <span class="sr-only">Since launch </span>
      <PriceChange value={props.value} icon="triangle" class={props.class} />
    </span>
  );
}

/** How long ago it ended, which for a launched token is when it launched. */
function Ended(props: { token: EndedAuction }) {
  return (
    <span class="shrink-0">
      <span class="sr-only">{asLaunched(props.token) ? "Launched " : "Ended "}</span>
      <TimeAgo from={props.token.endedAt} />
    </span>
  );
}

/** As tall as an open auction's card, with its parts in the same places. */
export function EndedCard(props: { token: EndedAuction; class?: string }) {
  return (
    <article class={cn("@container", cardLift, props.class)}>
      <div class={cn(cardFace, box, "border-border")}>
        <TokenPicture token={props.token} class="@max-xs:size-16 @max-xs:text-[2.375rem]" />
        <div class="flex min-w-0 flex-1 flex-col gap-1.75 pr-2 @max-xs:gap-0.75">
          <div class="flex h-5 items-center justify-between gap-3">
            <div class="flex min-w-0 items-center gap-1.5">
              <h3 class="min-w-0 truncate">
                <TokenLink
                  token={props.token}
                  class={cn(cardLink, "flex min-w-0 items-baseline gap-1.5")}
                >
                  <span class="truncate text-base leading-5 font-semibold">{props.token.name}</span>
                  <span class="text-sm text-text-muted">${props.token.ticker}</span>
                </TokenLink>
              </h3>
              <NameHintIcon token={props.token} />
            </div>
            <Show when={asLaunched(props.token)}>
              {(token) => (
                <CardScore
                  score={token().score}
                  class="shrink-0 gap-1.5 text-[0.875rem] leading-4.5 font-semibold"
                />
              )}
            </Show>
          </div>
          <div class="flex h-5.5 items-center justify-between gap-3">
            <Show
              when={asLaunched(props.token)}
              fallback={
                <>
                  <p class="text-base leading-5.5 font-medium text-text-muted">{MISSED}</p>
                  <p class="shrink-0 text-sm text-text-muted @max-[21.2rem]:sr-only">
                    Refunds open
                  </p>
                </>
              }
            >
              {(token) => (
                <>
                  <PairAmount
                    value={token().marketCap}
                    pair={token().pair}
                    compact
                    label="Market cap"
                    class="shrink-0 text-base leading-5.5 font-medium"
                  />
                  {/* One line high: beside a long change the words wrap out of sight. */}
                  <p class="flex h-4 min-w-0 flex-wrap items-center justify-end gap-x-1.5 overflow-hidden">
                    <SinceLaunch value={token().sinceLaunch} class="text-sm leading-4" />
                    <span
                      aria-hidden="true"
                      class={cn("text-xs leading-4 whitespace-nowrap text-text-muted", word)}
                    >
                      since launch
                    </span>
                  </p>
                </>
              )}
            </Show>
          </div>
          <div class="flex h-4 items-center justify-between gap-3 text-xs text-text-muted">
            <p class="flex min-w-0 items-center gap-2.5 @max-xs:gap-1.5">
              <span class="whitespace-nowrap">
                {/* A missed one's two amounts need the room, and say it themselves. */}
                <span
                  aria-hidden="true"
                  class={asMissed(props.token) ? "@max-[24rem]:sr-only" : word}
                >
                  Raised{" "}
                </span>
                <Raised token={props.token} />
              </span>
              <Bidders count={props.token.bidders} />
            </p>
            <Ended token={props.token} />
          </div>
        </div>
      </div>
    </article>
  );
}

type EndedListProps = { tokens: EndedAuction[]; class?: string };

/** From lg up. Always the latest first, so its headers sort nothing. */
export function EndedTable(props: EndedListProps) {
  return (
    <div class={cn(frame, props.class)}>
      <Table class="xl:[&_td]:px-5 xl:[&_th]:px-5">
        <TableHeader>
          <TableRow>
            <TableHead class="w-full first:pl-4">Token</TableHead>
            <TableHead>Score</TableHead>
            <TableHead numeric title="What the bids spent, and the minimum where it was missed">
              Raised
            </TableHead>
            <TableHead numeric>Bidders</TableHead>
            <TableHead numeric>Market cap</TableHead>
            <TableHead numeric title="Price change since the auction's final price">
              Since launch
            </TableHead>
            <TableHead numeric class="last:pr-4">
              Ended
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <For each={props.tokens} keyed={(token) => token.id}>
            {(token) => (
              <TableRow class={row}>
                <NameCell token={token()} />
                <TableCell>
                  <Show
                    when={asLaunched(token())}
                    fallback={
                      <span class="text-text-muted">
                        <span aria-hidden="true">–</span>
                        <span class="sr-only">None</span>
                      </span>
                    }
                  >
                    {(launched) => (
                      <CardScore score={launched().score} class="gap-1.5 font-semibold" />
                    )}
                  </Show>
                </TableCell>
                <TableCell numeric>
                  <Raised token={token()} compact />
                </TableCell>
                <TableCell numeric>{formatCount(token().bidders)}</TableCell>
                <Show
                  when={asLaunched(token())}
                  fallback={
                    <TableCell numeric colspan={2} class="text-text-muted">
                      {MISSED}
                    </TableCell>
                  }
                >
                  {(launched) => (
                    <>
                      <TableCell numeric>
                        <PairAmount
                          value={launched().marketCap}
                          pair={launched().pair}
                          compact
                          unitClass="text-text-muted"
                        />
                      </TableCell>
                      <TableCell numeric>
                        <PriceChange
                          value={launched().sinceLaunch}
                          icon="triangle"
                          class="text-[0.8125rem]"
                        />
                      </TableCell>
                    </>
                  )}
                </Show>
                <TableCell numeric class="last:pr-4">
                  <TimeAgo from={token().endedAt} short class="text-[0.8125rem] text-text-muted" />
                </TableCell>
              </TableRow>
            )}
          </For>
        </TableBody>
      </Table>
    </div>
  );
}

/** The table on a phone: the name and what became of it, then the score, when it ended, what it raised and from how many. */
export function EndedRows(props: EndedListProps) {
  return (
    <ul class={cn(frame, props.class)}>
      <For each={props.tokens} keyed={(token) => token.id}>
        {(token) => (
          <li class={phoneRow}>
            <TokenPicture token={token()} size="sm" />
            <div class="flex min-w-0 flex-1 flex-col gap-1.25">
              <div class="flex items-center justify-between gap-2">
                <RowName token={token()} />
                <Show
                  when={asLaunched(token())}
                  fallback={
                    <span class="shrink-0 text-[0.8125rem] leading-4.25 text-text-muted">
                      {MISSED}
                    </span>
                  }
                >
                  {(launched) => (
                    <PairAmount
                      value={launched().marketCap}
                      pair={launched().pair}
                      compact
                      label="Market cap"
                      unitClass="text-text-muted"
                      class="shrink-0 text-sm leading-4.25"
                    />
                  )}
                </Show>
              </div>
              <div class="flex h-4 items-center justify-between gap-2 text-xs text-text-muted">
                <div class="flex min-w-0 items-center gap-2">
                  <Show when={asLaunched(token())}>
                    {(launched) => (
                      <CardScore
                        score={launched().score}
                        class="gap-1.5 text-[0.8125rem] font-semibold text-text"
                      />
                    )}
                  </Show>
                  <Ended token={token()} />
                </div>
                <p class="flex shrink-0 items-center gap-2.5 max-[22.5rem]:gap-1.5">
                  <Raised token={token()} compact class="text-[0.8125rem]" />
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
