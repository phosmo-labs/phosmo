import type { ComponentProps } from "@solidjs/web";
import {
  MeterIndicator as SdkMeterIndicator,
  MeterTrack as SdkMeterTrack,
  Meter as SdkMeter,
} from "@ui-sdk/solid/meter";
import { omit, Show } from "solid-js";

import { cn } from "~/lib/cn";

// A seed's score, 0 to 100, as one bar tinted by level (app-structure.md,
// "Score look"). A reading, not a task, so it is a ui-sdk Meter. In a card it
// is the bar alone beside an info button; on the seed page `showLevel` adds the
// word and number.

export type ScoreLevel = "weak" | "fair" | "strong";

// Where the levels start. components/ui imports only itself (no workspace
// packages), so these copy the founders' tiers from @phosmo/score; score-bar.test.ts
// fails if the two drift apart.
export const FAIR_FROM = 50;
export const STRONG_FROM = 75;

export function scoreLevel(score: number): ScoreLevel {
  if (score < FAIR_FROM) return "weak";
  if (score < STRONG_FROM) return "fair";
  return "strong";
}

/** Each level as a word: "Strong". */
export const scoreWords = { weak: "Weak", fair: "Fair", strong: "Strong" } satisfies Record<
  ScoreLevel,
  string
>;

/** The levels with the scores they span, the best first. */
export const scoreLevels = [
  { level: "strong", range: `${STRONG_FROM}–100` },
  { level: "fair", range: `${FAIR_FROM}–${STRONG_FROM - 1}` },
  { level: "weak", range: `0–${FAIR_FROM - 1}` },
] satisfies { level: ScoreLevel; range: string }[];

/** Each level's colour, for a bar or a dot. */
export const scoreFills = {
  weak: "bg-score-weak",
  fair: "bg-score-fair",
  strong: "bg-score-strong",
} satisfies Record<ScoreLevel, string>;

export type ScoreBarProps = Omit<
  ComponentProps<typeof SdkMeter>,
  "class" | "value" | "min" | "max" | "format" | "children"
> & {
  value: number;
  /** The word and "82 / 100" beside the bar, for the seed page. */
  showLevel?: boolean;
  class?: string;
};

/** Named "Score" unless `aria-label` says otherwise; screen readers hear "82 of 100, Strong". */
export function ScoreBar(props: ScoreBarProps) {
  const rest = omit(props, "class", "value", "showLevel");
  const level = () => scoreLevel(props.value);
  return (
    <SdkMeter
      aria-label="Score"
      {...rest}
      value={props.value}
      getValueLabel={(value) => `${value} of 100, ${scoreWords[scoreLevel(value)]}`}
      data-level={level()}
      class={cn("flex items-center gap-3", props.class)}
    >
      <SdkMeterTrack class="h-2 min-w-12 flex-1 overflow-hidden rounded-full bg-score-track">
        <SdkMeterIndicator class={cn("h-full rounded-full", scoreFills[level()])} />
      </SdkMeterTrack>
      <Show when={props.showLevel}>
        <span aria-hidden="true" class="shrink-0 text-sm whitespace-nowrap">
          <span class="font-medium">{scoreWords[level()]}</span>
          <span class="text-text-muted tabular-nums"> {props.value} / 100</span>
        </span>
      </Show>
    </SdkMeter>
  );
}

/**
 * One factor's points as a small bar, in the colour its share of them would
 * have as a score, so the weak one stands out. Decorative: the points stand
 * beside it. `class` sets its width.
 */
export function ScorePartBar(props: { points: number; max: number; class?: string }) {
  const percent = () => (props.points / props.max) * 100;
  return (
    <span
      aria-hidden="true"
      class={cn("h-1 overflow-hidden rounded-full bg-score-track", props.class)}
    >
      <span
        class={cn("block h-full rounded-full", scoreFills[scoreLevel(percent())])}
        style={{ width: `${percent()}%` }}
      />
    </span>
  );
}

export type ScoreDotProps = {
  value: number;
  class?: string;
};

/**
 * The score where a bar won't fit, like a token card or a table cell: a dot
 * in the level's colour, then the number. Screen readers hear "Score 82 of
 * 100, Strong".
 */
export function ScoreDot(props: ScoreDotProps) {
  const level = () => scoreLevel(props.value);
  return (
    <span
      data-level={level()}
      class={cn("inline-flex items-center gap-1.25 font-medium", props.class)}
    >
      <span aria-hidden="true" class={cn("size-2 shrink-0 rounded-full", scoreFills[level()])} />
      <span>
        <span class="sr-only">Score </span>
        {props.value}
        <span class="sr-only"> of 100, {scoreWords[level()]}</span>
      </span>
    </span>
  );
}
