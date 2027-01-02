import Users from "@lucide/solid/icons/users";

import { NameHintIcon } from "~/components/app/name-hint";
import { Countdown } from "~/components/ui/countdown";
import { Skeleton } from "~/components/ui/skeleton";
import { createNow } from "~/lib/clock";
import { cn } from "~/lib/cn";
import { formatCount } from "~/lib/format";
import { type AuctionToken, pairDecimals } from "~/lib/token";

import { CardScore } from "./card-score";
import { cardFace, cardLift, cardLink, PairAmount } from "./token-card";
import { TokenLink } from "./token-link";
import { TokenPicture } from "./token-picture";

// A token in its auction, in the Open auctions lane, on their own page and in a
// search (Figma "Countdown card L1"): the picture, the name paired with the
// score so far, the time left paired with the bids added up and how many bid,
// then a bar of the time gone, filling left to right. Time comes first: it is
// what changes.
// No founders and no tint: the accent edge marks it as not launched yet.
// On the narrowest phones, where the second line has the least room, the words
// beside the figures go, and the picture and the clock are a step smaller.

/** The card's box, and its skeleton's: inside a `@container`. */
export const box = "flex h-24 items-center gap-3.5 @max-xs:h-20 @max-xs:gap-3";
/** The words that help, where there is room for them: from the lane's card on a phone (21.25rem) up. */
export const word = "@max-[21.2rem]:sr-only";

/** From here on, a total is short ("12.3K"), or a long clock beside it would push it out. */
const LONG_TOTAL = 10_000n;

/** The share of the auction gone, 0 to 1, ticking each second in the browser. */
function useElapsed(token: () => Pick<AuctionToken, "startsAt" | "launchesAt">) {
  const now = createNow();
  return () => {
    const start = Date.parse(token().startsAt);
    const end = Date.parse(token().launchesAt);
    return Math.min(1, Math.max(0, (now() - start) / (end - start)));
  };
}

export function AuctionCard(props: { token: AuctionToken; class?: string }) {
  const elapsed = useElapsed(() => props.token);
  const long = () => props.token.bids >= LONG_TOTAL * 10n ** BigInt(pairDecimals[props.token.pair]);
  return (
    <article class={cn("@container", cardLift, props.class)}>
      <div
        class={cn(
          cardFace,
          box,
          "border-accent-border group-hover/card:border-accent-border-hover",
        )}
      >
        <TokenPicture token={props.token} class="@max-xs:size-16 @max-xs:text-[2.375rem]" />
        <div class="flex min-w-0 flex-1 flex-col gap-1.75 pr-2">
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
            <div class="flex shrink-0 items-center gap-1">
              <CardScore
                score={props.token.score}
                soFar
                class="gap-1.5 text-[0.875rem] leading-4.5 font-semibold"
              />
              <span class={cn("text-xs text-text-muted", word)}>so far</span>
            </div>
          </div>
          <div class="flex h-5.5 items-center justify-between gap-3 @max-[22rem]:gap-2 @max-xs:gap-1.5">
            <Countdown
              to={props.token.launchesAt}
              clock
              ended="Launching"
              suffix={
                <span class={cn("ml-1.5 text-sm font-normal text-text-muted", word)}> left</span>
              }
              // One line high: where a long total leaves no room for "left", it wraps out of sight.
              class="flex h-5.5 flex-wrap items-baseline overflow-hidden text-[1.125rem] leading-5.5 font-semibold text-accent-text @max-xs:text-base"
            />
            <p class="flex shrink-0 items-center gap-2.5 @max-[22rem]:gap-2 @max-xs:gap-1.5">
              <PairAmount
                value={props.token.bids}
                pair={props.token.pair}
                compact={long()}
                label="Bids"
                class="text-sm font-medium"
              />
              <Bidders count={props.token.bidders} />
            </p>
          </div>
          {/* The time gone; the clock above already says it in words. */}
          <div aria-hidden="true" class="h-1 overflow-hidden rounded-full bg-track">
            <div
              style={{ transform: `scaleX(${elapsed()})` }}
              class="h-full origin-left bg-accent motion-safe:transition-transform motion-safe:duration-1000 motion-safe:ease-linear rtl:origin-right"
            />
          </div>
        </div>
      </div>
    </article>
  );
}

/** How many bid, with a people icon for the word. */
export function Bidders(props: { count: number }) {
  return (
    <span class="flex items-center gap-1 text-xs text-text-muted tabular-nums">
      <Users aria-hidden="true" class="size-3.25" />
      <span>
        <span class="sr-only">Bidders: </span>
        {formatCount(props.count)}
      </span>
    </span>
  );
}

/** An open auction card's shape while it loads. */
export function AuctionCardSkeleton(props: { class?: string }) {
  return (
    <div class={cn("@container", props.class)}>
      <div
        class={cn(box, "rounded-[calc(var(--radius)+6px)] border border-border bg-surface p-1.75")}
      >
        <Skeleton class="size-20 rounded-md @max-xs:size-16" />
        <div class="flex flex-1 flex-col gap-3 pr-2">
          <div class="flex justify-between">
            <Skeleton class="h-3 w-24 rounded-full" />
            <Skeleton class="h-3 w-14 rounded-full" />
          </div>
          <div class="flex justify-between">
            <Skeleton class="h-4 w-20 rounded-full" />
            <Skeleton class="h-3 w-20 rounded-full" />
          </div>
          <Skeleton class="h-1 rounded-full" />
        </div>
      </div>
    </div>
  );
}
