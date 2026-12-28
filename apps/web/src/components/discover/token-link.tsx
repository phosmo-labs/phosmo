import { useLocation } from "@solidjs/router";
import type { JSX } from "@solidjs/web";
import { createContext, useContext } from "solid-js";

import { type Token, tokenHref } from "~/lib/token";

// The link to a token's page, from anywhere. It carries the URL of the page
// it is on, filters and search included, in the new history entry's state, so
// the token page's back link (token/back-link.tsx) leads to where it was
// opened. State rather than a query: the token keeps one address, and a shared
// link says nothing about what its sender was looking at.

/** What a token page's history entry remembers. */
export type TokenLinkState = {
  /** The page it was opened from: path and query. */
  from?: string;
};

/**
 * The URL of the page the links are on. Discover also sets it for its own
 * lists, to the same URL.
 */
export const ListUrl = createContext<(() => string) | null>(null);

/**
 * Tells the token links inside which page they are on. It is around the whole
 * app (App.tsx), so no page has to ask for it; without it, as in a test of a
 * single card, they carry nothing.
 */
export function TokenLinkOrigin(props: { children: JSX.Element }) {
  const location = useLocation();
  return <ListUrl value={() => location.pathname + location.search}>{props.children}</ListUrl>;
}

export function TokenLink(props: {
  token: Pick<Token, "chain" | "address">;
  class?: string;
  children: JSX.Element;
}) {
  const page = useContext(ListUrl);
  return (
    <a
      href={tokenHref(props.token)}
      state={page ? JSON.stringify({ from: page() } satisfies TokenLinkState) : undefined}
      class={props.class}
    >
      {props.children}
    </a>
  );
}
