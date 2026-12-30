import { Show } from "solid-js";

import { TokenPicture } from "~/components/discover/token-picture";
import { cn } from "~/lib/cn";
import type { Pair, Token } from "~/lib/token";
import { NetworkMonad, TokenUsdc } from "~/lib/web3-icons";

// What an amount is in, as a coin before its name. Every coin is a full disc
// of one size, so a field looks the same whichever side of a trade it is on.

/** The logo of the token people pay with, where it is picked or typed. Decorative: its name stands beside it. */
export function PairLogo(props: { pair: Pair; class?: string }) {
  const look = () => cn("rounded-full", props.class);
  return (
    // MON is Monad's own token, so it has the network's logo.
    <Show when={props.pair === "MON"} fallback={<TokenUsdc class={look()} />}>
      <NetworkMonad variant="background" class={look()} />
    </Show>
  );
}

const unit = "flex items-center gap-1.5";

/** The pair token's coin and name, as an amount field's unit. */
export function PairUnit(props: { pair: Pair }) {
  return (
    <span class={unit}>
      <PairLogo pair={props.pair} />
      {props.pair}
    </span>
  );
}

/** A launched token's picture and ticker, for an amount in the token itself. */
export function TokenUnit(props: {
  token: Pick<Token, "address" | "ticker" | "picture" | "color">;
}) {
  return (
    <span class={unit}>
      <TokenPicture token={props.token} size="coin" />
      {props.token.ticker}
    </span>
  );
}
