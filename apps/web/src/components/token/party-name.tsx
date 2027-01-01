import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";

import { useOriginState } from "~/components/app/link-origin";
import { Address } from "~/components/ui/address";
import { Avatar, type AvatarSize } from "~/components/ui/avatar";
import { cn } from "~/lib/cn";
import { walletHref } from "~/lib/profile";
import type { Party } from "~/lib/token";

// A wallet on a token's page, by its name and its face. Both lead to its own
// page (/wallet/<address>), which has the way to the explorer.

/**
 * The link to a wallet's page. Its Back leads to the page this link is on.
 * `decorative` is for a face or another spot whose wallet has a link in words
 * beside it: a screen reader and the Tab key find only that one.
 */
export function WalletLink(props: {
  address: string;
  decorative?: boolean;
  title?: string;
  class?: string;
  children?: JSX.Element;
}) {
  const origin = useOriginState();
  return (
    <a
      href={walletHref(props.address)}
      state={origin()}
      title={props.title}
      aria-hidden={props.decorative ? "true" : undefined}
      tabindex={props.decorative ? -1 : undefined}
      class={props.class}
    >
      {props.children}
    </a>
  );
}

// A finger needs more than the line's height: the press reaches past it.
const nameLink =
  "group/wallet relative flex min-w-0 items-center gap-2 rounded-xs after:absolute after:-inset-x-1 after:-inset-y-1.5";
// No underline: a page has dozens of these, and a line under each made the
// lists tiring to read. The name turns blue, the colour of what can be
// pressed, under the pointer and on a press.
const linkText =
  "transition-colors duration-fast ease-out group-hover/wallet:text-accent-text group-active/wallet:text-accent-text";

type PartyNameProps = {
  party: Party;
  /** Leads to the wallet's page. Leave it out inside a button. */
  linked?: boolean;
  class?: string;
};

/** A wallet by its name, or by its short address when it has none. */
export function PartyName(props: PartyNameProps) {
  return (
    <Show when={props.linked} fallback={<NameText party={props.party} class={props.class} />}>
      <WalletLink address={props.party.address} class={cn(nameLink, props.class)}>
        <NameText party={props.party} class={linkText} />
      </WalletLink>
    </Show>
  );
}

function NameText(props: { party: Party; class?: string }) {
  return (
    <Show
      when={props.party.name}
      fallback={
        <Address
          value={props.party.address}
          copyable={false}
          size="inherit"
          class={cn("shrink-0", props.class)}
        />
      }
    >
      {(name) => <span class={cn("min-w-0 truncate", props.class)}>{name()}</span>}
    </Show>
  );
}

/** A wallet's face where its name stands apart from it, on a line of its own. */
export function PartyFace(props: { party: Party & { picture?: string }; size: AvatarSize }) {
  return (
    <WalletLink address={props.party.address} decorative class="shrink-0 rounded-full">
      <Avatar
        src={props.party.picture}
        name={props.party.name}
        address={props.party.address}
        look="shapes"
        size={props.size}
        decorative
      />
    </WalletLink>
  );
}

/**
 * A wallet with its face, so the same one is easy to spot down a list. The
 * `note` says what else it is: "Founder".
 */
export function PartyWithFace(props: { party: Party; note?: JSX.Element }) {
  return (
    <span class="flex min-w-0 items-center gap-2">
      <WalletLink address={props.party.address} class={cn(nameLink, "font-medium text-text")}>
        <Avatar
          name={props.party.name}
          address={props.party.address}
          look="shapes"
          size="sm"
          decorative
        />
        <NameText party={props.party} class={linkText} />
      </WalletLink>
      <Show when={props.note}>
        <span class="truncate text-text-muted">{props.note}</span>
      </Show>
    </span>
  );
}
