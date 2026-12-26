import { Skeleton } from "~/components/ui/skeleton";
import { cn } from "~/lib/cn";
import { type Token } from "~/lib/token";

import { CardScore } from "./card-score";
import { FounderFaces, FounderName } from "./founder-faces";
import { cardFace, cardLift, cardLink, Holders, PairAmount } from "./token-card";
import { TokenLink } from "./token-link";
import { pictureStyle, TokenPicture } from "./token-picture";

// A token in the Top tokens lane (Figma "Top tokens card"), shown when
// countdowns are off: shorter than a grid card, with less on it. The picture,
// the name and ticker paired with the score, then the bare 24h volume (the
// lane's heading names it) paired with the holders and the founders'
// pictures. No band; the glow sits behind the picture.

export function TopTokenCard(props: { token: Token; class?: string }) {
  return (
    <article class={cn(cardLift, props.class)}>
      <div
        style={pictureStyle(props.token)}
        class={cn(
          cardFace,
          "flex h-18 items-center gap-3 border-border picture-glow [--glow-at:35px_35px]",
        )}
      >
        <TokenPicture token={props.token} size="md" />
        <div class="flex min-w-0 flex-1 flex-col gap-1.75">
          <div class="flex items-center justify-between gap-3 pr-1.5">
            <h3 class="min-w-0 truncate">
              <TokenLink
                token={props.token}
                class={cn(cardLink, "flex min-w-0 items-baseline gap-1.5")}
              >
                <span class="truncate text-base leading-4.5 font-semibold">{props.token.name}</span>
                <span class="text-xs text-text-muted">${props.token.ticker}</span>
              </TokenLink>
            </h3>
            <CardScore score={props.token.score} class="text-sm leading-4 font-semibold" />
          </div>
          <div class="flex items-center justify-between gap-3 pr-1.5">
            <PairAmount
              value={props.token.volume24h}
              pair={props.token.pair}
              compact
              label="24h volume"
              class="text-[0.875rem] leading-4.25 font-medium"
            />
            <div class="flex shrink-0 items-center gap-2.5">
              <Holders count={props.token.holders} compact />
              <FounderFaces founders={props.token.founders} size="sm" />
              <span class="sr-only">
                <FounderName founders={props.token.founders} />
              </span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

/** A Top tokens card's shape while it loads. */
export function TopTokenCardSkeleton(props: { class?: string }) {
  return (
    <div
      class={cn(
        "flex h-18 items-center gap-3 rounded-[calc(var(--radius)+6px)] border border-border bg-surface p-1.75",
        props.class,
      )}
    >
      <Skeleton class="size-14 rounded-md" />
      <div class="flex flex-1 flex-col gap-3 pr-1.5">
        <div class="flex justify-between">
          <Skeleton class="h-3 w-24 rounded-full" />
          <Skeleton class="h-3 w-7 rounded-full" />
        </div>
        <div class="flex justify-between">
          <Skeleton class="h-3 w-16 rounded-full" />
          <Skeleton class="h-3 w-14 rounded-full" />
        </div>
      </div>
    </div>
  );
}
