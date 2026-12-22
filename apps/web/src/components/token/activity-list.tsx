import { createMemo, createSignal, For, Match, Show, Switch } from "solid-js";

import { Button } from "~/components/ui/button";
import { SegmentedControl, SegmentedControlItem } from "~/components/ui/segmented-control";
import { TimeAgo } from "~/components/ui/time-ago";
import { cn } from "~/lib/cn";
import { formatAmount } from "~/lib/format";
import { type Activity, pairDecimals, TOKEN_DECIMALS, type TokenDetails } from "~/lib/token";

import { PartyName } from "./party-name";
import { rows } from "./section-card";

// Trades and fee claims, the latest first, as sentences: "sol.eth bought
// 41,200 FERN for 9.5 MON".

export type ActivityFilter = "all" | "trades" | "founders";

const filters = [
  { value: "all", label: "All" },
  { value: "trades", label: "Trades" },
  { value: "founders", label: "Founders" },
] satisfies { value: ActivityFilter; label: string }[];

/** How many rows show before "Show more". */
const FIRST = 5;

const empty = {
  all: { title: "No trades yet", text: "Trades show here as they happen, newest first." },
  trades: { title: "No trades yet", text: "Trades show here as they happen, newest first." },
  founders: {
    title: "No founder activity yet",
    text: "Founder trades and trading fee claims show here.",
  },
} satisfies Record<ActivityFilter, { title: string; text: string }>;

/** What a filter keeps: everything, trades only, or what the founders did. */
export function filterActivity(token: TokenDetails, filter: ActivityFilter): Activity[] {
  if (filter === "all") return token.activity;
  if (filter === "trades") return token.activity.filter((entry) => entry.kind !== "claim");
  const founders = new Set(token.founders.map((founder) => founder.address));
  return token.activity.filter((entry) => founders.has(entry.who.address));
}

export function ActivityFilterControl(props: {
  value: ActivityFilter;
  onChange: (value: ActivityFilter) => void;
}) {
  return (
    <SegmentedControl
      aria-label="Activity shows"
      size="sm"
      value={props.value}
      onValueChange={(value) => props.onChange(value as ActivityFilter)}
    >
      <For each={filters}>
        {(option) => (
          <SegmentedControlItem value={option.value}>{option.label}</SegmentedControlItem>
        )}
      </For>
    </SegmentedControl>
  );
}

export function ActivityList(props: {
  token: TokenDetails;
  filter: ActivityFilter;
  class?: string;
}) {
  const [all, setAll] = createSignal(false);
  const matches = createMemo(() => filterActivity(props.token, props.filter));
  const shown = () => (all() ? matches() : matches().slice(0, FIRST));
  return (
    <Show
      when={matches().length > 0}
      fallback={
        <div class="flex flex-col items-center gap-1 py-9 text-center">
          <p class="font-medium text-text">{empty[props.filter].title}</p>
          <p class="text-text-muted">{empty[props.filter].text}</p>
        </div>
      }
    >
      <ul class={cn(rows, props.class)}>
        <For each={shown()} keyed={(entry) => entry.id}>
          {(entry) => (
            <li class="flex min-h-10.5 items-center justify-between gap-4 py-2.5">
              <ActivityText entry={entry()} token={props.token} />
              <TimeAgo from={entry().at} class="shrink-0 text-text-muted" />
            </li>
          )}
        </For>
      </ul>
      <Show when={matches().length > FIRST}>
        <Button
          variant="link"
          size="sm"
          class="self-start"
          aria-expanded={all() ? "true" : "false"}
          onClick={() => setAll((value) => !value)}
        >
          {all() ? "Show less activity" : "Show more activity"}
        </Button>
      </Show>
    </Show>
  );
}

function ActivityText(props: { entry: Activity; token: TokenDetails }) {
  const amount = () =>
    `${formatAmount(props.entry.amount, {
      decimals: pairDecimals[props.token.pair],
      fractionDigits: 2,
    })} ${props.token.pair}`;
  const tokens = () =>
    `${formatAmount(props.entry.tokens ?? 0n, { decimals: TOKEN_DECIMALS, fractionDigits: 0 })} ${props.token.ticker}`;
  return (
    <span class="min-w-0 text-text-muted tabular-nums">
      <PartyName party={props.entry.who} class="font-medium text-text" />{" "}
      <Switch>
        <Match when={props.entry.kind === "buy"}>
          <span class="font-medium text-price-up">bought</span> {tokens()} for {amount()}
        </Match>
        <Match when={props.entry.kind === "sell"}>
          <span class="font-medium text-price-down">sold</span> {tokens()} for {amount()}
        </Match>
        <Match when={props.entry.kind === "claim"}>
          <span class="font-medium text-text">claimed</span> {amount()} of trading fees
        </Match>
      </Switch>
    </span>
  );
}

/** The latest entry in a few words, for the phone's closed section: "sol.eth bought". */
export function LatestActivity(props: { token: TokenDetails }) {
  const verbs = { buy: "bought", sell: "sold", claim: "claimed" };
  return (
    <Show when={props.token.activity[0]} fallback="None yet">
      {(entry) => (
        <span class="flex min-w-0 items-baseline gap-1">
          <PartyName party={entry().who} />{" "}
          <span class="shrink-0">
            {verbs[entry().kind]}, <TimeAgo from={entry().at} />
          </span>
        </span>
      )}
    </Show>
  );
}
