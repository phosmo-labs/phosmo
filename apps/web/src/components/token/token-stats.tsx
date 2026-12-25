import Lock from "@lucide/solid/icons/lock";
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";

import { PairAmount } from "~/components/discover/token-card";
import { PriceChange } from "~/components/ui/price";
import { InfoTip } from "~/components/ui/tooltip";
import { cn } from "~/lib/cn";
import { formatCount } from "~/lib/format";
import type { TokenDetails } from "~/lib/token";

// The four figures a buyer weighs first. The price is not one of them: with a
// fixed supply it says what the market cap says, and it stands in the trade
// box, where it is used, and on the chart.

/** Where each figure sits: a cross of lines on a phone, a row from the tablet up. */
export const statGrid =
  "grid grid-cols-2 md:grid-cols-[repeat(4,minmax(max-content,1fr))] xl:grid-cols-[repeat(4,max-content)]";

export const statCells = {
  marketCap: "pr-3 pb-3 md:pr-6 md:pb-0",
  volume: "border-l pb-3 pl-4 md:px-6 md:pb-0",
  liquidity: "border-t pt-3 pr-3 md:border-t-0 md:border-l md:px-6 md:pt-0",
  holders: "border-t border-l pt-3 pl-4 md:border-t-0 md:pt-0 md:pl-6",
};

export function TokenStats(props: { token: TokenDetails; class?: string }) {
  return (
    <dl class={cn(statGrid, props.class)}>
      <Stat
        label="Market cap"
        class={statCells.marketCap}
        value={<PairAmount value={props.token.marketCap} pair={props.token.pair} compact />}
        note={
          <span class="flex items-center gap-1">
            <PriceChange value={props.token.change24h} icon="triangle" /> today
          </span>
        }
      />
      <Stat
        label="Volume (24h)"
        class={statCells.volume}
        value={<PairAmount value={props.token.volume24h} pair={props.token.pair} compact />}
        note={
          props.token.trades24h === 1 ? "1 trade" : `${formatCount(props.token.trades24h)} trades`
        }
      />
      <Stat
        label="Liquidity"
        class={statCells.liquidity}
        value={<PairAmount value={props.token.liquidity} pair={props.token.pair} compact />}
        note={
          <span class="flex items-center gap-1">
            <Lock aria-hidden="true" class="size-3.5 shrink-0" />
            <span>
              Locked<span class="max-[22.5rem]:sr-only"> forever</span>
            </span>
            <InfoTip label="About the locked liquidity" class="-my-0.5 [&_svg]:size-3.5">
              The pool belongs to a contract with no way to withdraw it, so nobody can pull the
              liquidity out.
            </InfoTip>
          </span>
        }
      />
      <Stat
        label="Holders"
        class={statCells.holders}
        value={formatCount(props.token.holders)}
        note={
          <Show when={props.token.holders24h > 0} fallback="None new today">
            <span class="font-medium text-price-up">
              +{formatCount(props.token.holders24h)} today
            </span>
          </Show>
        }
      />
    </dl>
  );
}

function Stat(props: { label: string; value: JSX.Element; note: JSX.Element; class?: string }) {
  return (
    <div class={cn("flex min-w-0 flex-col gap-0.5 border-border tabular-nums", props.class)}>
      <dt class="text-sm text-text-muted">{props.label}</dt>
      <dd class="text-lg font-semibold max-[22.5rem]:text-base md:text-2xl md:leading-7">
        {props.value}
      </dd>
      <dd class="text-sm text-text-muted">{props.note}</dd>
    </div>
  );
}
