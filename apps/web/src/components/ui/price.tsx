import ArrowDownRight from "@lucide/solid/icons/arrow-down-right";
import ArrowUpRight from "@lucide/solid/icons/arrow-up-right";
import { Match, Show, Switch } from "solid-js";

import { cn } from "~/lib/cn";
import { formatChange, formatPrice } from "~/lib/format";

// A token's unit price and how it moved. The change never relies on colour
// alone: an arrow and a sign carry it too.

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
  class?: string;
};

export function PriceChange(props: PriceChangeProps) {
  return (
    <data
      value={String(props.value)}
      data-direction={props.value > 0 ? "up" : props.value < 0 ? "down" : "flat"}
      class={cn(
        "inline-flex items-center gap-0.5 font-medium whitespace-nowrap text-text-muted tabular-nums data-[direction=down]:text-price-down data-[direction=up]:text-price-up [&>svg]:size-[1em] [&>svg]:shrink-0",
        props.class,
      )}
    >
      <Switch>
        <Match when={props.value > 0}>
          <ArrowUpRight aria-hidden="true" />
        </Match>
        <Match when={props.value < 0}>
          <ArrowDownRight aria-hidden="true" />
        </Match>
      </Switch>
      {formatChange(props.value)}
    </data>
  );
}
