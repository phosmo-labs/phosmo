import ArrowDownRight from "@lucide/solid/icons/arrow-down-right";
import ArrowUpRight from "@lucide/solid/icons/arrow-up-right";
import { Match, Show, Switch } from "solid-js";

import { cn } from "~/lib/cn";
import { formatChange, formatPrice } from "~/lib/format";

// A token's unit price and how it moved. The change never relies on colour
// alone: an arrow (or a small triangle, in a dense card) and a sign carry it too.

export type PriceProps = {
  /** The price per token, as a number or a decimal string. */
  value: number | string;
  /** What it is priced in, like "MON". */
  symbol?: string;
  class?: string;
};

export function Price(props: PriceProps) {
  return (
    <data value={String(props.value)} class={cn("whitespace-nowrap tabular-nums", props.class)}>
      {formatPrice(props.value)}
      <Show when={props.symbol}>
        <span class="text-text-muted"> {props.symbol}</span>
      </Show>
    </data>
  );
}

export type PriceChangeProps = {
  /** The change as a fraction: 0.124 is +12.4%. */
  value: number;
  /** An arrow (default), or a small filled triangle for a dense card. */
  icon?: "arrow" | "triangle";
  class?: string;
};

function Triangle(props: { down?: boolean }) {
  return (
    <svg
      viewBox="0 0 7 5"
      aria-hidden="true"
      class={cn("h-[5px] w-[7px] shrink-0 fill-current", props.down && "rotate-180")}
    >
      <path d="M3.5 0 7 5H0Z" />
    </svg>
  );
}

export function PriceChange(props: PriceChangeProps) {
  return (
    <data
      value={String(props.value)}
      data-direction={props.value > 0 ? "up" : props.value < 0 ? "down" : "flat"}
      class={cn(
        "inline-flex items-center font-medium whitespace-nowrap text-text-muted tabular-nums data-[direction=down]:text-price-down data-[direction=up]:text-price-up",
        props.icon === "triangle" ? "gap-1" : "gap-0.5",
        props.class,
      )}
    >
      <Switch>
        <Match when={props.value !== 0 && props.icon === "triangle"}>
          <Triangle down={props.value < 0} />
        </Match>
        <Match when={props.value > 0}>
          <ArrowUpRight aria-hidden="true" class="size-[1em] shrink-0" />
        </Match>
        <Match when={props.value < 0}>
          <ArrowDownRight aria-hidden="true" class="size-[1em] shrink-0" />
        </Match>
      </Switch>
      {/* The row's baseline is the number's, not the arrow's. */}
      <span class="self-baseline">{formatChange(props.value)}</span>
    </data>
  );
}
