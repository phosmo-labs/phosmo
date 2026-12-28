import { For, Match, Show, Switch } from "solid-js";

import { PairAmount } from "~/components/discover/token-card";
import { Address } from "~/components/ui/address";
import { addressOnExplorer } from "~/lib/chains";
import { cn } from "~/lib/cn";
import { formatPercent } from "~/lib/format";
import {
  asCountdown,
  type FeeShare,
  type ScoredToken,
  SNIPER_FEE_BLOCKS,
  TRADING_FEE,
} from "~/lib/token";

import { PartyName } from "./party-name";
import { rows, smallPrint } from "./section-card";
import { SplitBar, SplitSwatch } from "./split-bar";

// Where the trading fee goes, as one bar split in the order of the rows
// under it.

/** Everything paid out so far, in the pair token's base units. */
const feesPaid = (token: ScoredToken) => token.feeSplit.reduce((sum, part) => sum + part.paid, 0n);

/** "0.5% of every trade, 2,600 MON so far"; before the launch, "from launch". */
export function FeeNote(props: { token: ScoredToken }) {
  return (
    <>
      {formatPercent(TRADING_FEE)} of every trade,{" "}
      <Show when={!asCountdown(props.token)} fallback="from launch">
        <PairAmount value={feesPaid(props.token)} pair={props.token.pair} /> so far
      </Show>
    </>
  );
}

export function FeeSplit(props: { token: ScoredToken; class?: string }) {
  return (
    <>
      <SplitBar shares={props.token.feeSplit.map((part) => part.share)} />
      <ul class={cn(rows, props.class)}>
        <For each={props.token.feeSplit}>
          {(part, index) => (
            <li class="flex items-center gap-2.5 py-3 last:pb-0">
              <SplitSwatch index={index()} />
              <FeeRecipient part={part} token={props.token} />
              <span class="flex shrink-0 gap-3 tabular-nums md:gap-5">
                <Show when={!asCountdown(props.token)}>
                  <PairAmount
                    value={part.paid}
                    pair={props.token.pair}
                    class="font-medium text-text"
                  />
                </Show>
                <span class="w-9 text-right text-text-muted">{formatPercent(part.share)}</span>
              </span>
            </li>
          )}
        </For>
      </ul>
      <p class={smallPrint}>
        The split was {asCountdown(props.token) ? "set before the countdown" : "frozen at launch"}{" "}
        and can't change. In the first {SNIPER_FEE_BLOCKS} blocks after launch, buying also costs a
        sniper fee that falls away; all of it goes into the locked pool. Phosmo takes no share of
        trades or fees.
      </p>
    </>
  );
}

function FeeRecipient(props: { part: FeeShare; token: ScoredToken }) {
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
                <PartyName party={to()} chain={props.token.chain} />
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
                Fee recipient,{" "}
                <Address
                  value={to().address}
                  copyable={false}
                  explorer={addressOnExplorer(props.token.chain, to().address)}
                />
              </p>
            </>
          )}
        </Match>
      </Switch>
    </div>
  );
}
