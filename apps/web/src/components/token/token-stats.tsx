import Lock from "@lucide/solid/icons/lock";
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";

import { PairAmount } from "~/components/discover/token-card";
import { Price, PriceChange } from "~/components/ui/price";
import { scoreFills, scoreLevel, scoreWords } from "~/components/ui/score-bar";
import { InfoTip } from "~/components/ui/tooltip";
import { cn } from "~/lib/cn";
import { formatCount, formatPrice } from "~/lib/format";
import { priceFromCap, type TokenDetails } from "~/lib/token";

// The page's figures in a row split by lines, the score first: it is what
// Phosmo adds to them. A phone and a tablet show it beside the name instead,
// and leave out the volume, which says least about whether to buy.

/**
 * Where each figure sits: a cross of lines on a phone, a row from the tablet
 * up. A long price takes room from the others rather than run into them.
 */
export const statGrid =
  "grid grid-cols-[minmax(0,1fr)_minmax(max-content,1fr)] md:grid-cols-[repeat(4,minmax(max-content,1fr))] lg:grid-cols-[repeat(6,minmax(max-content,1fr))]";

export const statCells = {
  score: "pr-5 max-lg:hidden",
  marketCap: "pr-3 pb-2.5 md:pr-5 md:pb-0 lg:border-l lg:pl-5",
  price: "border-l pb-2.5 pl-4 md:px-5 md:pb-0",
  volume: "border-l px-5 max-lg:hidden",
  liquidity: "border-t pt-2.5 pr-3 md:border-t-0 md:border-l md:pt-0 md:pl-5",
  holders: "border-t border-l pt-2.5 pl-4 md:border-t-0 md:pt-0 md:pl-5",
};

export function TokenStats(props: { token: TokenDetails }) {
  const level = () => scoreLevel(props.token.score);
  return (
    <dl class={statGrid}>
      <Stat
        label="Score"
        class={statCells.score}
        value={
          <>
            {props.token.score}
            <span class="text-sm font-normal text-text-muted"> / 100</span>
          </>
        }
        note={
          <span class="flex items-center gap-1.5">
            <span aria-hidden="true" class={cn("size-2 rounded-full", scoreFills[level()])} />
            {scoreWords[level()]}
          </span>
        }
      />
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
        label="Price"
        class={statCells.price}
        value={
          <Price
            value={priceFromCap(props.token.marketCap, props.token.pair)}
            symbol={props.token.pair}
            class="[&>span]:text-text"
          />
        }
        note={
          <>
            Launch<span class="max-md:hidden"> price</span>{" "}
            {formatPrice(priceFromCap(props.token.launchCap, props.token.pair))}
          </>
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
    <div class={cn("flex min-w-0 flex-col border-border tabular-nums", props.class)}>
      <dt class="text-sm text-text-muted">{props.label}</dt>
      <dd class="text-lg font-semibold max-[22.5rem]:text-base md:text-xl">{props.value}</dd>
      <dd class="text-sm text-text-muted">{props.note}</dd>
    </div>
  );
}
