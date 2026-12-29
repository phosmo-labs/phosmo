import { useLocation } from "@solidjs/router";
import type { JSX } from "@solidjs/web";
import { createContext, createEffect, useContext } from "solid-js";

// Links to a page with a back link (back-link.tsx) carry the URL of the page
// they are on, filters and search included, in the new history entry's state,
// so Back leads to where it was opened. State rather than a query: the page
// keeps one address, and a shared link says nothing about what its sender was
// looking at.

/** What the history entry of a page with a back link remembers. */
export type OriginState = {
  /** The page it was opened from: path and query. */
  from?: string;
};

/** The URL of the page the links are on. */
const PageUrl = createContext<(() => string) | null>(null);

/**
 * Tells the links inside which page they are on. It is around the whole app
 * (App.tsx), so no page has to ask for it; without it, as in a test of a
 * single card, they carry nothing.
 */
export function LinkOrigin(props: { children: JSX.Element }) {
  const location = useLocation();
  return <PageUrl value={() => location.pathname + location.search}>{props.children}</PageUrl>;
}

/** The `state` for a link to a page with a back link. */
export function useOriginState(): () => string | undefined {
  const page = useContext(PageUrl);
  return () => (page ? JSON.stringify({ from: page() } satisfies OriginState) : undefined);
}

/**
 * The same as a `ref`, for a Button with an `href`. As a prop it would change
 * among the attributes ui-sdk spreads, which then settle in two rounds
 * (EFFECT_WRITES_OWN_SOURCE).
 */
export function useOriginRef(): (link: HTMLElement) => void {
  const state = useOriginState();
  let link: HTMLElement | undefined;
  const write = (value: string | undefined) => {
    if (value) link?.setAttribute("state", value);
  };
  createEffect(state, write);
  return (el) => {
    link = el;
    write(state());
  };
}
