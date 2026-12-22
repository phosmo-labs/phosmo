import { Show } from "solid-js";

import { Address } from "~/components/ui/address";
import { cn } from "~/lib/cn";
import type { Party } from "~/lib/token";

/** A wallet by its name, or by its short address when it has none. */
export function PartyName(props: { party: Party; class?: string }) {
  return (
    <Show
      when={props.party.name}
      fallback={<Address value={props.party.address} copyable={false} class={props.class} />}
    >
      {(name) => <span class={cn("min-w-0 truncate", props.class)}>{name()}</span>}
    </Show>
  );
}
