import Users from "@lucide/solid/icons/users";
import { For, Show } from "solid-js";

import { useAuctions } from "~/components/app/auctions";
import { NameHintIcon } from "~/components/app/name-hint";
import { Sign, type SignKey, signs } from "~/components/app/sign";
import { PriceChange } from "~/components/ui/price";
import { Skeleton } from "~/components/ui/skeleton";
import { TimeAgo } from "~/components/ui/time-ago";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";
import { cn } from "~/lib/cn";
import { formatAmount, formatCount, toDecimal } from "~/lib/format";
import { foundersLocked, pairDecimals, type Pair, shortestLock, type Token } from "~/lib/token";

import { CardScore } from "./card-score";
import { FounderFaces, FounderName } from "./founder-faces";
import { TokenLink } from "./token-link";
import { pictureStyle, TokenPicture } from "./token-picture";

// A token in Discover's grid (Figma "Token card", d + f): the picture, the
// name over the ticker paired with the score, the market cap and its 24h
// change paired with the holders, then the founders band, tinted with the
// picture's colour: the founders on the left; on the right the signals, then
// how and when it launched, one icon and the age. A faint glow of the same colour sits behind the picture. The card is
// one link to the token page; the signals carry tips above it for pointers
// that hover.

/**
 * A card that lifts: hover raises it 2px, fades a soft shadow in under it and
 * strengthens its border; in dark, where that shadow barely shows, the face
 * also lightens half a step. Nothing inside moves, so it reads as one rigid
 * card. A click changes nothing more: it leads to the token at once. Touch has
 * no hover, so there a press shows a small contact shadow, the one sign that
 * the tap landed.
 * The shadows sit on two layers under the card and fade through opacity.
 * `cardFace` goes on the card's own box inside.
 */
export const cardLift = [
  "group/card relative isolate rounded-[calc(var(--radius)+6px)] ease-out",
  "motion-safe:transition-[translate] motion-safe:duration-normal motion-safe:hover:-translate-y-0.5",
  "before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:opacity-0 before:shadow-card-lift before:transition-opacity before:duration-normal hover:before:opacity-100",
  "after:absolute after:inset-0 after:-z-10 after:rounded-[inherit] after:opacity-0 after:shadow-card-contact after:transition-opacity after:duration-normal hover:after:opacity-100 pointer-coarse:active:after:opacity-100 pointer-coarse:active:after:shadow-card-press pointer-coarse:active:after:duration-fast",
  "has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-focus-ring",
];

/** The card's box: 1px border inside, 8 from the edge to the content, clipped. */
export const cardFace =
  "relative overflow-hidden rounded-[inherit] border bg-surface p-1.75 transition-colors duration-normal ease-out group-hover/card:border-card-hover-border group-hover/card:bg-card-hover";

/** A link stretched over the whole card: the card is the link. */
export const cardLink = "outline-none after:absolute after:inset-0";

/** A pair amount on a card, compact: "231K MON". */
export function PairAmount(props: {
  value: bigint;
  pair: Pair;
  compact?: boolean;
  /** Read before the figure and shown as its tip, when nothing on the card names it. */
  label?: string;
  class?: string;
  /** The pair's symbol, dimmed in the table so the figures stand out. */
  unitClass?: string;
}) {
  const decimals = () => pairDecimals[props.pair];
  return (
    <data
      value={toDecimal(props.value, decimals())}
      title={props.label}
      class={cn("whitespace-nowrap tabular-nums", props.class)}
    >
      <Show when={props.label}>
        <span class="sr-only">{props.label} </span>
      </Show>
      {formatAmount(props.value, {
        decimals: decimals(),
        compact: props.compact,
        ...(props.compact ? { significantDigits: 3 } : { fractionDigits: 0 }),
      })}{" "}
      <span class={props.unitClass}>{props.pair}</span>
    </data>
  );
}

/** Holders with a people icon for the word: "2,310", or "2.3K" compact. */
export function Holders(props: { count: number; compact?: boolean; class?: string }) {
  return (
    <span
      class={cn(
        "flex shrink-0 items-center gap-1 text-xs text-text-muted tabular-nums",
        props.class,
      )}
    >
      <Users aria-hidden="true" class="size-3.25" />
      <span>
        <span class="sr-only">Holders: </span>
        {props.compact
          ? formatAmount(String(props.count), { compact: true })
          : formatCount(props.count)}
      </span>
    </span>
  );
}

type Signal = {
  key: SignKey;
  Icon: (typeof signs)[SignKey]["Icon"];
  name: string;
  tip: string;
  /** The icon's colour, the same everywhere. */
  color: string;
};

/** What the signals say: `launchesAt` for a token still in its auction, whose locks haven't begun. */
export type SignalToken = Pick<Token, "founders" | "lpSupport"> & {
  launchesAt?: string;
};

/** What a token did at launch for its buyers: 0 to 2 signals. How it launched is `launchSignal`. */
export function signalsOf(token: SignalToken): Signal[] {
  const list: Signal[] = [];
  if (foundersLocked(token)) {
    const days = shortestLock(token);
    list.push({
      key: "locks",
      ...signs.locks,
      name: "founders locked",
      tip: `Founders ${token.launchesAt ? "lock at launch" : "locked"} for ${days === 1 ? "1 day" : `${formatCount(days)} days`} or more`,
    });
  }
  if (token.lpSupport) {
    list.push({
      key: "support",
      ...signs.support,
      name: "LP support",
      tip: "LP support: part of the fee goes back into the pool",
    });
  }
  return list;
}

/** How a token launched, one of two. While auctions are hidden, one that had an auction says nothing. */
function launchSignal(token: Pick<Token, "launch">, auctions: boolean): Signal | undefined {
  if (token.launch === "instant") {
    return {
      key: "instant",
      ...signs.instant,
      name: "instant launch",
      tip: auctions ? "Launched at once, without an auction" : "Launched at once",
    };
  }
  if (!auctions) return undefined;
  return {
    key: "auction",
    ...signs.auction,
    name: "auction launch",
    tip: "Launched after an auction",
  };
}

/**
 * The signals as one button of icons, then a line and how it launched, as on
 * the token page: resting on any of them, or focusing it, shows them all in
 * one tip, one line each. Its name lists them short ("Signals: founders
 * locked, auction launch"), the tip in full. With a fine pointer it sits above the
 * card's link, as the score does; on touch a tap opens the token. `class` sets
 * the icons' gap and size. The token page shows the signals as badges
 * (token/signal-badges.tsx) and the launch in words (token/token-header.tsx).
 */
export function Signals(props: { token: Token; class?: string }) {
  const signals = () => signalsOf(props.token);
  const auctions = useAuctions();
  const launch = () => launchSignal(props.token, auctions());
  const all = () => [...signals(), launch()].filter((signal) => signal !== undefined);
  return (
    <Show when={all().length > 0}>
      <Tooltip type="description">
        <TooltipTrigger
          render={(part) => (
            <button
              {...part}
              type="button"
              aria-label={`Signals: ${all()
                .map((signal) => signal.name)
                .join(", ")}`}
              class={cn(
                "flex items-center gap-1.5 rounded-xs pointer-fine:relative pointer-fine:z-10 pointer-fine:cursor-help",
                props.class,
              )}
            >
              <For each={signals()} keyed={(signal) => signal.key}>
                {(signal) => <Sign of={signal().key} class="size-3" />}
              </For>
              <Show when={launch()}>
                {(signal) => (
                  <>
                    <Show when={signals().length > 0}>
                      <span aria-hidden="true" class="mx-0.5 h-3 w-px bg-current/30" />
                    </Show>
                    <Sign of={signal().key} class="size-3" />
                  </>
                )}
              </Show>
            </button>
          )}
        />
        <TooltipContent class="flex max-w-72 flex-col gap-1.5">
          <For each={all()} keyed={(signal) => signal.key}>
            {(signal) => (
              <div class="flex gap-2">
                <Sign of={signal().key} class="mt-0.75 size-3.5" />
                <span>
                  {signal().tip}
                  <span class="sr-only">.</span>
                </span>
              </div>
            )}
          </For>
        </TooltipContent>
      </Tooltip>
    </Show>
  );
}

type TokenCardProps = {
  token: Token;
  class?: string;
};

export function TokenCard(props: TokenCardProps) {
  return (
    <article class={cn(cardLift, props.class)}>
      <div
        style={pictureStyle(props.token)}
        class={cn(cardFace, "flex h-31.5 flex-col gap-1.5 border-border picture-glow")}
      >
        <div class="flex gap-3.5">
          <TokenPicture token={props.token} />
          <div class="flex min-w-0 flex-1 flex-col justify-between pt-px pb-0.5">
            <div class="flex items-start justify-between gap-3 pr-2">
              <div class="flex min-w-0 gap-1.5">
                <h3 class="min-w-0">
                  <TokenLink token={props.token} class={cn(cardLink, "flex flex-col gap-px")}>
                    <span class="truncate text-lg leading-5.25 font-semibold">
                      {props.token.name}
                    </span>
                    <span class="truncate text-sm leading-4 text-text-muted">
                      ${props.token.ticker}
                    </span>
                  </TokenLink>
                </h3>
                <NameHintIcon token={props.token} class="h-5.25 items-center self-start" />
              </div>
              <CardScore
                score={props.token.score}
                class="gap-1.5 pt-0.75 text-[0.875rem] leading-4.5 font-semibold"
              />
            </div>
            <div class="flex h-4.5 items-center justify-between gap-3 pr-2">
              <p class="flex min-w-0 items-center gap-2">
                <PairAmount
                  value={props.token.marketCap}
                  pair={props.token.pair}
                  compact
                  label="Market cap"
                  class="text-base leading-4.5 font-medium"
                />
                <span title="24h change" class="flex">
                  <span class="sr-only">24h change </span>
                  <PriceChange
                    value={props.token.change24h}
                    icon="triangle"
                    class="text-sm leading-4"
                  />
                </span>
              </p>
              <Holders count={props.token.holders} />
            </div>
          </div>
        </div>
        <div class="flex h-6 items-center justify-between gap-3 rounded-md picture-band pr-2 pl-1.5">
          <div class="flex min-w-0 items-center gap-1.5">
            <FounderFaces founders={props.token.founders} />
            <FounderName founders={props.token.founders} class="text-band-text" />
          </div>
          {/* The launch's icon stands in a clock's place. "ago", or a stopwatch beside "3h" reads as time left. */}
          <div class="flex shrink-0 items-center gap-1 text-band-text">
            <Signals token={props.token} />
            <p class="text-xs">
              <span class="sr-only">Launched </span>
              <TimeAgo from={props.token.launchedAt} />
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}

/** A grid card's shape while tokens load, at the card's real size. */
export function TokenCardSkeleton(props: { class?: string }) {
  return (
    <div
      class={cn(
        "flex h-31.5 flex-col gap-1.5 rounded-[calc(var(--radius)+6px)] border border-border bg-surface p-1.75",
        props.class,
      )}
    >
      <div class="flex gap-3.5">
        <Skeleton class="size-20 rounded-md" />
        <div class="flex flex-1 flex-col justify-between pt-px pb-0.5">
          <div class="flex items-start justify-between pr-2">
            <div class="flex flex-col gap-2 pt-1">
              <Skeleton class="h-3 w-24 rounded-full" />
              <Skeleton class="h-2.5 w-12 rounded-full" />
            </div>
            <Skeleton class="mt-1 h-3 w-8 rounded-full" />
          </div>
          <div class="flex h-4.5 items-center justify-between pr-2">
            <Skeleton class="h-3 w-28 rounded-full" />
            <Skeleton class="h-2.5 w-10 rounded-full" />
          </div>
        </div>
      </div>
      <Skeleton class="h-6 rounded-md" />
    </div>
  );
}
