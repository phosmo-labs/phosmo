import { createSignal, For, Match, Show, Switch } from "solid-js";

import { Button } from "~/components/ui/button";
import { cn } from "~/lib/cn";
import { formatPercent } from "~/lib/format";
import type { Holder, TokenDetails } from "~/lib/token";

import { lockedUntil } from "./locks";
import { PartyName } from "./party-name";
import { rows } from "./section-card";

// Who holds the supply: the locked pool, then the largest wallets, with the
// founders among them marked.

/** How many rows show before the rest are asked for. */
const FIRST = 6;

export function HoldersList(props: { token: TokenDetails; class?: string }) {
  const [all, setAll] = createSignal(false);
  const shown = () => (all() ? props.token.topHolders : props.token.topHolders.slice(0, FIRST));
  const wallets = () => props.token.topHolders.filter((holder) => holder.kind === "wallet");
  const held = () => wallets().reduce((sum, holder) => sum + holder.share, 0);
  return (
    <>
      <ul class={cn(rows, props.class)}>
        <For each={shown()} keyed={(holder) => holder.address}>
          {(holder) => (
            <li class="flex min-h-10.5 items-center justify-between gap-4 py-2.5">
              <span class="min-w-0 text-text-muted">
                <HolderName holder={holder()} token={props.token} />
              </span>
              <span class="shrink-0 font-medium text-text tabular-nums">
                {formatPercent(holder().share, 1)}
              </span>
            </li>
          )}
        </For>
      </ul>
      <div class="flex flex-wrap items-baseline gap-x-1.5 text-text-muted">
        <p>
          Outside the pool, the {wallets().length} largest wallets hold {formatPercent(held())}.
        </p>
        <Show when={props.token.topHolders.length > FIRST}>
          <Button
            variant="link"
            size="sm"
            aria-expanded={all() ? "true" : "false"}
            onClick={() => setAll((value) => !value)}
          >
            {all() ? "Show fewer" : `Show all ${wallets().length}`}
          </Button>
        </Show>
      </div>
    </>
  );
}

function HolderName(props: { holder: Holder; token: TokenDetails }) {
  const founder = () =>
    props.token.founders.find((candidate) => candidate.address === props.holder.address);
  return (
    <Switch>
      <Match when={props.holder.kind === "pool"}>
        <span class="font-medium text-text">Locked pool</span>
      </Match>
      <Match when={props.holder.kind === "wallet"}>
        <PartyName party={props.holder} class="font-medium text-text" />
        <Show when={founder()}>
          {(match) => (
            <span>
              {" "}
              founder
              <Show when={lockedUntil(props.token, match())}>
                {(day) => <>, locked until {day()}</>}
              </Show>
            </span>
          )}
        </Show>
      </Match>
    </Switch>
  );
}
