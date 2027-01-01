import Check from "@lucide/solid/icons/check";
import Lock from "@lucide/solid/icons/lock";
import LockOpen from "@lucide/solid/icons/lock-open";
import { For, Match, Show, Switch } from "solid-js";

import { TimeAgo } from "~/components/ui/time-ago";
import { cn } from "~/lib/cn";
import { formatPercent } from "~/lib/format";
import {
  asLaunched,
  asMissed,
  FOUNDERS_CAP,
  holdsTokens,
  pairDecimals,
  type PageToken,
  type TokenFounder,
} from "~/lib/token";

import { amountText } from "./box-row";
import { lockedUntil, lockTerms, lockText } from "./locks";
import { PartyFace, PartyName } from "./party-name";
import { rows, smallPrint } from "./section-card";

// Who launched it: each founder's part of the supply, how it is locked and
// what they launched before. During the auction their part is what their
// bids have bought so far, and the locks start at launch. After an auction
// that missed its minimum there is neither, only a bid to claim back.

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
              <PartyFace party={founder} size={props.compact ? "md" : "lg"} />
              <div class="min-w-0 flex-1">
                <p class="flex items-baseline gap-2">
                  <PartyName party={founder} linked class="font-medium text-text" />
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
                  <UnderShare token={props.token} founder={founder} compact={props.compact} />
                </Show>
              </div>
              <div class="flex shrink-0 flex-col items-end">
                <p class="font-medium text-text tabular-nums">
                  <Share token={props.token} founder={founder} compact={props.compact} />
                </p>
                <Show when={!props.compact}>
                  <UnderShare token={props.token} founder={founder} compact={props.compact} />
                </Show>
              </div>
            </li>
          )}
        </For>
      </ul>
      <p class={smallPrint}>
        <Show
          when={!asMissed(props.token)}
          fallback={
            <>
              Founders get their bids back like everyone else. {props.token.ticker} never launched,
              so there is nothing to lock.
            </>
          }
        >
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
        </Show>
      </p>
    </>
  );
}

type FounderProps = { token: PageToken; founder: TokenFounder; compact?: boolean };

/**
 * "4.0% of the supply", or in an auction "Bid 300 MON, ≈ 3.5% of supply so
 * far"; the bid alone when it came to nothing. "No tokens" for a founder who
 * launched without any.
 */
function Share(props: FounderProps) {
  const pair = () => ({ symbol: props.token.pair, decimals: pairDecimals[props.token.pair] });
  return (
    <Switch>
      <Match when={hasNone(props)}>No tokens</Match>
      <Match when={props.founder.bid === undefined}>
        {formatPercent(props.founder.share, 1)}
        <span class={cn(props.compact && "sr-only")}> of the supply</span>
      </Match>
      <Match when={props.founder.bid === 0n}>
        {asMissed(props.token) ? "No bid" : "No bid yet"}
      </Match>
      <Match when={props.founder.bid}>
        {(bid) => (
          <>
            Bid {amountText(bid(), pair())}
            <Show when={!asMissed(props.token)}>
              <span class={cn(props.compact && "sr-only")}>
                , <span aria-hidden="true">≈ </span>
                <span class="sr-only">about </span>
                {formatPercent(props.founder.share, 1)} of supply so far
              </span>
            </Show>
          </>
        )}
      </Match>
    </Switch>
  );
}

/** It launched, and this founder got none of it. During an auction their bids still can. */
const hasNone = ({ token, founder }: FounderProps) =>
  Boolean(asLaunched(token)) && !holdsTokens(founder);

/** The lock on the share above it, if there is one, or whether the bid above it is back. */
function UnderShare(props: FounderProps) {
  return (
    <Show
      when={asMissed(props.token)}
      fallback={
        <Show when={!hasNone(props)}>
          <LockLine {...props} />
        </Show>
      }
    >
      <Show when={props.founder.bid}>
        <p class="flex items-center gap-1.5 text-text-muted">
          <Show when={props.founder.refundedAt} fallback="Not claimed yet">
            {(at) => (
              <>
                <Check aria-hidden="true" class="size-3.5 shrink-0 text-success" />
                <span>
                  Claimed back <TimeAgo from={at()} />
                </span>
              </>
            )}
          </Show>
        </p>
      </Show>
    </Show>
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
