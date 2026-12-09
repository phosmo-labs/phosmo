import type { ComponentProps } from "@solidjs/web";
import {
  ProgressIndicator as SdkProgressIndicator,
  ProgressLabel as SdkProgressLabel,
  ProgressTrack as SdkProgressTrack,
  ProgressValue as SdkProgressValue,
  Progress as SdkProgress,
} from "@ui-sdk/solid/progress";
import { omit, Show } from "solid-js";

import { cn } from "~/lib/cn";

// How far something has come toward a goal, like a seed's raise. Progress >
// ProgressLabel + ProgressValue, then the bar, which Progress draws itself. A
// `marker` is a goal short of the end, like a raise's minimum on a bar that
// runs to its max: a tick on the track, and the fill turns green once it
// passes. `muted` greys the fill for a raise that ended without launching. A
// reading within a range, like the score, is a Meter: ScoreBar.

export type ProgressSize = "sm" | "md";

export type ProgressProps = Omit<ComponentProps<typeof SdkProgress>, "class" | "value"> & {
  /** How far it has come, between `min` and `max` (0 to 100 by default). */
  value: number;
  /** sm: a thin bar in a card; md: the seed page. */
  size?: ProgressSize;
  /** A goal between `min` and `max`, like a raise's minimum: drawn as a tick; reaching it turns the fill green. */
  marker?: number;
  /** A grey fill, for a raise that ended without launching: how far it got, not a goal still open. */
  muted?: boolean;
  class?: string;
};

const tracks = {
  sm: "h-1.5",
  md: "h-2.5",
} satisfies Record<ProgressSize, string>;

/** Name it with a ProgressLabel or `aria-label`; `getValueLabel` for text like "7,200 of 10,000 MON". */
export function Progress(props: ProgressProps) {
  const rest = omit(props, "class", "children", "size", "marker", "muted");
  const reached = () => props.marker !== undefined && props.value >= props.marker;
  // Where the tick sits along the track, 0 to 100.
  const markerAt = () => {
    const min = props.min ?? 0;
    const max = props.max ?? 100;
    return max > min
      ? Math.min(100, Math.max(0, (((props.marker ?? min) - min) / (max - min)) * 100))
      : 0;
  };
  return (
    <SdkProgress
      {...rest}
      data-reached={reached() ? "" : undefined}
      class={cn("grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-1.5", props.class)}
    >
      {props.children}
      <div class="relative col-span-2">
        <SdkProgressTrack
          class={cn("overflow-hidden rounded-full bg-track", tracks[props.size ?? "md"])}
        >
          {/* ui-sdk sets the width; reaching the marker or the end turns it green. */}
          <SdkProgressIndicator
            class={cn(
              "h-full rounded-full transition-[width] duration-slow ease-out",
              props.muted
                ? "bg-text-disabled"
                : "bg-accent in-data-reached:bg-success data-complete:bg-success",
            )}
          />
        </SdkProgressTrack>
        <Show when={props.marker !== undefined}>
          {/* Taller than the track, so it reads over the fill as well as the empty part. */}
          <span
            aria-hidden="true"
            data-slot="progress-marker"
            style={{ "--progress-marker": `${markerAt()}%` }}
            class="absolute -inset-y-0.75 left-(--progress-marker) w-0.5 -translate-x-1/2 rounded-full bg-text"
          />
        </Show>
      </div>
    </SdkProgress>
  );
}

export function ProgressLabel(
  props: Omit<ComponentProps<typeof SdkProgressLabel>, "class"> & { class?: string },
) {
  const rest = omit(props, "class");
  return <SdkProgressLabel {...rest} class={cn("text-sm font-medium", props.class)} />;
}

/** The formatted value, or children of your own like "7,200 / 10,000 MON". */
export function ProgressValue(
  props: Omit<ComponentProps<typeof SdkProgressValue>, "class"> & { class?: string },
) {
  const rest = omit(props, "class");
  return (
    <SdkProgressValue
      {...rest}
      class={cn("col-start-2 text-right text-sm text-text-muted tabular-nums", props.class)}
    />
  );
}
