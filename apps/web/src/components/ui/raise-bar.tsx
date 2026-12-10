import type { ComponentProps, JSX } from "@solidjs/web";
import { Progress as SdkProgress } from "@ui-sdk/solid/progress";
import { children, omit, Show } from "solid-js";

import { cn } from "~/lib/cn";

import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

// A raise between a minimum and a maximum, as one bar with a line at the
// minimum (direction D, layout "E"). The layout never moves with the amount,
// only with the side of the minimum it stands on:
// - before the minimum, a thick part runs to a line at 85% and a slim part
//   takes the rest; the thick part fills toward the line, in the text colour;
// - past it, the line sits at 15%: the thick part is full and the slim part
//   fills toward the maximum, both in E1 blue;
// - at the maximum both parts turn raise-full (holo lilac).
// `muted` greys it for a raise that ended without launching. Nothing
// committed draws the track alone, as for a raise that hasn't opened.
// The bar is a ui-sdk Progress (role progressbar, 0 to the maximum), so its
// value label carries what the line shows.

export type RaiseBarSize = "sm" | "md";

export type RaiseBarProps = Omit<
  ComponentProps<typeof SdkProgress>,
  "class" | "value" | "min" | "max" | "children"
> & {
  /** What has been committed, in the same unit as the minimum and maximum. */
  value: number;
  /** Below it at the close, the raise fails. */
  minimum: number;
  /** What the raise keeps. */
  maximum: number;
  /** Greyed: a raise that ended without launching. */
  muted?: boolean;
  /** md: a card or the table (6px); sm: a phone's list row (5px). */
  size?: RaiseBarSize;
  /** A tip on the minimum line, for pointers that hover. Plain text: the value label already says it. */
  minimumTip?: JSX.Element;
  class?: string;
};

/** Where the bar stands: below the minimum, past it, or at the maximum. */
export type RaiseStage = "below" | "past" | "full";

export function raiseStage(value: number, minimum: number, maximum: number): RaiseStage {
  if (value >= maximum) return "full";
  if (value >= minimum) return "past";
  return "below";
}

/** Where the minimum line sits, as a share of the bar. */
export const MINIMUM_AT = { below: 85, past: 15 } as const;

const thickHeights = {
  sm: "top-[4.5px] h-1.25",
  md: "top-1 h-1.5",
} satisfies Record<RaiseBarSize, string>;

const fills = {
  below: "bg-text",
  past: "bg-accent-brand",
  full: "bg-raise-full",
} satisfies Record<RaiseStage, string>;

const share = (part: number, whole: number) =>
  whole > 0 ? Math.min(100, Math.max(0, (part / whole) * 100)) : 0;

/** Name it with `aria-label`; `getValueLabel` for words like "1,120 MON committed, 140% of the minimum". */
export function RaiseBar(props: RaiseBarProps) {
  const rest = omit(props, "class", "value", "minimum", "maximum", "muted", "size", "minimumTip");
  const stage = () => raiseStage(props.value, props.minimum, props.maximum);
  const at = () => (stage() === "below" ? MINIMUM_AT.below : MINIMUM_AT.past);
  // How full each part is, as a percent of that part.
  const thick = () => (stage() === "below" ? share(props.value, props.minimum) : 100);
  const slim = () =>
    stage() === "below" ? 0 : share(props.value - props.minimum, props.maximum - props.minimum);
  const fill = () => (props.muted ? "bg-border-strong" : fills[stage()]);
  // Resolved once: Show's check and the slot would each build it again.
  const tip = children(() => props.minimumTip);

  const Line = () => (
    <span
      aria-hidden="true"
      class={cn(
        "absolute top-0 left-[calc(var(--at)-1px)] h-3.5 w-0.5 rounded-full",
        props.muted ? "bg-text-disabled" : "bg-text",
      )}
    />
  );

  return (
    <SdkProgress
      {...rest}
      value={Math.max(0, Math.min(props.value, props.maximum))}
      min={0}
      max={props.maximum}
      data-stage={stage()}
      data-muted={props.muted ? "" : undefined}
      style={{ "--at": `${at()}%` }}
      class={cn("relative h-3.5 min-w-16", props.class)}
    >
      {/* To the minimum: thick. A sliver shows as a dot, never as nothing. */}
      <span
        aria-hidden="true"
        class={cn(
          "absolute left-0 w-[calc(var(--at)-3px)] overflow-hidden rounded-full bg-track",
          thickHeights[props.size ?? "md"],
        )}
      >
        <span
          class={cn(
            "block h-full rounded-full transition-[width] duration-slow ease-out",
            thick() > 0 && "min-w-1.5",
            fill(),
          )}
          style={{ width: `${thick()}%` }}
        />
      </span>
      {/* Past the minimum, toward the maximum: slim. */}
      <span
        aria-hidden="true"
        class="absolute top-1.5 right-0 left-[calc(var(--at)+3px)] h-0.75 overflow-hidden rounded-full bg-track"
      >
        <span
          class={cn("block h-full rounded-full transition-[width] duration-slow ease-out", fill())}
          style={{ width: `${slim()}%` }}
        />
      </span>
      <Show when={tip()} fallback={<Line />}>
        {/* The line's hit area is wider than the line, and takes no taps on touch. */}
        <Tooltip>
          <TooltipTrigger
            render={(part) => (
              <span
                {...part}
                aria-label="Minimum"
                class="absolute -top-1 left-[calc(var(--at)-6px)] z-10 hidden h-5.5 w-3 cursor-help pointer-fine:block"
              />
            )}
          />
          <TooltipContent class={tipLook}>{tip()}</TooltipContent>
        </Tooltip>
        <Line />
      </Show>
    </SdkProgress>
  );
}

/**
 * The look of a tip about the raise or the score (Figma "tooltip /
 * minimum"): a title line, then a few muted lines. Exported for the score's
 * tip beside the bar, so the two match.
 */
export const tipLook =
  "max-w-60 rounded-lg border-border-strong bg-surface-2 px-3 pt-2.25 pb-2.5 text-xs leading-[1.0625rem] text-text-muted [&_strong]:block [&_strong]:pb-0.5 [&_strong]:text-sm [&_strong]:font-semibold [&_strong]:text-text";
