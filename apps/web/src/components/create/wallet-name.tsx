import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";

import { shortenAddress } from "~/components/ui/address";
import { YOU } from "~/lib/launch-draft";

/**
 * A short address in a line of text. In mono, as everywhere: the sans turns
 * its "0x" into a multiplication sign.
 */
export function Mono(props: { children: JSX.Element }) {
  return <span class="font-mono text-[0.9375em]">{props.children}</span>;
}

/** A founder or a fee wallet to the one who launches: "You", or the short address. */
export function WalletName(props: { wallet: { id: string; address: string }; you?: string }) {
  return (
    <Show when={props.wallet.id !== YOU} fallback={props.you ?? "You"}>
      <Mono>{shortenAddress(props.wallet.address)}</Mono>
    </Show>
  );
}
