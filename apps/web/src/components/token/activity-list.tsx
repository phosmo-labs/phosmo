import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, For, Show } from "solid-js";

import { Avatar } from "~/components/ui/avatar";
import { Button } from "~/components/ui/button";
import { SegmentedControl, SegmentedControlItem } from "~/components/ui/segmented-control";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { TimeAgo } from "~/components/ui/time-ago";
import { cn } from "~/lib/cn";
import { formatAmount } from "~/lib/format";
import {
  type Activity,
  asLaunched,
  asMissed,
  pairDecimals,
  type PageToken,
  TOKEN_DECIMALS,
} from "~/lib/token";

import { PartyName, PartyWithFace } from "./party-name";
import { rows } from "./section-card";

// Trades and fee claims, the latest first; in a countdown, its bids, and after
// one that missed its minimum, the refunds too.

export type ActivityFilter = "all" | "trades" | "founders";

const filters = [
  { value: "all", label: "All" },
  { value: "trades", label: "Trades" },
  { value: "founders", label: "Founders" },
] satisfies { value: ActivityFilter; label: string }[];

/** What a countdown has instead: no trades to tell from the rest, and no fees to claim. */
const bidFilters = filters.filter((option) => option.value !== "trades");
const emptyBids = {
  title: "No bids yet",
  text: "Bids show here as they come in, newest first.",
};
const noBids = { title: "No bids", text: "Nobody bid before the countdown ended." };

/** How many rows show before "Show more". */
const FIRST = 6;

const empty = {
  all: { title: "No trades yet", text: "Trades show here as they happen, newest first." },
  trades: { title: "No trades yet", text: "Trades show here as they happen, newest first." },
  founders: {
    title: "No founder activity yet",
    text: "What the founders do with this token shows here.",
  },
} satisfies Record<ActivityFilter, { title: string; text: string }>;

/** What a filter keeps: everything, trades only, or what the founders did. */
function filterActivity(token: PageToken, filter: ActivityFilter): Activity[] {
  if (filter === "all") return token.activity;
  if (filter === "trades") return token.activity.filter((entry) => entry.kind !== "claim");
  const founders = new Set(token.founders.map((founder) => founder.address));
  return token.activity.filter((entry) => founders.has(entry.who.address));
}

export function ActivityFilterControl(props: {
  /** For a countdown's bids: everyone's, or the founders'. */
  bids?: boolean;
  value: ActivityFilter;
  onChange: (value: ActivityFilter) => void;
  class?: string;
}) {
  return (
    <SegmentedControl
      aria-label="Activity shows"
      size="sm"
      class={props.class}
      value={props.value}
      onValueChange={(value) => props.onChange(value as ActivityFilter)}
    >
      <For each={props.bids ? bidFilters : filters}>
        {(option) => (
          <SegmentedControlItem value={option.value}>{option.label}</SegmentedControlItem>
        )}
      </For>
    </SegmentedControl>
  );
}

type ActivityProps = { token: PageToken; filter: ActivityFilter };

/** From 1024px: a column for each part of an entry, so amounts compare down it. */
export function ActivityTable(props: ActivityProps) {
  return (
    <ActivityRows token={props.token} filter={props.filter}>
      {(shown) => (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Wallet</TableHead>
              <TableHead>Action</TableHead>
              <Show when={asLaunched(props.token)}>
                <TableHead numeric>{props.token.ticker}</TableHead>
              </Show>
              <TableHead numeric>{props.token.pair}</TableHead>
              <TableHead numeric>Time</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <For each={shown()} keyed={(entry) => entry.id}>
              {(entry) => (
                <TableRow>
                  <TableCell>
                    <PartyWithFace
                      party={entry().who}
                      chain={props.token.chain}
                      note={founderNote(props.token, entry())}
                    />
                  </TableCell>
                  <TableCell>
                    <ActivityVerb kind={entry().kind} />
                  </TableCell>
                  <Show when={asLaunched(props.token)}>
                    <TableCell numeric class="text-text-muted">
                      {tokensOf(entry()) ?? "–"}
                    </TableCell>
                  </Show>
                  <TableCell numeric class="font-medium">
                    {paid(entry(), props.token)}
                  </TableCell>
                  <TableCell numeric class="text-text-muted">
                    <TimeAgo from={entry().at} />
                  </TableCell>
                </TableRow>
              )}
            </For>
          </TableBody>
        </Table>
      )}
    </ActivityRows>
  );
}

/** Below 1024px: two lines an entry, who and what, then how much and when. */
export function ActivityList(props: ActivityProps) {
  return (
    <ActivityRows token={props.token} filter={props.filter}>
      {(shown) => (
        <ul class={rows}>
          <For each={shown()} keyed={(entry) => entry.id}>
            {(entry) => (
              <li class="flex items-center gap-3 py-2.5 tabular-nums first:pt-0 last:pb-0">
                <Avatar
                  name={entry().who.name}
                  address={entry().who.address}
                  look="shapes"
                  size="md"
                  decorative
                />
                <div class="min-w-0 flex-1">
                  <p class="flex">
                    <PartyName
                      party={entry().who}
                      chain={props.token.chain}
                      class="font-medium text-text"
                    />
                  </p>
                  <p class="truncate text-text-muted">
                    <ActivityVerb kind={entry().kind} />
                    <Show when={tokensOf(entry())}>
                      {(tokens) => (
                        <>
                          {" "}
                          {tokens()} {props.token.ticker}
                        </>
                      )}
                    </Show>
                  </p>
                </div>
                <div class="shrink-0 text-right">
                  <p class="font-medium text-text">
                    {paid(entry(), props.token)} {props.token.pair}
                  </p>
                  <p class="text-text-muted">
                    <TimeAgo from={entry().at} />
                  </p>
                </div>
              </li>
            )}
          </For>
        </ul>
      )}
    </ActivityRows>
  );
}

/** The entries a filter keeps, the first few until more are asked for. */
function ActivityRows(
  props: ActivityProps & { children: (shown: () => Activity[]) => JSX.Element },
) {
  const [all, setAll] = createSignal(false);
  const matches = createMemo(() => filterActivity(props.token, props.filter));
  const nothing = () => {
    if (props.filter !== "all" || asLaunched(props.token)) return empty[props.filter];
    return asMissed(props.token) ? noBids : emptyBids;
  };
  const shown = () => (all() ? matches() : matches().slice(0, FIRST));
  return (
    <Show
      when={matches().length > 0}
      fallback={
        <div class="flex flex-col items-center gap-1 py-9 text-center">
          <p class="font-medium text-text">{nothing().title}</p>
          <p class="text-text-muted">{nothing().text}</p>
        </div>
      }
    >
      {props.children(shown)}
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

const verbs = {
  buy: { text: "Bought", class: "text-price-up" },
  sell: { text: "Sold", class: "text-price-down" },
  claim: { text: "Claimed fees", class: "text-text" },
  bid: { text: "Bid", class: "text-text" },
  refund: { text: "Claimed back", class: "text-text" },
} satisfies Record<Activity["kind"], { text: string; class: string }>;

function ActivityVerb(props: { kind: Activity["kind"] }) {
  return <span class={cn("font-medium", verbs[props.kind].class)}>{verbs[props.kind].text}</span>;
}

/** The tokens that moved; a fee claim, a bid or a refund has none. */
const tokensOf = (entry: Activity) =>
  entry.tokens === undefined
    ? undefined
    : formatAmount(entry.tokens, { decimals: TOKEN_DECIMALS, fractionDigits: 0 });

/** What was paid, received, claimed, bid or refunded, in the pair token. */
const paid = (entry: Activity, token: PageToken) =>
  formatAmount(entry.amount, {
    decimals: pairDecimals[token.pair],
    fractionDigits: 2,
    padded: true,
  });

const founderNote = (token: PageToken, entry: Activity) =>
  token.founders.some((founder) => founder.address === entry.who.address) ? "Founder" : undefined;

/** The latest entry in a few words, for the phone's closed section: "sol.eth bought". */
export function LatestActivity(props: { token: PageToken }) {
  return (
    <Show when={props.token.activity[0]} fallback="None yet">
      {(entry) => (
        <span class="flex min-w-0 items-baseline gap-1">
          <PartyName party={entry().who} />{" "}
          <span class="shrink-0">
            {verbs[entry().kind].text.toLowerCase()}, <TimeAgo from={entry().at} />
          </span>
        </span>
      )}
    </Show>
  );
}
