import type { ComponentProps } from "@solidjs/web";
import {
  ProgressIndicator as SdkProgressIndicator,
  ProgressLabel as SdkProgressLabel,
  ProgressTrack as SdkProgressTrack,
  ProgressValue as SdkProgressValue,
  Progress as SdkProgress,
} from "@ui-sdk/solid/progress";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

// How far something has come toward a goal, like a seed's raise toward its
// minimum. Progress > ProgressLabel + ProgressValue, then the bar, which
// Progress draws itself. It turns green once complete; `muted` greys the fill
// for a raise that ended without launching. A reading within a range, like
// the score, is a Meter: ScoreBar.

export type ProgressSize = "sm" | "md";

export type ProgressProps = Omit<ComponentProps<typeof SdkProgress>, "class" | "value"> & {
  /** How far it has come, between `min` and `max` (0 to 100 by default). */
  value: number;
  /** sm: a thin bar in a card; md: the seed page. */
  size?: ProgressSize;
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
  const rest = omit(props, "class", "children", "size", "muted");
  return (
    <SdkProgress
      {...rest}
      class={cn("grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-1.5", props.class)}
    >
      {props.children}
      <SdkProgressTrack
        class={cn("col-span-2 overflow-hidden rounded-full bg-track", tracks[props.size ?? "md"])}
      >
        {/* ui-sdk sets the width; reaching the end turns it green. */}
        <SdkProgressIndicator
          class={cn(
            "h-full rounded-full transition-[width] duration-slow ease-out",
            props.muted ? "bg-text-disabled" : "bg-accent data-complete:bg-success",
          )}
        />
      </SdkProgressTrack>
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
