import type { JSX } from "@solidjs/web";
import { createContext, useContext } from "solid-js";

import { type Token, tokenHref } from "~/lib/token";

// The link to a token's page from any list. It carries the list's own URL,
// filters and search included, in the new history entry's state, so the
// page's back link (token/back-link.tsx) leads to that list. State rather
// than a query: the token keeps one address, and a shared link says nothing
// about what its sender was looking at.

/** What a token page's history entry remembers. */
export type TokenLinkState = {
  /** The list it was opened from: path and query. */
  list?: string;
};

/** The URL of the list the links are in. Outside one they carry nothing. */
export const ListUrl = createContext<(() => string) | null>(null);

export function TokenLink(props: {
  token: Pick<Token, "chain" | "address">;
  class?: string;
  children: JSX.Element;
}) {
  const list = useContext(ListUrl);
  return (
    <a
      href={tokenHref(props.token)}
      state={list ? JSON.stringify({ list: list() } satisfies TokenLinkState) : undefined}
      class={props.class}
    >
      {props.children}
    </a>
  );
}
