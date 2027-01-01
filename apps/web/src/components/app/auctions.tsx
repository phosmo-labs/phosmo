import { useLocation } from "@solidjs/router";
import type { JSX } from "@solidjs/web";
import { createContext, createEffect, createMemo, useContext } from "solid-js";

import { auctions, saveLane, showsAuctions } from "~/lib/features";

// Whether the app shows auctions, for every component that would name one. It
// is the build's flag (lib/features.ts); in development a page's `?lane=`
// overrides it, here and on the pages opened after it.

/** Exported for tests, which set it: `<AuctionsShown value={() => false}>`. */
export const AuctionsShown = createContext<(() => boolean) | null>(null);

/** Around the whole app (App.tsx), inside the router. */
export function AuctionsProvider(props: { children: JSX.Element }) {
  const location = useLocation();
  const shown = createMemo(() => showsAuctions(location.search));
  createEffect(() => location.search, saveLane);
  return <AuctionsShown value={shown}>{props.children}</AuctionsShown>;
}

/** Whether to show auctions. Without the provider, as in a test of a single card, the build's flag. */
export function useAuctions(): () => boolean {
  return useContext(AuctionsShown) ?? (() => auctions);
}
