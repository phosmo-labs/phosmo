// The networks Phosmo runs on, Monad first. The one place a network is set up:
// wagmi's config (wallet-client.ts), the wallet menu and the explorer links
// read it, and contracts will. To add an EVM network, import it from
// viem/chains into `chains` and give it its key and logo in `networks` and its
// explorer in `explorers`; the types ask for all three. The key is the one
// tokens and ChainBadge use.
//
// There is no app-wide "current network": each action names its own
// (docs/design/app-structure.md, "Networks").

import type { Chain as ChainConfig } from "viem";
import { monad } from "viem/chains";

import type { ExplorerLink } from "~/components/ui/address";
import type { Chain as ChainKey } from "~/components/ui/chain-badge";

import { NetworkMonad, type Web3Icon } from "./web3-icons";

export const chains = [monad] as const satisfies readonly [ChainConfig, ...ChainConfig[]];

export type ChainId = (typeof chains)[number]["id"];

const networks: Record<ChainId, { key: ChainKey; name: string; Icon: Web3Icon }> = {
  [monad.id]: { key: "monad", name: "Monad", Icon: NetworkMonad },
};

const explorers: Record<ChainKey, { name: string; url: string }> = {
  monad: monad.blockExplorers.default,
};

/** A wallet's or a contract's page on its network's block explorer. */
export function addressOnExplorer(chain: ChainKey, address: string): ExplorerLink {
  const { name, url } = explorers[chain];
  return { name, href: `${url}/address/${address}` };
}

/** A transaction's page on its network's block explorer. */
export function transactionOnExplorer(chain: ChainKey, hash: string): ExplorerLink {
  const { name, url } = explorers[chain];
  return { name, href: `${url}/tx/${hash}` };
}

// Networks a wallet is often on that Phosmo doesn't run on: names only, for
// the wallet menu.
const otherNames: Record<number, string> = {
  1: "Ethereum",
  10: "OP Mainnet",
  56: "BNB Smart Chain",
  137: "Polygon",
  8453: "Base",
  10143: "Monad Testnet",
  42161: "Arbitrum One",
};

/** A network by chain id, as far as Phosmo knows it: any wallet can be on any network. */
export function networkInfo(chainId: number): { key?: ChainKey; name: string; Icon?: Web3Icon } {
  return (
    (networks as Record<number, (typeof networks)[ChainId]>)[chainId] ?? {
      name: otherNames[chainId] ?? `Chain ${chainId}`,
    }
  );
}
