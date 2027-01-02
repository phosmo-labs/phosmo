import Lock from "@lucide/solid/icons/lock";
import LockOpen from "@lucide/solid/icons/lock-open";
import Timer from "@lucide/solid/icons/timer";
import X from "@lucide/solid/icons/x";
import Zap from "@lucide/solid/icons/zap";
import { For, Match, Repeat, Show, Switch } from "solid-js";

import { NameHintIcon } from "~/components/app/name-hint";
import { signs } from "~/components/app/sign";
import { CardScore } from "~/components/discover/card-score";
import { FounderFaces } from "~/components/discover/founder-faces";
import { cardFace, cardLift, cardLink, PairAmount } from "~/components/discover/token-card";
import { TokenLink } from "~/components/discover/token-link";
import { pictureStyle, TokenPicture } from "~/components/discover/token-picture";
import { founderLock } from "~/components/token/locks";
import { PartyName } from "~/components/token/party-name";
import { shortMinutes } from "~/components/token/token-header";
import { Skeleton } from "~/components/ui/skeleton";
import { TimeAgo } from "~/components/ui/time-ago";
import { cn } from "~/lib/cn";
import { formatCount, formatPercent } from "~/lib/format";
import type { FoundedToken } from "~/lib/profile";
import { foundersForCard, holdsTokens } from "~/lib/token";

// The tokens a wallet founded, the latest first: how each launched or that it
// didn't, its score and market cap, the wallet's own part of the supply with
// its lock, and who else founded it. Discover's cards with what matters here,
// each one link to the token. It was a table from lg up: with one token, seven
// headings stood over a single row, and with many, two columns of cards take
// about as much height as its rows did.

type FoundedProps = { founded: FoundedToken };

/** One card across a phone, two from about 700px. */
const cardGrid = "grid grid-cols-[repeat(auto-fill,minmax(min(20rem,100%),1fr))] gap-3";

export function FoundedList(props: { founded: FoundedToken[] }) {
  return (
    <ul class={cardGrid}>
      <For each={props.founded} keyed={(founded) => founded.token.id}>
        {(founded) => (
          <li class={cn(cardLift, "@container min-w-0")}>
            <FoundedCard founded={founded()} />
          </li>
        )}
      </For>
    </ul>
  );
}

/**
 * Discover's card, smaller: the name and the score, the market cap and how it
 * launched, then in the band the wallet's share with its lock, who else
 * founded it and the age. A wide one, as on a desktop, adds the ticker and the
 * lead co-founder's name.
 */
function FoundedCard(props: FoundedProps) {
  const token = () => props.founded.token;
  const launched = () => props.founded.state !== "missed";
  return (
    <div
      style={pictureStyle(token())}
      class={cn(cardFace, "flex flex-col gap-1.5 border-border picture-glow [--glow-at:35px_35px]")}
    >
      <div class="flex gap-3">
        <TokenPicture token={token()} size="md" />
        <div class="flex min-w-0 flex-1 flex-col justify-between py-1 pr-2 text-sm leading-4.5">
          <div class="flex items-center justify-between gap-3">
            <span class="flex min-w-0 items-baseline gap-1.5">
              <h3 class="min-w-0">
                <TokenLink token={token()} class={cn(cardLink, "flex min-w-0")}>
                  <span class="truncate text-lg leading-5.25 font-semibold">{token().name}</span>
                </TokenLink>
              </h3>
              <NameHintIcon token={token()} class="self-center" />
              <span class="text-text-muted @max-[28rem]:hidden">${token().ticker}</span>
            </span>
            <Show when={launched()}>
              <Score founded={props.founded} />
            </Show>
          </div>
          <div class="flex items-center justify-between gap-3">
            <Show when={launched()}>
              <span class="text-base leading-4.5 font-medium">
                <MarketCap founded={props.founded} />
              </span>
            </Show>
            <LaunchKind founded={props.founded} />
          </div>
        </div>
      </div>
      <div class="flex h-6 items-center justify-between gap-2 rounded-md picture-band pr-2 pl-1.5 text-xs text-band-text">
        <Show when={launched()} fallback={<span>{ages.missed}</span>}>
          <LockLine founded={props.founded} />
        </Show>
        <span class="flex shrink-0 items-center gap-2 @min-[28rem]:gap-3">
          <Others founded={props.founded} />
          <span>
            <Show when={launched()}>
              <span class="sr-only">{ages[props.founded.state]} </span>
            </Show>
            <TimeAgo from={props.founded.since} />
          </span>
        </span>
      </div>
    </div>
  );
}

/** The cards' shape while they load, at their real size. */
export function FoundedCardsSkeleton(props: { count: number }) {
  return (
    <div class={cardGrid}>
      <Repeat count={props.count}>
        <div class="flex flex-col gap-1.5 rounded-[calc(var(--radius)+6px)] border border-border bg-surface p-1.75">
          <div class="flex gap-3">
            <Skeleton class="size-14 rounded-md" />
            <div class="flex flex-1 flex-col justify-between py-2 pr-2">
              <div class="flex items-center justify-between">
                <Skeleton class="h-3 w-24 rounded-full" />
                <Skeleton class="h-3 w-8 rounded-full" />
              </div>
              <div class="flex items-center justify-between">
                <Skeleton class="h-3 w-16 rounded-full" />
                <Skeleton class="h-2.5 w-14 rounded-full" />
              </div>
            </div>
          </div>
          <Skeleton class="h-6 rounded-md" />
        </div>
      </Repeat>
    </div>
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
            <Timer aria-hidden="true" class={cn("size-3.5 -translate-y-px", signs.auction.fill)} />
            In auction
          </span>
        </Match>
        <Match when={props.founded.auctionMinutes}>
          {(minutes) => (
            <span class="flex items-center gap-1.5 text-signal-auction">
              <Timer
                aria-hidden="true"
                class={cn("size-3.5 -translate-y-px", signs.auction.fill)}
              />
              {shortMinutes(minutes())} auction
            </span>
          )}
        </Match>
        <Match when={props.founded.state === "launched"}>
          <span class="flex items-center gap-1.5 text-signal-instant">
            <Zap aria-hidden="true" class={cn("size-3.5", signs.instant.fill)} />
            Instant
          </span>
        </Match>
      </Switch>
    </span>
  );
}

function Score(props: FoundedProps) {
  return (
    <Show when={props.founded.score !== undefined}>
      <CardScore
        score={props.founded.score ?? 0}
        soFar={props.founded.state === "auction"}
        class="gap-1.5 font-semibold"
      />
    </Show>
  );
}

function MarketCap(props: FoundedProps) {
  return (
    <Show when={props.founded.marketCap !== undefined}>
      <PairAmount
        value={props.founded.marketCap ?? 0n}
        pair={props.founded.token.pair}
        compact
        label="Market cap"
        unitClass="text-text-muted"
      />
    </Show>
  );
}

/** How much of the supply the wallet has, and what its lock does now, or did. */
function LockLine(props: FoundedProps) {
  const lock = () => founderLock(props.founded);
  return (
    <Show
      when={props.founded.state !== "launched" || holdsTokens(props.founded)}
      fallback={<span>No tokens</span>}
    >
      <span class="flex min-w-0 items-center gap-1 whitespace-nowrap">
        <Show
          when={lock().locked}
          fallback={<LockOpen aria-hidden="true" class="size-3 shrink-0" />}
        >
          <Lock aria-hidden="true" class="size-3 shrink-0" />
        </Show>
        <span class="truncate tabular-nums">
          {formatPercent(props.founded.share, 1)}
          {/* The narrowest phones have no room for the word. */}
          <span class="@max-[19rem]:sr-only"> share</span>, {lowerFirst(lock().text)}
        </span>
      </span>
    </Show>
  );
}

const lowerFirst = (text: string) => text.replace(/^./, (first) => first.toLowerCase());

/**
 * The others' faces, and on a wide card the one Discover would name first with
 * how many more: "with mossy.eth +1". A screen reader always hears the names.
 */
function Others(props: FoundedProps) {
  const more = () => props.founded.others.length - 1;
  return (
    <Show when={props.founded.others.length > 0}>
      <span class="flex items-center gap-1.5">
        <span class="@max-[28rem]:sr-only">with </span>
        <FounderFaces founders={props.founded.others} />
        <span class="flex max-w-36 items-center @max-[28rem]:sr-only">
          <For each={foundersForCard(props.founded.others).slice(0, 1)}>
            {(lead) => <PartyName party={lead} />}
          </For>
          <Show when={more() > 0}>
            <span class="shrink-0 whitespace-pre tabular-nums">
              <span aria-hidden="true"> +{formatCount(more())}</span>
              <span class="sr-only"> and {formatCount(more())} more</span>
            </span>
          </Show>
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
