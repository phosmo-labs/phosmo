import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";

import { InfoTip } from "~/components/ui/tooltip";
import { formatAmount, toDecimal } from "~/lib/format";

// What the trade box and the bid box share: a figure behind its label, and
// amounts in words.

type Unit = { symbol: string; decimals: number };

/** An amount with its unit: "84.2 MON". Whole once there are thousands: the rest is noise. */
export function amountText(value: bigint, unit: Unit): string {
  const large = value >= 1_000n * 10n ** BigInt(unit.decimals);
  return `${formatAmount(value, { decimals: unit.decimals, fractionDigits: large ? 0 : 4 })} ${unit.symbol}`;
}

/** The whole balance as an amount field takes it; nothing when there is none to fill in. */
export const maxAmount = (balance: bigint | undefined, decimals: number) =>
  balance ? toDecimal(balance, decimals) : undefined;

/** One line of a box's `<dl>`. */
export function BoxRow(props: { label: string; tip?: string; children: JSX.Element }) {
  return (
    <div class="flex items-center justify-between gap-4">
      <dt class="flex shrink-0 items-center gap-0.5 text-text-muted">
        {props.label}
        <Show when={props.tip}>
          {(tip) => (
            <InfoTip
              label={`About the ${props.label.toLowerCase()}`}
              class="-my-0.5 [&_svg]:size-3.5"
            >
              {tip()}
            </InfoTip>
          )}
        </Show>
      </dt>
      <dd class="min-w-0 truncate text-right font-medium">{props.children}</dd>
    </div>
  );
}
