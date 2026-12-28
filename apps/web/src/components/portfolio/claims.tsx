import { For, Show } from "solid-js";

import { TokenLink } from "~/components/discover/token-link";
import { TokenPicture } from "~/components/discover/token-picture";
import { frame } from "~/components/discover/token-table";
import { amountText } from "~/components/token/box-row";
import { Amount } from "~/components/ui/amount";
import { Button } from "~/components/ui/button";
import { toast } from "~/components/ui/toast";
import { cn } from "~/lib/cn";
import type { Claim, ClaimKind } from "~/lib/portfolio";
import { pairDecimals } from "~/lib/token";

import { PortfolioSection, tokenCount } from "./section";

// What waits for the wallet, one row and one button each: every claim is a
// transaction of its own, with a contract of its own. A row leads with what
// comes in, then says why. No transaction leaves it yet.

const nothingSent = () => toast("Claiming isn't live yet", { description: "Nothing was sent." });

/** Why it is there, around the token's name, and what the button says. */
const reasons = {
  refund: () => ["Your whole ", " bid: the minimum raise was missed"],
  unspent: () => ["Left over from your ", " bid, which stopped buying"],
  bought: (claim) => [
    "Bought by your ",
    claim.amount ? " bid, and what it didn't spend" : " bid before launch",
  ],
  unlocked: () => ["Unlocked from your ", " lock"],
  fees: () => ["Your part of ", "'s trading fees"],
} satisfies Record<ClaimKind, (claim: Claim) => [before: string, after: string]>;

// The words of the token page's own buttons (its bid box and its refund).
const actions = {
  refund: "Claim back",
  unspent: "Take back",
  bought: "Claim",
  unlocked: "Claim",
  fees: "Claim",
} satisfies Record<ClaimKind, string>;

const unitOf = (claim: Claim) => ({
  symbol: claim.token.pair,
  decimals: pairDecimals[claim.token.pair],
});

/** All of it in words: "2,640,000 CMET and 3.1 MON". */
function claimText(claim: Claim): string {
  const parts: string[] = [];
  if (claim.tokens) parts.push(`${tokenCount(claim.tokens)} ${claim.token.ticker}`);
  if (claim.amount) parts.push(amountText(claim.amount, unitOf(claim)));
  return parts.join(" and ");
}

/**
 * The line above every row but the first. It starts at the text, past the
 * picture, and never touches the frame, which so reads as one shape. The
 * skeleton's rows have it too, in grey.
 */
export const claimLine =
  "relative before:absolute before:top-0 before:right-3 before:left-16 before:border-t first:before:hidden sm:before:right-4";

export function Claims(props: { claims: Claim[] }) {
  return (
    <PortfolioSection
      title="To claim"
      note={props.claims.length > 0 ? String(props.claims.length) : undefined}
    >
      <Show
        when={props.claims.length > 0}
        fallback={
          <p class={cn(frame, "p-4 text-sm text-text-muted")}>Nothing to claim right now.</p>
        }
      >
        <ul class={cn(frame, "border-accent-frame")}>
          <For each={props.claims} keyed={(claim) => claim.id}>
            {(claim) => <ClaimRow claim={claim()} />}
          </For>
        </ul>
      </Show>
    </PortfolioSection>
  );
}

function ClaimRow(props: { claim: Claim }) {
  const reason = () => reasons[props.claim.kind](props.claim);
  const action = () => actions[props.claim.kind];
  return (
    <li
      class={cn(
        claimLine,
        "flex gap-3 p-3 before:border-accent-divider sm:items-center sm:px-4 sm:py-3.5",
      )}
    >
      <TokenPicture token={props.claim.token} size="sm" class="sm:size-9" />
      <div class="min-w-0 flex-1">
        <p class="text-base leading-5.5 font-semibold tabular-nums">
          <Show when={props.claim.tokens}>
            {(tokens) => (
              <span class="whitespace-nowrap">
                {tokenCount(tokens())} {props.claim.token.ticker}
              </span>
            )}
          </Show>
          <Show when={props.claim.tokens && props.claim.amount}>
            <span class="text-text-muted"> and </span>
          </Show>
          <Show when={props.claim.amount}>
            {(amount) => (
              <Amount
                value={amount()}
                decimals={unitOf(props.claim).decimals}
                symbol={props.claim.token.pair}
              />
            )}
          </Show>
        </p>
        <p class="text-sm text-pretty text-text-muted">
          {reason()[0]}
          <TokenLink
            token={props.claim.token}
            class="rounded-xs font-medium text-text underline-offset-4 hover:underline"
          >
            {props.claim.token.name}
          </TokenLink>
          {reason()[1]}
        </p>
      </div>
      <Button
        variant="tinted"
        size="sm"
        aria-label={`${action()} ${claimText(props.claim)}`}
        class="w-22 self-center px-0"
        onClick={() => void nothingSent()}
      >
        {action()}
      </Button>
    </li>
  );
}
