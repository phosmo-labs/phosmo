import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";

import { Address } from "~/components/ui/address";
import { Avatar } from "~/components/ui/avatar";
import { cn } from "~/lib/cn";
import type { Party } from "~/lib/token";

/** A wallet by its name, or by its short address when it has none. */
export function PartyName(props: { party: Party; class?: string }) {
  return (
    <Show
      when={props.party.name}
      fallback={
        <Address value={props.party.address} copyable={false} class={cn("shrink-0", props.class)} />
      }
    >
      {(name) => <span class={cn("min-w-0 truncate", props.class)}>{name()}</span>}
    </Show>
  );
}

/**
 * A wallet with its face, so the same one is easy to spot down a list. The
 * `note` says what else it is: "Founder".
 */
export function PartyWithFace(props: { party: Party; note?: JSX.Element }) {
  return (
    <span class="flex min-w-0 items-center gap-2">
      <Avatar
        name={props.party.name}
        address={props.party.address}
        look="shapes"
        size="sm"
        decorative
      />
      <PartyName party={props.party} class="font-medium text-text" />
      <Show when={props.note}>
        <span class="truncate text-text-muted">{props.note}</span>
      </Show>
    </span>
  );
}
