import { createMemo, For } from "solid-js";

import { Address, type ExplorerLink } from "~/components/ui/address";
import { addressOnExplorer } from "~/lib/chains";
import { cn } from "~/lib/cn";
import type { TokenDetails } from "~/lib/token";

import { rows } from "./section-card";

type Contract = { label: string; kind: string; address: string; explorer?: ExplorerLink };

/** The contracts behind the token, those it has. */
export function contractsOf(token: TokenDetails): Contract[] {
  const { pool, poolLock, founderLocks } = token.contracts;
  const contract = (label: string, kind: string, address: string): Contract => ({
    label,
    kind,
    address,
    explorer: addressOnExplorer(token.chain, address),
  });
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
export function ContractsList(props: { token: TokenDetails; class?: string }) {
  const contracts = createMemo(() => contractsOf(props.token));
  return (
    <dl class={cn(rows, props.class)}>
      <For each={contracts()}>
        {(contract) => (
          <div class="flex items-center justify-between gap-4 py-3 last:pb-0">
            <dt class="text-text-muted">{contract.label}</dt>
            <dd class="-mr-2.25 text-text">
              <Address value={contract.address} kind={contract.kind} explorer={contract.explorer} />
            </dd>
          </div>
        )}
      </For>
    </dl>
  );
}
