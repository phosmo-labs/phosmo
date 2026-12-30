import type { JSX } from "@solidjs/web";
import { createSignal, onSettled } from "solid-js";

import { cn } from "~/lib/cn";

// Reading a value off a chart, shared by the launched token's (price-chart.tsx),
// the auction's (auction-chart.tsx) and Create's locks (create/lock-chart.tsx):
// the pointer, or the arrow keys on a slider nobody sees, picks a moment, and a
// line, a dot and a tag show it.

/**
 * For the box the pointer moves over. `pan-y`: a finger moving sideways reads
 * the chart, up or down scrolls the page.
 */
export const chartPlot =
  "relative touch-pan-y rounded-xs outline-offset-4 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-focus-ring";

/** Two decimals of a percent: a tenth of a pixel on the widest chart. */
export const pct = (value: number) => Number(value.toFixed(2));

/** On the line: its end, the launch, or the moment being read. */
export function ChartDot(props: { x: number; y: number; class?: string }) {
  return (
    <span
      aria-hidden="true"
      class={cn(
        "pointer-events-none absolute size-2 -translate-1/2 rounded-full ring-2 ring-surface",
        props.class,
      )}
      style={{ left: `${props.x}%`, top: `${props.y}%` }}
    />
  );
}

/** The moment being read: a line through the plot, or through several of them. */
export function ChartRule(props: { x: number; class?: string }) {
  return (
    <div
      aria-hidden="true"
      class={cn(
        "pointer-events-none absolute inset-y-0 border-l border-border-strong",
        props.class,
      )}
      style={{ left: `${props.x}%` }}
    />
  );
}

/** That line with its dot. */
export function ChartCrosshair(props: { x: number; y: number; class?: string }) {
  return (
    <>
      <ChartRule x={props.x} class={props.class} />
      <ChartDot x={props.x} y={props.y} class="bg-accent" />
    </>
  );
}

/** What it was then, and when. Each chart places it where its line leaves room. */
export function ChartTag(props: {
  value: string;
  moment: string;
  class?: string;
  style?: JSX.CSSProperties;
}) {
  return (
    <div
      aria-hidden="true"
      class={cn(
        "pointer-events-none absolute flex rounded-md border border-border bg-surface px-2.5 py-1.5 whitespace-nowrap shadow-md",
        props.class,
      )}
      style={props.style}
    >
      <span class="text-sm font-semibold text-text">{props.value}</span>
      <span>{props.moment}</span>
    </div>
  );
}

type ChartSliderProps = {
  label: string;
  /** How many points it steps through; it starts at the last. */
  count: number;
  /** The point being read, if any. */
  active?: number;
  /** A point in words, with its time: read once the browser knows the reader's time zone. */
  text: (index: number) => string;
  onRead: (index: number | undefined) => void;
};

/** The keyboard's way through the line: a slider nobody sees, whose place shows as the reading. */
export function ChartSlider(props: ChartSliderProps) {
  const [local, setLocal] = createSignal(false);
  onSettled(() => {
    setLocal(true);
  });
  const index = () => Math.min(props.active ?? props.count - 1, props.count - 1);
  return (
    <input
      type="range"
      min="0"
      max={props.count - 1}
      step="1"
      value={index()}
      aria-label={props.label}
      aria-valuetext={local() ? props.text(index()) : undefined}
      onFocus={() => props.onRead(props.count - 1)}
      onBlur={() => props.onRead(undefined)}
      onInput={(event) => props.onRead(Number(event.currentTarget.value))}
      class="sr-only"
    />
  );
}
