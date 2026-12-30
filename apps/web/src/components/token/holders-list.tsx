import Lock from "@lucide/solid/icons/lock";
import { createSignal, For, Show } from "solid-js";

import { PairAmount } from "~/components/discover/token-card";
import { Button } from "~/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { cn } from "~/lib/cn";
import { formatAmount, formatPercent } from "~/lib/format";
import { type Holder, TOKEN_DECIMALS, type TokenDetails, TOTAL_SUPPLY } from "~/lib/token";

import { lockedUntil } from "./locks";
import { PartyWithFace } from "./party-name";
import { rows } from "./section-card";
import { SplitBar, type SplitPart, SplitSwatch } from "./split-bar";

// Who holds the supply: one bar for all of it, then the locked pool and the
// largest wallets, with the founders among them marked.

/** How many rows show before the rest are asked for. */
const FIRST = 6;

/** From 1024px: a column each for the share, the tokens and their value. */
export function HoldersTable(props: { token: TokenDetails }) {
  const [all, setAll] = createSignal(false);
  return (
    <>
      <SupplySplit token={props.token} />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Wallet</TableHead>
            <TableHead numeric>Share</TableHead>
            <TableHead numeric>{props.token.ticker}</TableHead>
            <TableHead numeric>Value</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <For each={firstOf(props.token, all())} keyed={(holder) => holder.address}>
            {(holder) => (
              <TableRow>
                <TableCell>
                  <HolderName holder={holder()} token={props.token} />
                </TableCell>
                <TableCell numeric class="font-medium">
                  {formatPercent(holder().share, 1)}
                </TableCell>
                <TableCell numeric class="text-text-muted">
                  {formatAmount(part(TOTAL_SUPPLY * 10n ** BigInt(TOKEN_DECIMALS), holder()), {
                    decimals: TOKEN_DECIMALS,
                    compact: true,
                    significantDigits: 3,
                  })}
                </TableCell>
                <TableCell numeric class="text-text-muted">
                  <PairAmount
                    value={part(props.token.marketCap, holder())}
                    pair={props.token.pair}
                    compact
                  />
                </TableCell>
              </TableRow>
            )}
          </For>
        </TableBody>
      </Table>
      <MoreHolders token={props.token} all={all()} onChange={setAll} />
    </>
  );
}

/** Below 1024px: a line a holder, with the share alone. */
export function HoldersList(props: { token: TokenDetails }) {
  const [all, setAll] = createSignal(false);
  return (
    <>
      <SupplySplit token={props.token} />
      <ul class={cn(rows, "border-t border-border")}>
        <For each={firstOf(props.token, all())} keyed={(holder) => holder.address}>
          {(holder) => (
            <li class="flex items-center justify-between gap-4 py-2.5 last:pb-0">
              <HolderName holder={holder()} token={props.token} short />
              <span class="shrink-0 font-medium text-text tabular-nums">
                {formatPercent(holder().share, 1)}
              </span>
            </li>
          )}
        </For>
      </ul>
      <MoreHolders token={props.token} all={all()} onChange={setAll} />
    </>
  );
}

const firstOf = (token: TokenDetails, all: boolean) =>
  all ? token.topHolders : token.topHolders.slice(0, FIRST);

/** A holder's part of an amount. The share has at most six decimals. */
const part = (whole: bigint, holder: Holder) =>
  (whole * BigInt(Math.round(holder.share * 1e6))) / 1_000_000n;

/** The whole supply as one bar: what nobody can sell, the founders, the rest. */
function SupplySplit(props: { token: TokenDetails }) {
  const parts = () => supplyParts(props.token);
  return (
    <div class="flex flex-col gap-2.5">
      <SplitBar parts={parts()} />
      <ul aria-label="Who holds the supply" class="flex flex-wrap gap-x-5 gap-y-1 text-text-muted">
        <For each={parts()} keyed={(entry) => entry.name}>
          {(entry) => (
            <li class="flex items-center gap-2">
              <SplitSwatch tone={entry().tone} />
              <span>
                {entry().name}{" "}
                <span class="font-medium text-text tabular-nums">
                  {formatPercent(entry().share, 1)}
                </span>
              </span>
            </li>
          )}
        </For>
      </ul>
    </div>
  );
}

function supplyParts(token: TokenDetails): (SplitPart & { name: string })[] {
  const isFounder = (holder: Holder) =>
    token.founders.some((founder) => founder.address === holder.address);
  const sum = (holders: Holder[]) => holders.reduce((total, holder) => total + holder.share, 0);
  const wallets = token.topHolders.filter((holder) => holder.kind === "wallet");
  const others = wallets.filter((holder) => !isFounder(holder));
  const pool = sum(token.topHolders.filter((holder) => holder.kind === "pool"));
  const founders = token.founders.reduce((total, founder) => total + founder.share, 0);
  const next = sum(others);
  const parts: (SplitPart & { name: string })[] = [
    { name: "Locked pool", share: pool, tone: "pool" },
    {
      name: token.founders.length === 1 ? "Founder" : "Founders",
      share: founders,
      tone: "founders",
    },
    {
      name: others.length === 1 ? "Next wallet" : `Next ${others.length} wallets`,
      share: next,
      tone: "wallets",
    },
    { name: "Everyone else", share: 1 - pool - founders - next, tone: "rest" },
  ];
  return parts.filter((entry) => entry.share > 0.0005);
}

function MoreHolders(props: {
  token: TokenDetails;
  all: boolean;
  onChange: (all: boolean) => void;
}) {
  return (
    <Show when={props.token.topHolders.length > FIRST}>
      <Button
        variant="link"
        size="sm"
        class="self-start"
        aria-expanded={props.all ? "true" : "false"}
        onClick={() => props.onChange(!props.all)}
      >
        {props.all ? "Show fewer holders" : "Show more holders"}
      </Button>
    </Show>
  );
}

/** `short` leaves out the day a founder's lock ends: a phone has no room, and Founders says it. */
function HolderName(props: { holder: Holder; token: TokenDetails; short?: boolean }) {
  const founder = () =>
    props.token.founders.find((candidate) => candidate.address === props.holder.address);
  const note = () => {
    const match = founder();
    if (!match) return;
    const day = lockedUntil(props.token, match);
    if (!day) return "Founder";
    return props.short ? "Founder, locked" : `Founder, locked until ${day}`;
  };
  return (
    <Show
      when={props.holder.kind === "wallet"}
      fallback={
        <span class="flex items-center gap-2 font-medium text-text">
          <span class="flex size-6 items-center justify-center rounded-full bg-surface-2 text-text-muted">
            <Lock aria-hidden="true" class="size-3.5" />
          </span>
          Locked pool
        </span>
      }
    >
      <PartyWithFace party={props.holder} chain={props.token.chain} note={note()} />
    </Show>
  );
}
