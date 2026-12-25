import { createMemo, For } from "solid-js";

import { Address } from "~/components/ui/address";
import { cn } from "~/lib/cn";
import type { TokenDetails } from "~/lib/token";

import { rows } from "./section-card";

type Contract = { label: string; kind: string; address: string };

/** The contracts behind the token, those it has. */
export function contractsOf(token: TokenDetails): Contract[] {
  const { pool, poolLock, founderLocks } = token.contracts;
  const list: Contract[] = [
    { label: "Token", kind: "token address", address: token.address },
    { label: "Pool, Uniswap v4", kind: "pool ID", address: pool },
    { label: "Pool lock", kind: "pool lock address", address: poolLock },
  ];
  if (founderLocks) {
    list.push({ label: "Founder locks", kind: "founder locks address", address: founderLocks });
  }
  return list;
}

/** Each with its address to copy, to check it on an explorer. */
export function ContractsList(props: { token: TokenDetails; class?: string }) {
  const contracts = createMemo(() => contractsOf(props.token));
  return (
    <dl class={cn(rows, props.class)}>
      <For each={contracts()}>
        {(contract) => (
          <div class="flex items-center justify-between gap-4 py-3 last:pb-0">
            <dt class="text-text-muted">{contract.label}</dt>
            <dd class="-mr-2 text-text">
              {/* The copy button is taller than the line: it reaches into the row's padding. */}
              <Address value={contract.address} kind={contract.kind} class="-my-1.5" />
            </dd>
          </div>
        )}
      </For>
    </dl>
  );
}
