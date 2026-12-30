import { dynamic } from "@solidjs/web";

import type { Pair } from "~/lib/token";
import { NetworkMonad, TokenUsdc } from "~/lib/web3-icons";

/** MON is Monad's own token, so it has the network's logo. */
const logos = { MON: NetworkMonad, USDC: TokenUsdc } satisfies Record<Pair, typeof TokenUsdc>;

/** The logo of the token people pay with, where it is picked or typed. Decorative: its name stands beside it. */
export function PairLogo(props: { pair: Pair; class?: string }) {
  const Logo = dynamic(() => logos[props.pair]);
  return <Logo class={props.class} />;
}

/** The logo and the name, as an amount field's unit. */
export function PairUnit(props: { pair: Pair }) {
  return (
    <span class="flex items-center gap-1.5">
      <PairLogo pair={props.pair} class="size-4.5" />
      {props.pair}
    </span>
  );
}
