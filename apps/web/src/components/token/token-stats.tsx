import Lock from "@lucide/solid/icons/lock";
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";

import { PairAmount } from "~/components/discover/token-card";
import { PriceChange } from "~/components/ui/price";
import { InfoTip } from "~/components/ui/tooltip";
import { cn } from "~/lib/cn";
import { formatCount, formatPrice } from "~/lib/format";
import { type CountdownDetails, priceFromCap, type TokenDetails } from "~/lib/token";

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

/**
 * The auction's four, with the price: it is what the bids decide. They run
 * wider than a launched token's, so where they share one row their notes are
 * short.
 */
export function AuctionStats(props: { token: CountdownDetails; class?: string }) {
  const price = (cap: bigint) => priceFromCap(cap, props.token.pair);
  return (
    <dl class={cn(statGrid, props.class)}>
      <Stat
        label="Raised so far"
        class={statCells.marketCap}
        value={<PairAmount value={props.token.raised} pair={props.token.pair} />}
        note={
          <>
            Of{" "}
            <PairAmount
              value={props.token.bids}
              pair={props.token.pair}
              unitClass="max-[22.5rem]:sr-only md:sr-only"
            />{" "}
            in bids
          </>
        }
      />
      <Stat
        label="Bidders"
        class={statCells.volume}
        value={formatCount(props.token.bidders)}
        note={
          <Show when={props.token.newBidders > 0} fallback="None new in 5 min">
            {formatCount(props.token.newBidders)} new in <span class="sr-only">the last </span>5 min
          </Show>
        }
      />
      <Stat
        label="Price now"
        class={statCells.liquidity}
        value={
          <data value={price(props.token.marketCap)} class="whitespace-nowrap">
            {formatPrice(price(props.token.marketCap))} {props.token.pair}
          </data>
        }
        note={
          <span class="flex items-center gap-1">
            <span>
              <span class="max-[22.5rem]:sr-only">Started at </span>
              {formatPrice(price(props.token.startCap))}
            </span>
            <InfoTip label="About the price" class="-my-0.5 [&_svg]:size-3.5">
              Bids set it: it can rise or hold until launch, never fall. The last one is the price
              trading starts at.
            </InfoTip>
          </span>
        }
      />
      <Stat
        label="Market cap"
        class={statCells.holders}
        value={<PairAmount value={props.token.marketCap} pair={props.token.pair} compact />}
        note="At the price now"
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
