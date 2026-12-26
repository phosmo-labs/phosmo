import Lock from "@lucide/solid/icons/lock";
import LockOpen from "@lucide/solid/icons/lock-open";
import { For, Show } from "solid-js";

import { Avatar } from "~/components/ui/avatar";
import { cn } from "~/lib/cn";
import { formatPercent } from "~/lib/format";
import type { TokenDetails, TokenFounder } from "~/lib/token";

import { lockedUntil, lockText } from "./locks";
import { PartyName } from "./party-name";
import { rows, smallPrint } from "./section-card";

// Who launched it: each founder's part of the supply, how it is locked and
// what they launched before.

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
export function FoundersList(props: { token: TokenDetails; compact?: boolean }) {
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
                  <LockLine token={props.token} founder={founder} />
                </Show>
              </div>
              <div class="flex shrink-0 flex-col items-end">
                <p class="font-medium text-text tabular-nums">
                  {formatPercent(founder.share, 1)}
                  <span class={cn(props.compact && "sr-only")}> of the supply</span>
                </p>
                <Show when={!props.compact}>
                  <LockLine token={props.token} founder={founder} />
                </Show>
              </div>
            </li>
          )}
        </For>
      </ul>
      <p class={smallPrint}>
        Each founder confirmed their wallet by signature before launch. Locks can be extended, never
        shortened.
      </p>
    </>
  );
}

function LockLine(props: { token: TokenDetails; founder: TokenFounder }) {
  return (
    <p class="flex items-start gap-1.5 text-text-muted">
      <Show
        when={lockedUntil(props.token, props.founder)}
        fallback={<LockOpen aria-hidden="true" class="mt-0.75 size-3.5 shrink-0" />}
      >
        <Lock aria-hidden="true" class="mt-0.75 size-3.5 shrink-0" />
      </Show>
      {lockText(props.token, props.founder)}
    </p>
  );
}
