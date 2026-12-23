import Clock from "@lucide/solid/icons/clock";
import Droplets from "@lucide/solid/icons/droplets";
import Lock from "@lucide/solid/icons/lock";
import Timer from "@lucide/solid/icons/timer";
import Users from "@lucide/solid/icons/users";
import { dynamic } from "@solidjs/web";
import { For, Show } from "solid-js";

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
// picture's colour: the founders on the left, the signals and the age on the
// right. A faint glow of the same colour sits behind the picture. The card is
// one link to the token page; the signals carry tips above it for pointers
// that hover.

/**
 * A card that lifts: hover raises it 2px, fades a soft shadow in under it and
 * strengthens its border; in dark, where that shadow barely shows, the face
 * also lightens half a step. Nothing inside moves, so it reads as one rigid
 * card. Pressed, it drops back to rest with a contact shadow.
 * The shadows sit on two layers under the card and fade through opacity.
 * `cardFace` goes on the card's own box inside.
 */
export const cardLift = [
  "group/card relative isolate rounded-[calc(var(--radius)+6px)] ease-out",
  "motion-safe:transition-[translate] motion-safe:duration-normal motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 motion-safe:active:duration-fast",
  "before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:opacity-0 before:shadow-card-lift before:transition-opacity before:duration-normal hover:before:opacity-100 active:before:opacity-0 active:before:duration-fast",
  "after:absolute after:inset-0 after:-z-10 after:rounded-[inherit] after:opacity-0 after:shadow-card-contact after:transition-opacity after:duration-normal hover:after:opacity-100 active:after:opacity-100 active:after:shadow-card-press",
  "has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-focus-ring",
];

/** The card's box: 1px border inside, 8 from the edge to the content, clipped. */
export const cardFace =
  "relative overflow-hidden rounded-[inherit] border bg-surface p-1.75 transition-colors duration-normal ease-out group-hover/card:border-card-hover-border group-hover/card:bg-card-hover group-active/card:duration-fast";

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

type Signal = { Icon: typeof Lock; name: string; tip: string; color: string };

/** What a token did at launch that the score counts, as icons: 0 to 3. */
function signals(token: Token): Signal[] {
  const list: Signal[] = [];
  if (foundersLocked(token)) {
    const days = shortestLock(token);
    list.push({
      Icon: Lock,
      name: "founders locked",
      tip: `Founders locked for ${days === 1 ? "1 day" : `${formatCount(days)} days`} or more`,
      color: "text-signal-locks",
    });
  }
  if (token.countdown) {
    list.push({
      Icon: Timer,
      name: "countdown",
      tip: "Launched after a countdown",
      color: "text-signal-countdown",
    });
  }
  if (token.lpSupport) {
    list.push({
      Icon: Droplets,
      name: "LP support",
      tip: "LP support: part of the fee goes back into the pool",
      color: "text-signal-support",
    });
  }
  return list;
}

/**
 * The signals as one button of icons: resting on any of them, or focusing
 * it, shows every signal in one tip, one line each. Its name lists them
 * short ("Signals: founders locked, countdown"), the tip in full. With a
 * fine pointer it sits above the card's link, as the score does; on touch a
 * tap opens the token. No signals, no button. `class` sets the icons' gap and
 * size. The token page, where nothing lies under them, makes them a link to
 * the score (`href`) and has room to write each one out (`words`).
 */
export function Signals(props: {
  token: Token;
  words?: boolean;
  href?: string;
  onClick?: (event: MouseEvent) => void;
  class?: string;
}) {
  const list = () => signals(props.token);
  const Trigger = dynamic(() => (props.href ? "a" : "button"));
  return (
    <Show when={list().length > 0}>
      <Tooltip type="description">
        <TooltipTrigger
          render={(part) => (
            <Trigger
              {...part}
              {...(props.href ? { href: props.href, onClick: props.onClick } : { type: "button" })}
              aria-label={`Signals: ${list()
                .map((signal) => signal.name)
                .join(", ")}`}
              class={cn(
                "flex items-center gap-1.5 rounded-xs",
                !props.href && "pointer-fine:relative pointer-fine:z-10 pointer-fine:cursor-help",
                props.class,
              )}
            >
              <For each={list()} keyed={(signal) => signal.name}>
                {(signal) => {
                  const Icon = dynamic(() => signal().Icon);
                  const icon = () => (
                    <Icon aria-hidden="true" class={cn("size-3 shrink-0", signal().color)} />
                  );
                  return (
                    <Show when={props.words} fallback={icon()}>
                      <span class="flex items-center gap-1.5 whitespace-nowrap">
                        {icon()}
                        <span class="first-letter:uppercase">{signal().name}</span>
                      </span>
                    </Show>
                  );
                }}
              </For>
            </Trigger>
          )}
        />
        <TooltipContent class="flex max-w-72 flex-col gap-1.5">
          <For each={list()} keyed={(signal) => signal.name}>
            {(signal) => {
              const Icon = dynamic(() => signal().Icon);
              return (
                <div class="flex gap-2">
                  <Icon
                    aria-hidden="true"
                    class={cn("mt-0.75 size-3.5 shrink-0", signal().color)}
                  />
                  <span>
                    {signal().tip}
                    <span class="sr-only">.</span>
                  </span>
                </div>
              );
            }}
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
          <div class="flex shrink-0 items-center gap-2.5 text-band-text">
            <Signals token={props.token} />
            <p class="flex items-center gap-1 text-xs">
              <Clock aria-hidden="true" class="size-3" />
              <span class="sr-only">Launched </span>
              <TimeAgo from={props.token.launchedAt} short />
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
