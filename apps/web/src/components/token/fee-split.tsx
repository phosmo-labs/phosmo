import { For, Match, Switch } from "solid-js";

import { PairAmount } from "~/components/discover/token-card";
import { shortenAddress } from "~/components/ui/address";
import { cn } from "~/lib/cn";
import { formatPercent } from "~/lib/format";
import { type FeeShare, SNIPER_FEE_BLOCKS, type TokenDetails, TRADING_FEE } from "~/lib/token";

import { PartyName } from "./party-name";
import { rows, smallPrint } from "./section-card";

// Where the trading fee goes, as one bar split in the order of the rows
// under it. The parts are greys, not colours: they rank nothing, and each
// row's swatch and place tie it to its part.

const shades = ["bg-split-1", "bg-split-2", "bg-split-3", "bg-split-4"];
/** Past the fourth, parts keep the last shade; the gap still tells them apart. */
const shade = (index: number) => shades[Math.min(index, shades.length - 1)];

/** Everything paid out so far, in the pair token's base units. */
export const feesPaid = (token: TokenDetails) =>
  token.feeSplit.reduce((sum, part) => sum + part.paid, 0n);

/** "0.5% of every trade, 2,600 MON so far". */
export function FeeNote(props: { token: TokenDetails }) {
  return (
    <>
      {formatPercent(TRADING_FEE)} of every trade,{" "}
      <PairAmount value={feesPaid(props.token)} pair={props.token.pair} /> so far
    </>
  );
}

export function FeeSplit(props: { token: TokenDetails; class?: string }) {
  return (
    <>
      <div aria-hidden="true" class="flex h-2.5 gap-0.5 overflow-hidden rounded-xs">
        <For each={props.token.feeSplit}>
          {(part, index) => (
            <span
              class={cn("h-full rounded-[2px]", shade(index()))}
              style={{ "flex-grow": part.share, "flex-basis": 0 }}
            />
          )}
        </For>
      </div>
      <ul class={cn(rows, props.class)}>
        <For each={props.token.feeSplit}>
          {(part, index) => (
            <li class="flex items-center gap-2.5 py-2.5">
              <span aria-hidden="true" class={cn("size-2.5 shrink-0 rounded-xs", shade(index()))} />
              <FeeRecipient part={part} token={props.token} />
              <span class="flex shrink-0 gap-3 tabular-nums md:gap-5">
                <PairAmount
                  value={part.paid}
                  pair={props.token.pair}
                  class="font-medium text-text"
                />
                <span class="w-9 text-right text-text-muted">{formatPercent(part.share)}</span>
              </span>
            </li>
          )}
        </For>
      </ul>
      <p class={smallPrint}>
        The split was frozen at launch and can't change. In the first {SNIPER_FEE_BLOCKS} blocks
        after launch, buying also costs a sniper fee that falls away; all of it goes into the locked
        pool. Phosmo takes no share of trades or fees.
      </p>
    </>
  );
}

function FeeRecipient(props: { part: FeeShare; token: TokenDetails }) {
  const role = () =>
    props.token.founders.find((founder) => founder.address === props.part.to?.address)?.role;
  return (
    <div class="min-w-0 flex-1">
      <Switch>
        <Match when={props.part.kind === "pool"}>
          <p class="font-medium text-text">Back into the pool</p>
          <p class="text-text-muted">
            LP support: added to the locked pool, so the market gets deeper
          </p>
        </Match>
        <Match when={props.part.kind === "founder" && props.part.to}>
          {(to) => (
            <>
              <p class="flex font-medium text-text">
                <PartyName party={to()} />
              </p>
              <p class="text-text-muted">Fee recipient, {role() ?? "founder"}</p>
            </>
          )}
        </Match>
        <Match when={props.part.kind === "team" && props.part.to}>
          {(to) => (
            <>
              <p class="font-medium text-text">{to().name ?? "Team wallet"}</p>
              <p class="text-text-muted">
                Fee recipient, <span class="font-mono">{shortenAddress(to().address)}</span>
              </p>
            </>
          )}
        </Match>
      </Switch>
    </div>
  );
}
