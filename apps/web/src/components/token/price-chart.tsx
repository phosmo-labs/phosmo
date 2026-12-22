import {
  createMemo,
  createSignal,
  createUniqueId,
  For,
  isPending,
  latest,
  Loading,
  onSettled,
  Show,
} from "solid-js";

import { Card } from "~/components/ui/card";
import { SegmentedControl, SegmentedControlItem } from "~/components/ui/segmented-control";
import { Skeleton } from "~/components/ui/skeleton";
import { cn } from "~/lib/cn";
import { formatAmount, formatCount, formatPrice } from "~/lib/format";
import {
  type ChartRange,
  type Pair,
  type TokenChart,
  type TokenDetails,
  TOTAL_SUPPLY,
} from "~/lib/token";
import { getTokenChart } from "~/lib/tokens";

import { timeTicks, type TimeTick, valueScale } from "./chart-scale";
import { sectionCard } from "./section-card";

// The token's market cap, or its price, over time. The supply never changes,
// so both are one line and only the labels differ. A new range keeps the old
// line, dimmed, until the new one lands. Moving over the chart, or stepping
// through it with the arrow keys, reads the value at that moment.
//
// The line is an SVG stretched to the box, so it needs no measuring and
// draws on the server; everything with text is HTML over it, placed in
// percent. Times are the reader's own, so they wait for the browser.

export type ChartMetric = "cap" | "price";

const metrics = [
  { value: "cap", label: "Market cap" },
  { value: "price", label: "Price" },
] satisfies { value: ChartMetric; label: string }[];

const ranges = [
  { value: "1h", label: "1H", name: "1 hour" },
  { value: "24h", label: "24H", name: "24 hours" },
  { value: "7d", label: "7D", name: "7 days" },
  { value: "all", label: "All", name: "All time" },
] satisfies { value: ChartRange; label: string; name: string }[];

const plotHeight = "h-40 md:h-58";

/** Both controls in one row on a phone from 360px. */
const control = "max-md:*:data-[slot=segmented-control-item]:px-2";

export function PriceChart(props: { token: TokenDetails }) {
  const [metric, setMetric] = createSignal<ChartMetric>("cap");
  const [range, setRange] = createSignal<ChartRange>("all");
  const chart = createMemo(() => getTokenChart(props.token.id, range()));
  return (
    <Card role="region" aria-label="Chart" class={sectionCard}>
      <div class="flex flex-wrap items-center justify-between gap-2 px-(--card-inset)">
        <SegmentedControl
          aria-label="Chart shows"
          size="sm"
          class={control}
          value={metric()}
          onValueChange={(value) => setMetric(value as ChartMetric)}
        >
          <For each={metrics}>
            {(option) => (
              <SegmentedControlItem value={option.value}>{option.label}</SegmentedControlItem>
            )}
          </For>
        </SegmentedControl>
        {/* `latest`: the new range shows as picked while its line still loads. */}
        <SegmentedControl
          aria-label="Time range"
          size="sm"
          class={control}
          value={latest(range)}
          onValueChange={(value) => setRange(value as ChartRange)}
        >
          <For each={ranges}>
            {(option) => (
              <SegmentedControlItem value={option.value} aria-label={option.name}>
                {option.label}
              </SegmentedControlItem>
            )}
          </For>
        </SegmentedControl>
      </div>
      <div class="px-(--card-inset)">
        <Loading fallback={<ChartSkeleton />}>
          <Show when={chart()}>
            {(data) => (
              <div
                aria-busy={isPending(() => chart()) ? "true" : undefined}
                class="transition-opacity aria-busy:opacity-60 aria-busy:delay-150"
              >
                <ChartPlot
                  chart={data()}
                  metric={metric()}
                  pair={props.token.pair}
                  bidders={props.token.auction?.bidders}
                />
              </div>
            )}
          </Show>
        </Loading>
      </div>
    </Card>
  );
}

/** The plot and the row of times under it, as one block. */
export function ChartSkeleton() {
  return <Skeleton class="h-46 rounded-lg md:h-64" />;
}

const supply = Number(TOTAL_SUPPLY);

/** A market cap in the chart's metric, short for an axis: "231K", or "0.0002314". */
function shortValue(cap: number, metric: ChartMetric, digits: number): string {
  return metric === "cap"
    ? formatAmount(String(cap), { compact: true, significantDigits: digits })
    : formatPrice(cap / supply);
}

const dayFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const timeFormat = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const tickText = (tick: TimeTick) => (tick.day ? dayFormat : timeFormat).format(tick.at);
const momentText = (at: number) => `${dayFormat.format(at)}, ${timeFormat.format(at)}`;

/** Two decimals of a percent: a tenth of a pixel on the widest chart. */
const pct = (value: number) => Number(value.toFixed(2));

type ChartPlotProps = {
  chart: TokenChart;
  metric: ChartMetric;
  pair: Pair;
  /** How many bid in the countdown, when there was one. */
  bidders?: number;
};

export function ChartPlot(props: ChartPlotProps) {
  const fill = createUniqueId();
  const [active, setActive] = createSignal<number>();
  const [local, setLocal] = createSignal(false);
  onSettled(() => {
    setLocal(true);
  });

  const points = () => props.chart.points;
  const launch = () => props.chart.launch;
  /** Only the launch so far: the axes and the launch show, and a line says what fills in. */
  const empty = () => points().length < 2;
  const last = () => points()[points().length - 1];

  const span = createMemo(() => {
    const from = points()[0]?.[0] ?? launch()?.at ?? 0;
    const to = empty() ? from + 3_600_000 : last()[0];
    return { from, to };
  });
  const scale = createMemo(() => {
    const start = launch()?.marketCap;
    // An empty chart leaves room above the launch for the line to come.
    if (empty()) return valueScale([0, (start ?? 1) * 2]);
    const caps = points().map(([, cap]) => cap);
    return valueScale(start === undefined ? caps : [start, ...caps]);
  });
  const x = (at: number) => pct(((at - span().from) / (span().to - span().from)) * 100);
  const y = (cap: number) => pct(100 - ((cap - scale().min) / (scale().max - scale().min)) * 100);

  // The launch's words stay inside the plot and clear of the line: its line's
  // label goes under it while the token is above the launch, its tag over it.
  const labelBelow = (cap: number) => y(cap) < 10 || (y(cap) < 88 && (empty() || last()[1] >= cap));
  const tagBelow = (cap: number) => y(cap) < 18;

  const line = createMemo(() =>
    points()
      .map(([at, cap], index) => `${index === 0 ? "M" : "L"}${x(at)} ${y(cap)}`)
      .join(""),
  );
  const times = createMemo(() => (local() && !empty() ? timeTicks(span().from, span().to) : []));

  const value = (cap: number) => `${shortValue(cap, props.metric, 4)} ${props.pair}`;
  const name = () => (props.metric === "cap" ? "Market cap" : "Price");
  const summary = () => {
    const caps = points().map(([, cap]) => cap);
    const start = launch() ? "at launch" : "at the start";
    return `${name()} went from ${value(caps[0])} ${start} to ${value(last()[1])} now. Lowest ${value(Math.min(...caps))}, highest ${value(Math.max(...caps))}.`;
  };

  const reading = () => {
    const index = active();
    const point = index === undefined ? undefined : points()[index];
    return point && { at: point[0], cap: point[1] };
  };
  /** The point nearest to where the pointer is, by time. */
  const readAt = (event: PointerEvent & { currentTarget: HTMLElement }) => {
    const box = event.currentTarget.getBoundingClientRect();
    if (empty() || box.width === 0) return;
    const at = span().from + ((event.clientX - box.left) / box.width) * (span().to - span().from);
    let nearest = 0;
    points().forEach(([moment], index) => {
      if (Math.abs(moment - at) < Math.abs(points()[nearest][0] - at)) nearest = index;
    });
    setActive(nearest);
  };

  return (
    <div class="flex flex-col gap-2">
      <Show when={!empty()}>
        <p class="sr-only">{summary()}</p>
      </Show>
      <div class={cn("flex text-xs text-text-muted tabular-nums", plotHeight)}>
        {/* pan-y: a finger moving sideways reads the chart, up or down scrolls the page. */}
        <div
          class="relative min-w-0 flex-1 touch-pan-y rounded-xs outline-offset-4 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-focus-ring"
          onPointerDown={readAt}
          onPointerMove={readAt}
          onPointerLeave={() => setActive(undefined)}
          onPointerCancel={() => setActive(undefined)}
        >
          <For each={scale().ticks} keyed={false}>
            {(tick) => (
              <div
                class="absolute inset-x-0 border-t border-border/70"
                style={{ top: `${y(tick())}%` }}
              />
            )}
          </For>

          <Show when={launch()}>
            {(start) => (
              <div
                class="absolute inset-x-0 border-t border-dashed border-border-strong"
                style={{ top: `${y(start().marketCap)}%` }}
              />
            )}
          </Show>

          <Show when={!empty()}>
            <svg
              aria-hidden="true"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              class="absolute inset-0 size-full overflow-visible text-accent"
            >
              <defs>
                <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stop-color="currentColor" stop-opacity="0.24" />
                  <stop offset="1" stop-color="currentColor" stop-opacity="0" />
                </linearGradient>
              </defs>
              <path d={`${line()}L100 100L0 100Z`} fill={`url(#${fill})`} />
              <path
                d={line()}
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linejoin="round"
                stroke-linecap="round"
                vector-effect="non-scaling-stroke"
              />
            </svg>
            <Dot x={100} y={y(last()[1])} class="bg-accent" />
          </Show>

          <Show when={launch()}>
            {(start) => (
              <>
                <span
                  class={cn(
                    "absolute left-[27%] rounded-xs bg-surface/85 px-1",
                    labelBelow(start().marketCap)
                      ? "translate-y-1"
                      : "-translate-y-[calc(100%+0.25rem)]",
                  )}
                  style={{ top: `${y(start().marketCap)}%` }}
                >
                  Launched at {shortValue(start().marketCap, props.metric, 3)}
                </span>
                <Dot x={x(start().at)} y={y(start().marketCap)} class="bg-text" />
                <Show when={props.bidders !== undefined && !reading()}>
                  <span
                    class={cn(
                      "absolute ml-2 rounded-md border border-border bg-surface px-2 py-1 font-medium whitespace-nowrap text-text max-md:hidden",
                      tagBelow(start().marketCap)
                        ? "translate-y-2.5"
                        : "-translate-y-[calc(100%+0.625rem)]",
                    )}
                    style={{
                      left: `${x(start().at)}%`,
                      top: `${y(start().marketCap)}%`,
                    }}
                  >
                    Launch price set by {formatCount(props.bidders ?? 0)} bidders
                  </span>
                </Show>
              </>
            )}
          </Show>

          <Show when={empty()}>
            <div class="absolute inset-x-4 top-[24%] flex flex-col items-center gap-1 text-center text-sm">
              <p class="font-medium text-text">No trades since the launch yet</p>
              <p>The chart fills in as people trade in the pool.</p>
            </div>
          </Show>

          <Show when={reading()}>
            {(at) => (
              <>
                <div
                  aria-hidden="true"
                  class="absolute inset-y-0 border-l border-border-strong"
                  style={{ left: `${x(at().at)}%` }}
                />
                <Dot x={x(at().at)} y={y(at().cap)} class="bg-accent" />
                <div
                  aria-hidden="true"
                  class={cn(
                    "pointer-events-none absolute top-0 flex flex-col rounded-md border border-border bg-surface px-2.5 py-1.5 whitespace-nowrap shadow-md",
                    x(at().at) > 60 ? "-translate-x-[calc(100%+0.5rem)]" : "translate-x-2",
                  )}
                  style={{ left: `${x(at().at)}%` }}
                >
                  <span class="text-sm font-semibold text-text">{value(at().cap)}</span>
                  <span>{momentText(at().at)}</span>
                </div>
              </>
            )}
          </Show>

          {/* The keyboard's way through the line: a slider nobody sees, whose
              place shows as the reading above. */}
          <Show when={!empty()}>
            <input
              type="range"
              min="0"
              max={points().length - 1}
              step="1"
              value={active() ?? points().length - 1}
              aria-label={`${name()} over time`}
              aria-valuetext={
                local()
                  ? ((point) => `${value(point[1])}, ${momentText(point[0])}`)(
                      points()[active() ?? points().length - 1] ?? last(),
                    )
                  : undefined
              }
              onFocus={() => setActive(points().length - 1)}
              onBlur={() => setActive(undefined)}
              onInput={(event) => setActive(Number(event.currentTarget.value))}
              class="sr-only"
            />
          </Show>
        </div>

        {/* Prices are longer than market caps: "0.00032" against "320K". */}
        <div
          aria-hidden="true"
          class={cn("relative shrink-0", props.metric === "cap" ? "w-12" : "w-19")}
        >
          <For each={scale().ticks} keyed={false}>
            {(tick, index) => (
              <Show when={empty() || Math.abs(y(tick()) - y(last()[1])) > 9}>
                <span
                  class={cn(
                    "absolute left-2 -translate-y-1/2",
                    // A phone's chart is lower: every other line has a label.
                    index % 2 === 1 && "max-md:hidden",
                  )}
                  style={{ top: `${y(tick())}%` }}
                >
                  {shortValue(tick(), props.metric, 4)}
                </span>
              </Show>
            )}
          </For>
          <Show when={!empty()}>
            <span
              class="absolute left-1.5 -translate-y-1/2 rounded-sm bg-accent px-1.25 py-px font-semibold text-accent-fg"
              style={{ top: `${y(last()[1])}%` }}
            >
              {shortValue(last()[1], props.metric, 3)}
            </span>
          </Show>
        </div>
      </div>
      <div
        aria-hidden="true"
        class={cn(
          "relative h-4 text-xs text-text-muted tabular-nums",
          props.metric === "cap" ? "mr-12" : "mr-19",
        )}
      >
        <For each={times()} keyed={(tick) => tick.at}>
          {(tick, index) => (
            <span
              class={cn(
                "absolute -translate-x-1/2 whitespace-nowrap",
                times().length > 4 && index() % 2 === 1 && "max-md:hidden",
              )}
              // Centred on its time, but never past the plot's left edge.
              style={{ left: `max(1.25rem, ${x(tick().at)}%)` }}
            >
              {tickText(tick())}
            </span>
          )}
        </For>
      </div>
    </div>
  );
}

function Dot(props: { x: number; y: number; class?: string }) {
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
