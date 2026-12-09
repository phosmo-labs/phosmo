import { For, Match, Show, Switch } from "solid-js";

import { Amount } from "~/components/ui/amount";
import { Avatar } from "~/components/ui/avatar";
import { Badge, type BadgeVariant } from "~/components/ui/badge";
import { Card } from "~/components/ui/card";
import { ChainBadge } from "~/components/ui/chain-badge";
import { Countdown } from "~/components/ui/countdown";
import { Progress } from "~/components/ui/progress";
import { ScoreBar, scoreLevel, scoreWords } from "~/components/ui/score-bar";
import { Skeleton } from "~/components/ui/skeleton";
import { TimeAgo } from "~/components/ui/time-ago";
import { InfoTip } from "~/components/ui/tooltip";
import { cn } from "~/lib/cn";
import { multiNetwork } from "~/lib/features";
import { formatAmount, formatCount } from "~/lib/format";
import {
  monNumber,
  percentOfMinimum,
  raised,
  type Seed,
  seedHref,
  type SeedStage,
} from "~/lib/seed";
import type { SeedScoreSummary } from "~/lib/seed-score";

// A seed in a list (wireframe "Seed card"): who, where the raise stands, and
// the score. The whole card is one link to the seed page; the score's info
// button sits above it, so a tap there opens the tip instead.

const badges = {
  upcoming: { label: "Upcoming", variant: "outline" },
  open: { label: "Live", variant: "accent" },
  finalizing: { label: "Launching", variant: "accent" },
  launched: { label: "Launched", variant: "neutral" },
  missed: { label: "Failed", variant: "neutral" },
  refunding: { label: "Failed", variant: "neutral" },
} satisfies Record<SeedStage, { label: string; variant: BadgeVariant }>;

/** How many losses the tip lists; the seed page has every factor. */
const TIP_LOSSES = 3;

const whole = (value: bigint) => formatAmount(value, { fractionDigits: 0 });
const plural = (count: number, word: string) =>
  `${formatCount(count)} ${word}${count === 1 ? "" : "s"}`;

export function SeedCard(props: { seed: Seed; class?: string }) {
  const failed = () => props.seed.stage === "missed" || props.seed.stage === "refunding";
  const maxReached = () => props.seed.committed >= props.seed.maximum;
  const percent = () => percentOfMinimum(props.seed);
  return (
    <Card
      class={cn(
        "relative min-w-0 rounded-xl transition-colors duration-fast hover:border-border-strong has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-focus-ring",
        props.class,
      )}
    >
      {/* The badges share a row each with the text, so a long badge cuts the name, not the ticker line. */}
      <div class="flex items-center gap-3 px-(--card-inset)">
        <Avatar
          look="gradient"
          name={props.seed.name}
          address={props.seed.address}
          size="lg"
          decorative
        />
        <div class="grid min-w-0 flex-1 gap-0.5">
          <div class="flex items-center justify-between gap-2">
            <h2 class="truncate text-base leading-snug font-semibold">
              {/* Stretched over the card: the card is the link. */}
              <a href={seedHref(props.seed)} class="outline-none after:absolute after:inset-0">
                {props.seed.name}
              </a>
            </h2>
            <Badge variant={badges[props.seed.stage].variant}>
              {badges[props.seed.stage].label}
            </Badge>
          </div>
          <div class="flex items-center justify-between gap-2">
            <p class="truncate text-text-muted">
              ${props.seed.ticker} · {plural(props.seed.founders, "founder")}
            </p>
            <Show when={multiNetwork}>
              <ChainBadge chain={props.seed.chain} iconOnly />
            </Show>
          </div>
        </div>
      </div>

      <div class="grid gap-2 px-(--card-inset)">
        <div class="flex items-baseline justify-between gap-3">
          <p class="font-semibold">
            <Show
              when={props.seed.stage === "launched"}
              fallback={
                <>
                  <Amount value={props.seed.committed} fractionDigits={0} /> MON committed
                </>
              }
            >
              <Amount value={raised(props.seed)} fractionDigits={0} /> MON raised
            </Show>
          </p>
          <p class="shrink-0 text-text-muted tabular-nums">
            <Switch>
              <Match when={props.seed.stage === "upcoming"}>
                <span aria-hidden="true">—</span>
                <span class="sr-only">Not open yet</span>
              </Match>
              <Match when={props.seed.stage === "launched"}>
                Launched <TimeAgo from={props.seed.launchedAt ?? props.seed.closesAt} />
              </Match>
              {/* The minimum was met, so the percent would hide why it failed. */}
              <Match when={props.seed.stage === "refunding"}>Launch failed</Match>
              <Match when={maxReached()}>Max reached</Match>
              <Match when>
                {/* Past the minimum the bar is full; the percent says how far past. */}
                <span class={cn(percent() >= 100 && !failed() && "font-medium text-success")}>
                  {formatCount(percent())}%
                </span>{" "}
                of min
              </Match>
            </Switch>
          </p>
        </div>
        {/* Runs to the minimum, the line between launch and refund; what comes past it is in the percent. */}
        <Progress
          size="sm"
          aria-label="Raise"
          value={Math.min(monNumber(props.seed.committed), monNumber(props.seed.minimum))}
          max={monNumber(props.seed.minimum)}
          muted={failed()}
          getValueLabel={() =>
            `${whole(props.seed.committed)} MON committed, ${formatCount(percent())}% of the ${whole(props.seed.minimum)} MON minimum`
          }
        />
        {/* Backers, time and score share one row: no divider, nothing stacked under the raise. */}
        <div class="flex items-center justify-between gap-3 text-text-muted">
          <span class="min-w-0 truncate">
            {plural(props.seed.backers, "backer")} ·{" "}
            <Switch>
              <Match when={props.seed.stage === "upcoming"}>
                <Countdown to={props.seed.opensAt} prefix="Opens in " ended="Opening" units={1} />
              </Match>
              <Match when={props.seed.stage === "open"}>
                <Countdown to={props.seed.closesAt} prefix="Ends in " ended="Closing" units={1} />
              </Match>
              <Match when={props.seed.stage === "finalizing"}>Window closed</Match>
              <Match when={props.seed.stage === "launched"}>Trading on DEX</Match>
              <Match when={failed()}>Refunds open</Match>
            </Switch>
          </span>
          <span class="flex shrink-0 items-center gap-1">
            <ScoreBar value={props.seed.score.value} class="w-12" />
            <InfoTip label={`About ${props.seed.name}'s score`} class="relative z-10 -my-1 -mr-1.5">
              <ScoreTip score={props.seed.score} />
            </InfoTip>
          </span>
        </div>
      </div>
    </Card>
  );
}

/** The score and the terms that cost it the most points, each named by its term. */
export function ScoreTip(props: { score: SeedScoreSummary }) {
  return (
    <div class="grid gap-1.5">
      <p class="font-medium">
        {scoreWords[scoreLevel(props.score.value)]} ·{" "}
        <span class="tabular-nums">{props.score.value} / 100</span>
      </p>
      <Show when={props.score.losses.length > 0} fallback={<p>Full points on every factor</p>}>
        <ul class="grid gap-0.5">
          <For each={props.score.losses.slice(0, TIP_LOSSES)}>
            {(loss) => (
              <li class="flex gap-2">
                <span class="w-7 shrink-0 text-right tabular-nums">−{loss.points}</span>
                <span>{loss.label}</span>
              </li>
            )}
          </For>
        </ul>
      </Show>
      <Show when={props.score.capped}>
        <p class="text-text-muted">Capped at Weak while founder tokens don't vest</p>
      </Show>
      <p class="text-text-muted">All factors on the seed page</p>
    </div>
  );
}

/** A card's shape while seeds load. */
export function SeedCardSkeleton(props: { class?: string }) {
  return (
    <Card class={cn("rounded-xl", props.class)}>
      <div class="flex items-center gap-3 px-(--card-inset)">
        <Skeleton class="size-10 rounded-full" />
        <div class="grid flex-1 gap-2">
          <div class="flex items-center justify-between">
            <Skeleton class="h-4 w-24" />
            <Skeleton class="h-6 w-12 rounded-full" />
          </div>
          <Skeleton class="h-3.5 w-32" />
        </div>
      </div>
      <div class="grid gap-2 px-(--card-inset)">
        <div class="flex justify-between">
          <Skeleton class="h-4 w-36" />
          <Skeleton class="h-4 w-16" />
        </div>
        <Skeleton class="h-1.5 rounded-full" />
        <div class="flex justify-between">
          <Skeleton class="h-3.5 w-32" />
          <Skeleton class="h-3.5 w-20" />
        </div>
      </div>
    </Card>
  );
}
