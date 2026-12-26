import { createMemo, createSignal, Show } from "solid-js";

import { LocalTime } from "~/components/ui/local-time";
import { cn } from "~/lib/cn";
import { formatPrice, formatTime } from "~/lib/format";
import { type CountdownDetails, priceFromCap, TOTAL_SUPPLY } from "~/lib/token";

import { ChartCrosshair, chartPlot, ChartSlider, ChartTag, pct } from "./chart-reading";

// The auction's price over the countdown: the whole window wide, drawn up to
// now, so the room at the right is the time left. The price moves in steps and
// can only rise, so its latest is always its highest: the words about it, or
// the reading while the pointer is over the chart, have a band of their own
// above the line, where they can't cover any of it. The start's stand under
// its line, inside the fill, where no later step can cross them.
//
// An SVG stretched to the box, with the text as HTML over it, as in
// price-chart.tsx.

/** From here on the words at the line's end reach to its left. */
const FLIP_AT = 50;

/** How far past the line's end, in pixels, the pointer still reads the price now. */
const SLACK = 8;

const supply = Number(TOTAL_SUPPLY);

type AuctionChartProps = {
  token: CountdownDetails;
  /** Unix ms, ticking: the line reaches as far. */
  now: number;
  /** The countdown is over, so the price stands. */
  ended?: boolean;
};

export function AuctionChart(props: AuctionChartProps) {
  /** The moment being read, in Unix ms. */
  const [readAt, setReadAt] = createSignal<number>();

  const window = createMemo(() => ({
    from: Date.parse(props.token.startsAt),
    to: Date.parse(props.token.launchesAt),
  }));
  const x = (at: number) => {
    const { from, to } = window();
    return pct(Math.min(1, Math.max(0, (at - from) / (to - from))) * 100);
  };
  const steps = () => props.token.steps;
  const first = () => steps()[0][1];
  const last = () => steps()[steps().length - 1][1];
  const y = (cap: number) => pct(100 - (cap / last()) * 100);

  const gone = () => x(props.now);
  const flipped = () => gone() >= FLIP_AT;
  const line = createMemo(() => {
    const [start, ...rest] = steps();
    return `M0 ${y(start[1])}${rest.map(([at, cap]) => `H${x(at)}V${y(cap)}`).join("")}`;
  });
  const price = (cap: bigint) => formatPrice(priceFromCap(cap, props.token.pair));

  /** The step that set the price at a moment. */
  const stepAt = (moment: number) =>
    Math.max(
      0,
      steps().findLastIndex(([at]) => at <= moment),
    );
  const stepPrice = (index: number) =>
    `${formatPrice(steps()[index][1] / supply)} ${props.token.pair}`;
  const reading = () => {
    const at = readAt();
    return at === undefined ? undefined : { at, step: stepAt(at) };
  };
  /** Any moment the price has been through; right of that is only the time left. */
  const readUnder = (event: PointerEvent & { currentTarget: HTMLElement }) => {
    const box = event.currentTarget.getBoundingClientRect();
    if (box.width === 0) return;
    const { from, to } = window();
    const perPixel = (to - from) / box.width;
    const at = from + (event.clientX - box.left) * perPixel;
    const end = Math.min(props.now, to);
    setReadAt(at > end + SLACK * perPixel ? undefined : Math.min(Math.max(at, from), end));
  };

  return (
    <div class="flex flex-col gap-2 text-xs text-text-muted">
      <p class="sr-only">
        The price started at {price(props.token.startCap)} {props.token.pair} and is{" "}
        {price(props.token.marketCap)} {props.token.pair} now.
      </p>
      <div
        data-slot="auction-plot"
        class={cn(chartPlot, "h-36 tabular-nums md:h-40")}
        onPointerDown={readUnder}
        onPointerMove={readUnder}
        onPointerLeave={() => setReadAt(undefined)}
        onPointerCancel={() => setReadAt(undefined)}
      >
        <div
          aria-hidden="true"
          class="absolute inset-x-0 top-12 bottom-0 border-b border-border-strong"
        >
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            class="absolute inset-0 size-full overflow-visible text-accent"
          >
            <path d={`${line()}H${gone()}V100H0Z`} class="fill-accent-subtle" />
            <path
              d={`${line()}H${gone()}`}
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              vector-effect="non-scaling-stroke"
            />
          </svg>
          <div
            class="absolute inset-y-0 border-l border-dashed border-accent"
            style={{ left: `${gone()}%` }}
          />
          <span
            class="absolute top-0 size-2.5 -translate-1/2 rounded-full bg-accent ring-2 ring-surface"
            style={{ left: `${gone()}%` }}
          />
          {/* Only once the fill is wide enough to hold it, and the price has left the start. */}
          <Show when={last() > first() && gone() > 14}>
            <span
              class={cn(
                "absolute left-2 mt-1 whitespace-nowrap",
                gone() < 35 && "max-md:hidden",
                // A start this low leaves no room under its line.
                first() < last() / 5 && "-mt-5",
              )}
              style={{ top: `${y(first())}%` }}
            >
              Start {price(props.token.startCap)}
            </span>
          </Show>
          <Show when={reading()}>
            {(read) => (
              <ChartCrosshair
                x={x(read().at)}
                y={y(steps()[read().step][1])}
                // Up to the tag in the band above.
                class="-top-3.5"
              />
            )}
          </Show>
        </div>
        <div
          aria-hidden="true"
          class={cn(
            "absolute top-0 flex flex-col whitespace-nowrap",
            flipped() && "items-end",
            reading() && "invisible",
          )}
          style={flipped() ? { right: `${pct(100 - gone())}%` } : { left: `${gone()}%` }}
        >
          <span class="text-sm leading-4.5 font-medium text-text">
            {price(props.token.marketCap)} {props.token.pair}
            {props.ended ? "" : " now"}
          </span>
          <Show when={!props.ended} fallback="The auction's last price">
            <span>
              It can rise<span class="max-md:hidden"> until launch</span>, never fall
            </span>
          </Show>
        </div>
        <Show when={reading()}>
          {(read) => (
            // Slides along itself as it moves, so it ends inside the plot at both edges.
            <ChartTag
              value={stepPrice(read().step)}
              moment={formatTime(read().at)}
              class="top-1 items-baseline gap-2 py-1"
              style={{ left: `${x(read().at)}%`, translate: `-${x(read().at)}%` }}
            />
          )}
        </Show>
        <ChartSlider
          label="Auction price over time"
          count={steps().length}
          active={reading()?.step}
          text={(index) => `${stepPrice(index)}, ${formatTime(steps()[index][0])}`}
          onRead={(index) => setReadAt(index === undefined ? undefined : steps()[index][0])}
        />
      </div>
      <div class="flex justify-between">
        <span>
          Start <LocalTime at={props.token.startsAt} />
        </span>
        <span>
          Launch <LocalTime at={props.token.launchesAt} />
        </span>
      </div>
    </div>
  );
}
