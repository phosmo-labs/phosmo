import { For, Match, Show, Switch } from "solid-js";

import { PairAmount } from "~/components/discover/token-card";
import { Address } from "~/components/ui/address";
import { addressOnExplorer } from "~/lib/chains";
import { cn } from "~/lib/cn";
import { formatFee, formatPercent } from "~/lib/format";
import {
  asAuction,
  type FeeShare,
  phosmoFee,
  type ScoredToken,
  SNIPER_FEE_BLOCKS,
  TRADING_FEE,
} from "~/lib/token";

import { PartyName } from "./party-name";
import { rows, smallPrint } from "./section-card";
import { founderTone, SplitBar, SplitSwatch, type SplitTone } from "./split-bar";

// Where the trading fee goes, as one bar split in the order of the rows
// under it.

/** Everything paid out so far, in the pair token's base units. */
const feesPaid = (token: ScoredToken) => token.feeSplit.reduce((sum, part) => sum + part.paid, 0n);

/** "0.5% of every trade, 2,600 MON so far"; before the launch, "from launch". */
export function FeeNote(props: { token: ScoredToken }) {
  return (
    <>
      {formatPercent(TRADING_FEE)} of every trade,{" "}
      <Show when={!asAuction(props.token)} fallback="from launch">
        <PairAmount value={feesPaid(props.token)} pair={props.token.pair} /> so far
      </Show>
    </>
  );
}

const tones = { pool: "pool", team: "wallet", phosmo: "rest" } as const;

/** Each part's colour in the bar and beside its row. */
function feeTones(parts: FeeShare[]): SplitTone[] {
  let founders = 0;
  return parts.map(({ kind }) => (kind === "founder" ? founderTone(founders++) : tones[kind]));
}

export function FeeSplit(props: { token: ScoredToken; class?: string }) {
  const parts = () => {
    const each = feeTones(props.token.feeSplit);
    return props.token.feeSplit.map((part, i) => ({ share: part.share, tone: each[i] }));
  };
  return (
    <>
      <SplitBar parts={parts()} />
      <ul class={cn(rows, props.class)}>
        <For each={props.token.feeSplit}>
          {(part, index) => (
            <li class="flex items-center gap-2.5 py-3 last:pb-0">
              <SplitSwatch tone={parts()[index()].tone} />
              <FeeRecipient part={part} token={props.token} />
              <span class="flex shrink-0 gap-3 tabular-nums md:gap-5">
                <Show when={!asAuction(props.token)}>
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
        The split was {asAuction(props.token) ? "set before the auction" : "frozen at launch"} and
        can't change, Phosmo's part included. In the first {SNIPER_FEE_BLOCKS} blocks after launch,
        buying also costs a sniper fee that falls away; all of it goes into the locked pool.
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
        <Match when={props.part.kind === "phosmo"}>
          <p class="font-medium text-text">Phosmo</p>
          <p class="text-text-muted">
            {formatFee(phosmoFee(props.token))} of every trade, for building and running Phosmo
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
