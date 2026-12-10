import Clock from "@lucide/solid/icons/clock";
import { Match, Switch } from "solid-js";

import { Countdown } from "~/components/ui/countdown";
import { TimeAgo } from "~/components/ui/time-ago";
import { cn } from "~/lib/cn";
import type { Seed, SeedStage } from "~/lib/seed";

// Where a seed stands in time, three ways: a chip on a card's cover, a pill
// in the table's last column, a line under the percent in a phone's list.
// A seed that is open or about to open counts down; the others say what
// happened, with a dot or a tint in the status colour.

type TimedSeed = Pick<Seed, "stage" | "opensAt" | "closesAt" | "launchedAt">;

/** "19h left", or "Opens in 23h" before the window opens. */
function TimeLeft(props: { seed: TimedSeed }) {
  return (
    <Switch>
      <Match when={props.seed.stage === "upcoming"}>
        <Countdown to={props.seed.opensAt} prefix="Opens in " ended="Opening" units={1} />
      </Match>
      <Match when>
        <Countdown to={props.seed.closesAt} suffix=" left" ended="Closing" units={1} />
      </Match>
    </Switch>
  );
}

const timed = (stage: SeedStage) => stage === "upcoming" || stage === "open";
const failed = (stage: SeedStage) => stage === "missed" || stage === "refunding";

const dots = {
  finalizing: "bg-accent-brand",
  launched: "bg-success",
  missed: "bg-danger",
  refunding: "bg-danger",
} satisfies Partial<Record<SeedStage, string>>;

/** The chip on a cover: dark glass, since it sits on an image in either theme. */
export function CoverChip(props: { seed: TimedSeed; class?: string }) {
  return (
    <span
      class={cn(
        "absolute top-2.5 left-2.5 inline-flex h-6.5 items-center gap-1.25 rounded-full border border-cover-chip-border bg-cover-chip pr-2.25 pl-2 text-xs font-medium text-cover-chip-text backdrop-blur-md",
        props.class,
      )}
    >
      <Switch>
        <Match when={timed(props.seed.stage)}>
          <Clock aria-hidden="true" class="size-3.25" />
          <TimeLeft seed={props.seed} />
        </Match>
        <Match when>
          <span
            aria-hidden="true"
            class={cn("ml-px size-1.75 rounded-full", dots[props.seed.stage as keyof typeof dots])}
          />
          <span>
            <StatusWords seed={props.seed} />
          </span>
        </Match>
      </Switch>
    </span>
  );
}

/** What happened, for a seed that no longer counts down. */
function StatusWords(props: { seed: TimedSeed; refunds?: boolean }) {
  return (
    <Switch>
      <Match when={props.seed.stage === "finalizing"}>Launching</Match>
      <Match when={props.seed.stage === "launched"}>
        Launched <TimeAgo from={props.seed.launchedAt ?? props.seed.closesAt} />
      </Match>
      <Match when={props.refunds}>Refunds open</Match>
      <Match when>Failed</Match>
    </Switch>
  );
}

const pills = {
  upcoming: "border-border bg-surface-2 text-text-muted",
  finalizing: "border-accent-brand/30 bg-accent-subtle text-accent-text",
  launched: "border-success/30 bg-success-subtle text-success",
  failed: "border-danger/30 bg-danger-subtle text-danger-text",
};

/** The table's last column: the time left as plain text, else a pill. The last hour reads in full colour. */
export function StatusPill(props: { seed: TimedSeed }) {
  return (
    <Switch>
      <Match when={props.seed.stage === "open"}>
        <span class="text-text-muted [&>[data-soon]]:text-text">
          <TimeLeft seed={props.seed} />
        </span>
      </Match>
      <Match when>
        <span
          class={cn(
            "inline-flex h-6 items-center rounded-full border px-2 text-xs font-medium",
            failed(props.seed.stage)
              ? pills.failed
              : pills[props.seed.stage as "upcoming" | "finalizing" | "launched"],
          )}
        >
          {/* One flex item: a flex box trims the spaces between bare text and elements. */}
          <span>
            <Switch>
              <Match when={props.seed.stage === "upcoming"}>
                <TimeLeft seed={props.seed} />
              </Match>
              <Match when>
                <StatusWords seed={props.seed} refunds />
              </Match>
            </Switch>
          </span>
        </span>
      </Match>
    </Switch>
  );
}

const lineColors = {
  finalizing: "text-accent-text",
  launched: "text-success",
  missed: "text-danger-text",
  refunding: "text-danger-text",
} satisfies Partial<Record<SeedStage, string>>;

/** The second line in a phone's list row, under the percent. */
export function StatusLine(props: { seed: TimedSeed; class?: string }) {
  return (
    <span
      class={cn(
        "text-xs text-text-muted",
        lineColors[props.seed.stage as keyof typeof lineColors],
        props.class,
      )}
    >
      <Switch>
        <Match when={timed(props.seed.stage)}>
          <TimeLeft seed={props.seed} />
        </Match>
        <Match when>
          <StatusWords seed={props.seed} refunds />
        </Match>
      </Switch>
    </span>
  );
}
