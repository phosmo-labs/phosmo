import Lock from "@lucide/solid/icons/lock";
import LockOpen from "@lucide/solid/icons/lock-open";
import { For, Match, Show, Switch } from "solid-js";

import { Avatar } from "~/components/ui/avatar";
import { cn } from "~/lib/cn";
import { formatPercent } from "~/lib/format";
import {
  asLaunched,
  FOUNDERS_CAP,
  pairDecimals,
  type PageToken,
  type TokenFounder,
} from "~/lib/token";

import { amountText } from "./box-row";
import { lockedUntil, lockTerms, lockText } from "./locks";
import { PartyName } from "./party-name";
import { rows, smallPrint } from "./section-card";

// Who launched it: each founder's part of the supply, how it is locked and
// what they launched before. During the countdown their part is what their
// bids have bought so far, and the locks start at launch.

const roles = { issuer: "Issuer", "co-founder": "Co-founder" } satisfies Record<
  TokenFounder["role"],
  string
>;

/** What a founder launched before: "2 past launches, both still trading." */
function pastText(past: TokenFounder["past"]): string {
  if (past.launches === 0) return "";
  if (past.launches === 1) {
    return `1 past launch, ${past.trading === 1 ? "still" : "no longer"} trading.`;
  }
  const all = past.launches === 2 ? "both" : "all";
  const trading =
    past.trading === past.launches ? all : past.trading === 0 ? "none" : String(past.trading);
  return `${past.launches} past launches, ${trading} still trading.`;
}

/** `compact` is the phone's: the role beside the name, the lock under both. */
export function FoundersList(props: { token: PageToken; compact?: boolean }) {
  return (
    <>
      <ul class={rows}>
        <For each={props.token.founders}>
          {(founder) => (
            <li class="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <Avatar
                src={founder.picture}
                name={founder.name}
                address={founder.address}
                look="shapes"
                size={props.compact ? "md" : "lg"}
                decorative
              />
              <div class="min-w-0 flex-1">
                <p class="flex items-baseline gap-2">
                  <PartyName
                    party={founder}
                    chain={props.token.chain}
                    class="font-medium text-text"
                  />
                  <Show when={props.compact}>
                    <span class="shrink-0 text-text-muted">{roles[founder.role]}</span>
                  </Show>
                </p>
                <Show
                  when={props.compact}
                  fallback={
                    <p class="text-text-muted">
                      {`${roles[founder.role]}. ${pastText(founder.past)}`.trim()}
                    </p>
                  }
                >
                  <LockLine token={props.token} founder={founder} compact={props.compact} />
                </Show>
              </div>
              <div class="flex shrink-0 flex-col items-end">
                <p class="font-medium text-text tabular-nums">
                  <Share token={props.token} founder={founder} compact={props.compact} />
                </p>
                <Show when={!props.compact}>
                  <LockLine token={props.token} founder={founder} compact={props.compact} />
                </Show>
              </div>
            </li>
          )}
        </For>
      </ul>
      <p class={smallPrint}>
        <Show
          when={asLaunched(props.token)}
          fallback={
            <>
              Founders bid like everyone else, at the same price as anyone bidding then. Together
              they can get {formatPercent(FOUNDERS_CAP)} of the supply at most.
            </>
          }
        >
          Each founder confirmed their wallet by signature before launch. Locks can be extended,
          never shortened.
        </Show>
      </p>
    </>
  );
}

type FounderProps = { token: PageToken; founder: TokenFounder; compact?: boolean };

/** "4.0% of the supply", or in a countdown "Bid 300 MON, ≈ 3.5% of supply so far". */
function Share(props: FounderProps) {
  const pair = () => ({ symbol: props.token.pair, decimals: pairDecimals[props.token.pair] });
  return (
    <Switch>
      <Match when={props.founder.bid === undefined}>
        {formatPercent(props.founder.share, 1)}
        <span class={cn(props.compact && "sr-only")}> of the supply</span>
      </Match>
      <Match when={props.founder.bid === 0n}>No bid yet</Match>
      <Match when={props.founder.bid}>
        {(bid) => (
          <>
            Bid {amountText(bid(), pair())}
            <span class={cn(props.compact && "sr-only")}>
              , <span aria-hidden="true">≈ </span>
              <span class="sr-only">about </span>
              {formatPercent(props.founder.share, 1)} of supply so far
            </span>
          </>
        )}
      </Match>
    </Switch>
  );
}

function LockLine(props: FounderProps) {
  const launched = () => asLaunched(props.token);
  const locked = () => {
    const token = launched();
    return token ? Boolean(lockedUntil(token, props.founder)) : props.founder.lockDays > 0;
  };
  const text = () => {
    const token = launched();
    if (token) return lockText(token, props.founder);
    if (!locked()) return "Not locked";
    return `${props.compact ? "At" : "Locked at"} launch: ${lockTerms(props.founder)}`;
  };
  return (
    <p class="flex items-start gap-1.5 text-text-muted">
      <Show
        when={locked()}
        fallback={<LockOpen aria-hidden="true" class="mt-0.75 size-3.5 shrink-0" />}
      >
        <Lock aria-hidden="true" class="mt-0.75 size-3.5 shrink-0" />
      </Show>
      {text()}
    </p>
  );
}
