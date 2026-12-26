import { createMemo, Show } from "solid-js";

import { LocalTime } from "~/components/ui/local-time";
import { cn } from "~/lib/cn";
import { formatPrice } from "~/lib/format";
import { type CountdownDetails, priceFromCap } from "~/lib/token";

// The auction's price over the countdown: the whole window wide, drawn up to
// now, so the room at the right is the time left. The price moves in steps and
// can only rise, which places the words: the start's under its line, inside the
// fill, where no later step can cross it, and the present's beside the line's
// end, or above it once the end comes near the right edge.
//
// An SVG stretched to the box, with the text as HTML over it, as in
// price-chart.tsx.

/** Two decimals of a percent: a tenth of a pixel on the widest chart. */
const pct = (value: number) => Number(value.toFixed(2));

/** Past this much of the window, the words at the line's end go above it. */
const FLIP_AT = 60;

type AuctionChartProps = {
  token: CountdownDetails;
  /** Unix ms, ticking: the line reaches as far. */
  now: number;
  /** The countdown is over, so the price stands. */
  ended?: boolean;
};

export function AuctionChart(props: AuctionChartProps) {
  const window = createMemo(() => ({
    from: Date.parse(props.token.startsAt),
    to: Date.parse(props.token.launchesAt),
  }));
  const x = (at: number) => {
    const { from, to } = window();
    return pct(Math.min(1, Math.max(0, (at - from) / (to - from))) * 100);
  };
  const first = () => props.token.steps[0][1];
  const last = () => props.token.steps[props.token.steps.length - 1][1];
  const y = (cap: number) => pct(100 - (cap / last()) * 100);

  const gone = () => x(props.now);
  const flipped = () => gone() > FLIP_AT;
  const line = createMemo(() => {
    const [start, ...rest] = props.token.steps;
    const steps = rest.map(([at, cap]) => `H${x(at)}V${y(cap)}`).join("");
    return `M0 ${y(start[1])}${steps}`;
  });
  const price = (cap: bigint) => formatPrice(priceFromCap(cap, props.token.pair));

  return (
    <div class="flex flex-col gap-2 text-xs text-text-muted">
      <p class="sr-only">
        The price started at {price(props.token.startCap)} {props.token.pair} and is{" "}
        {price(props.token.marketCap)} {props.token.pair} now.
      </p>
      <div aria-hidden="true" class="relative h-32 border-b border-border-strong tabular-nums">
        <div class={cn("absolute inset-x-0 bottom-0", flipped() ? "top-12" : "top-2.5")}>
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
        </div>
        <div
          class={cn("absolute top-0 flex flex-col", flipped() ? "items-end text-right" : "pl-3.5")}
          style={flipped() ? { right: `${pct(100 - gone())}%` } : { left: `${gone()}%` }}
        >
          <span class="text-sm leading-4.5 font-medium whitespace-nowrap text-text">
            {price(props.token.marketCap)} <span class="max-md:hidden">{props.token.pair} </span>
            {props.ended ? "" : "now"}
          </span>
          <span class="text-balance">
            {props.ended ? "The auction's last price" : "It can rise until launch, never fall"}
          </span>
        </div>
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
