import { createMemo, Loading, Show } from "solid-js";

import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Skeleton } from "~/components/ui/skeleton";
import { cn } from "~/lib/cn";
import { formatAmount } from "~/lib/format";
import { TOKEN_DECIMALS, type TokenDetails } from "~/lib/token";
import { getWalletBalances } from "~/lib/tokens";
import { isWalletConnected } from "~/lib/wallet";

import { sectionTitle, sideCard } from "./section-card";

/** What the connected wallet holds of this token. */
export function PositionCard(props: { token: TokenDetails }) {
  const balances = createMemo(() =>
    isWalletConnected() ? getWalletBalances(props.token.id) : null,
  );
  return (
    <Card class={cn(sideCard, "gap-1")}>
      <CardHeader>
        <CardTitle role="heading" aria-level="2" class={sectionTitle}>
          Your position
        </CardTitle>
      </CardHeader>
      <CardContent class="text-text-muted">
        <Loading fallback={<Skeleton class="my-1 h-3 w-40" />}>
          <Show when={isWalletConnected()} fallback="Connect a wallet to see what you hold.">
            <Show when={balances()?.token} fallback={<>You hold no {props.token.ticker} yet.</>}>
              {(held) => (
                <span class="tabular-nums">
                  You hold {formatAmount(held(), { decimals: TOKEN_DECIMALS, fractionDigits: 2 })}{" "}
                  {props.token.ticker}.
                </span>
              )}
            </Show>
          </Show>
        </Loading>
      </CardContent>
    </Card>
  );
}
