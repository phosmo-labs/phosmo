import { type ComponentProps, dynamic } from "@solidjs/web";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";
import { NetworkMonad, type Web3Icon } from "~/lib/web3-icons";

import { badgeBase } from "./badge";

// Chain colours appear only here and in the network filter (app-structure).
const chains = {
  monad: { name: "Monad", Icon: NetworkMonad },
} satisfies Record<string, { name: string; Icon: Web3Icon }>;

export type Chain = keyof typeof chains;

export type ChainBadgeProps = Omit<ComponentProps<"span">, "children"> & {
  chain: Chain;
  /** Only the logo, named for screen readers; for dense lists like seed cards. */
  iconOnly?: boolean;
};

export function ChainBadge(props: ChainBadgeProps) {
  const rest = omit(props, "chain", "iconOnly", "class");
  const chain = () => chains[props.chain];
  const Icon = dynamic(() => chain().Icon);
  return (
    <span
      data-slot="chain-badge"
      data-chain={props.chain}
      {...rest}
      class={cn(
        badgeBase,
        "border border-border pl-1 text-text",
        props.iconOnly && "size-6 justify-center p-0",
        props.class,
      )}
    >
      <Icon class="size-4" label={props.iconOnly ? chain().name : undefined} />
      {!props.iconOnly && chain().name}
    </span>
  );
}
