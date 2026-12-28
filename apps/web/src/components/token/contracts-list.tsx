import { createMemo, For, Show } from "solid-js";

import { Address, type ExplorerLink } from "~/components/ui/address";
import { addressOnExplorer } from "~/lib/chains";
import { cn } from "~/lib/cn";
import type { PageToken } from "~/lib/token";

import { rows } from "./section-card";

type Contract = {
  label: string;
  kind: string;
  /** None before the launch creates it, and what to say instead. */
  address?: string;
  missing?: string;
  explorer?: ExplorerLink;
};

/** The contracts behind the token, those it has. */
export function contractsOf(token: PageToken): Contract[] {
  const contract = (label: string, kind: string, address: string): Contract => ({
    label,
    kind,
    address,
    explorer: addressOnExplorer(token.chain, address),
  });
  if (token.state === "countdown") {
    return [
      contract("Auction", "auction address", token.contracts.auction),
      contract("Token", "token address", token.address),
      { label: "Pool, Uniswap v4", kind: "pool ID", missing: "Created at launch" },
      contract("Pool lock", "pool lock address", token.contracts.poolLock),
    ];
  }
  if (token.state === "missed") {
    return [
      contract("Auction", "auction address", token.contracts.auction),
      contract("Token", "token address", token.address),
      { label: "Pool, Uniswap v4", kind: "pool ID", missing: "Never opened" },
    ];
  }
  const { pool, poolLock, founderLocks } = token.contracts;
  const list: Contract[] = [
    contract("Token", "token address", token.address),
    // Every v4 pool lives in one contract: its ID is no address an explorer knows.
    { label: "Pool, Uniswap v4", kind: "pool ID", address: pool },
    contract("Pool lock", "pool lock address", poolLock),
  ];
  if (founderLocks) list.push(contract("Founder locks", "founder locks address", founderLocks));
  return list;
}

/** Each with its address, to open on the explorer or to copy. */
export function ContractsList(props: { token: PageToken; class?: string }) {
  const contracts = createMemo(() => contractsOf(props.token));
  return (
    <dl class={cn(rows, props.class)}>
      <For each={contracts()}>
        {(contract) => (
          <div class="flex items-center justify-between gap-4 py-3 last:pb-0">
            <dt class="text-text-muted">{contract.label}</dt>
            <Show
              when={contract.address}
              fallback={<dd class="text-text-muted">{contract.missing}</dd>}
            >
              {(address) => (
                <dd class="-mr-2.25 text-text">
                  <Address value={address()} kind={contract.kind} explorer={contract.explorer} />
                </dd>
              )}
            </Show>
          </div>
        )}
      </For>
    </dl>
  );
}
