import { Show } from "solid-js";

import { cn } from "~/lib/cn";
import { type AmountFormat, formatAmount, toDecimal } from "~/lib/format";

// A token amount, like a commitment or a raise: a bigint in base units (or a
// decimal string), cut to a few fraction digits and never rounded up. The
// exact value stays in the <data> element's value.

export type AmountProps = AmountFormat & {
  value: bigint | string;
  /** The token, like "MON", in muted text after the number. */
  symbol?: string;
  class?: string;
};

export function Amount(props: AmountProps) {
  const exact = () =>
    typeof props.value === "bigint" ? toDecimal(props.value, props.decimals ?? 18) : props.value;
  return (
    <data value={exact()} class={cn("whitespace-nowrap tabular-nums", props.class)}>
      {formatAmount(props.value, props)}
      <Show when={props.symbol}>
        <span class="text-text-muted"> {props.symbol}</span>
      </Show>
    </data>
  );
}
