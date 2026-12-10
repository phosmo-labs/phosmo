import Users from "@lucide/solid/icons/users";
import { For, Match, Show, Switch } from "solid-js";

import { Amount } from "~/components/ui/amount";
import { tipLook } from "~/components/ui/raise-bar";
import { ScoreDot, scoreLevel, scoreWords } from "~/components/ui/score-bar";
import { Skeleton } from "~/components/ui/skeleton";
import { TimeAgo } from "~/components/ui/time-ago";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";
import { cn } from "~/lib/cn";
import { formatAmount, formatCount } from "~/lib/format";
import { raised, type Seed, seedHref, type SeedSort } from "~/lib/seed";
import type { SeedScoreSummary } from "~/lib/seed-score";

import { SeedCover, SeedIcon } from "./seed-art";
import { RaisePercent, SeedRaiseBar } from "./seed-raise";
import { CoverChip } from "./seed-status";

// A seed in Discover's grid (direction D): a big cover, then three lines,
// the name, the raise bar with the score at its end, and the percent of the
// minimum with the backers. The whole card is one link to the seed page; the
// score and the minimum line carry tips above it, for pointers that hover.
//
// Hover lifts the whole card 2px, fades a soft shadow in under it and
// strengthens its border; nothing inside moves or changes fill, so it reads
// as one rigid card. Pressed, it drops back to rest with a contact shadow.

const failed = (seed: Pick<Seed, "stage">) => seed.stage === "missed" || seed.stage === "refunding";

const whole = (value: bigint) => formatAmount(value, { fractionDigits: 0 });

/** How many losses the tip lists; the seed page has every factor. */
const TIP_LOSSES = 3;

// The lift and its shadows. The shadows sit on two layers under the card and
// fade through opacity; the press swaps the contact shadow for a smaller one.
const lift = [
  "group/seed relative isolate rounded-xl ease-out",
  "motion-safe:transition-[translate] motion-safe:duration-normal motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 motion-safe:active:duration-fast",
  "before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:opacity-0 before:shadow-card-lift before:transition-opacity before:duration-normal hover:before:opacity-100 active:before:opacity-0 active:before:duration-fast",
  "after:absolute after:inset-0 after:-z-10 after:rounded-[inherit] after:opacity-0 after:shadow-card-contact after:transition-opacity after:duration-normal hover:after:opacity-100 active:after:opacity-100 active:after:shadow-card-press",
  "has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-focus-ring",
];

export type SeedCardProps = {
  seed: Seed;
  /** The list's sort: Newest shows when a seed was created in place of its backers. */
  sort?: SeedSort;
  class?: string;
};

export function SeedCard(props: SeedCardProps) {
  return (
    <article class={cn(lift, props.class)}>
      <div class="relative flex h-full flex-col overflow-hidden rounded-[inherit] border border-border bg-surface transition-colors duration-normal ease-out group-hover/seed:border-card-hover-border group-active/seed:duration-fast">
        <SeedCover seed={props.seed} faded={failed(props.seed)}>
          <CoverChip seed={props.seed} />
        </SeedCover>
        <div class="flex flex-col gap-2.5 px-3.5 pt-3 pb-3.5">
          <h2 class="flex min-w-0 items-center gap-2">
            <SeedIcon seed={props.seed} faded={failed(props.seed)} />
            {/* Stretched over the card: the card is the link. */}
            <a
              href={seedHref(props.seed)}
              class={cn(
                "min-w-0 truncate leading-5 outline-none after:absolute after:inset-0",
                failed(props.seed) && "text-text-muted",
              )}
            >
              <span class="text-base font-semibold">{props.seed.name}</span>
              <span class="ml-1.5 text-sm text-text-muted">${props.seed.ticker}</span>
            </a>
          </h2>
          <div class="flex items-center gap-2.5">
            <SeedRaiseBar seed={props.seed} class="flex-1" />
            <ScoreWithTip score={props.seed.score} class="text-sm" />
          </div>
          <div class="flex min-w-0 items-baseline justify-between gap-3 text-sm whitespace-nowrap text-text-muted">
            <p class="min-w-0 truncate">
              <Switch>
                <Match when={props.seed.stage === "upcoming"}>
                  <span class="text-base font-semibold">Not open yet</span>
                </Match>
                <Match when={props.seed.stage === "launched"}>
                  <span class="text-base font-semibold text-text">
                    <Amount value={raised(props.seed)} fractionDigits={0} class="normal-nums" /> MON
                  </span>{" "}
                  raised
                </Match>
                <Match when>
                  <RaisePercent seed={props.seed} class="text-base" /> of{" "}
                  {whole(props.seed.minimum)} MON
                </Match>
              </Switch>
            </p>
            <p class="flex shrink-0 items-center gap-1.25">
              <Switch>
                <Match when={props.seed.stage === "upcoming"}>
                  {whole(props.seed.minimum)} MON min
                </Match>
                <Match when={failed(props.seed)}>Refunded</Match>
                <Match when={props.sort === "newest"}>
                  Created <TimeAgo from={props.seed.createdAt} />
                </Match>
                <Match when>
                  <Backers seed={props.seed} />
                </Match>
              </Switch>
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}

/** Total backers, with a people icon for the word, and the green gain of the last 24 hours while open. */
function Backers(props: { seed: Seed }) {
  return (
    <>
      <Users aria-hidden="true" class="size-3.5" />
      <span>
        <span class="sr-only">Backers: </span>
        {formatCount(props.seed.backers)}
      </span>
      <Show when={props.seed.stage === "open" && props.seed.backers24h > 0}>
        <span class="font-medium text-success">
          +{formatCount(props.seed.backers24h)}
          <span class="sr-only"> in the last 24 hours</span>
        </span>
      </Show>
    </>
  );
}

/** The score dot and number, with a tip on what cost it points on hover or focus. */
export function ScoreWithTip(props: { score: SeedScoreSummary; class?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={(part) => (
          // A button, so a keyboard reaches the tip too. On touch the card's
          // link stays on top: a tap opens the seed page.
          <button
            {...part}
            type="button"
            class={cn(
              "shrink-0 rounded-sm pointer-fine:relative pointer-fine:z-10 pointer-fine:cursor-help",
              props.class,
            )}
          >
            <ScoreDot value={props.score.value} />
          </button>
        )}
      />
      <TooltipContent class={tipLook}>
        <ScoreTip score={props.score} />
      </TooltipContent>
    </Tooltip>
  );
}

/** The score and the terms that cost it the most points, each named by its term. */
export function ScoreTip(props: { score: SeedScoreSummary }) {
  return (
    <>
      <strong>
        {scoreWords[scoreLevel(props.score.value)]} ·{" "}
        <span class="tabular-nums">{props.score.value} / 100</span>
      </strong>
      <Show when={props.score.losses.length > 0} fallback={<p>Full points on every factor.</p>}>
        <ul class="grid gap-0.5">
          <For each={props.score.losses.slice(0, TIP_LOSSES)}>
            {(loss) => (
              <li class="flex gap-2">
                <span class="w-6 shrink-0 text-right tabular-nums">−{loss.points}</span>
                <span>{loss.label}</span>
              </li>
            )}
          </For>
        </ul>
      </Show>
      <Show when={props.score.capped}>
        <p class="pt-1">Capped at Weak while founder tokens don't vest.</p>
      </Show>
      <p class="pt-1">Every factor is on the seed page.</p>
    </>
  );
}

/** A card's shape while seeds load, at the card's real size. */
export function SeedCardSkeleton(props: { class?: string }) {
  return (
    <div
      class={cn(
        "flex flex-col overflow-hidden rounded-xl border border-border bg-surface",
        props.class,
      )}
    >
      <Skeleton class="aspect-[4/3] rounded-none" />
      <div class="flex flex-col gap-2.5 px-3.5 pt-3 pb-3.5">
        <div class="flex h-5 items-center gap-2">
          <Skeleton class="size-4 rounded-sm" />
          <Skeleton class="h-2.5 w-16 rounded-full" />
          <Skeleton class="h-2.5 w-8 rounded-full" />
        </div>
        <div class="flex h-3.5 items-center gap-2.5">
          <Skeleton class="h-1 flex-1 rounded-full" />
          <Skeleton class="h-2.5 w-6 rounded-full" />
        </div>
        <div class="flex h-5 items-center justify-between">
          <Skeleton class="h-3 w-24 rounded-full" />
          <Skeleton class="h-3 w-12 rounded-full" />
        </div>
      </div>
    </div>
  );
}
