import type { RouteDefinition } from "@solidjs/router";
import { httpStatus } from "@solidjs/web";
import { Show } from "solid-js";

import { useAuctions } from "~/components/app/auctions";
import { PageNotFound } from "~/components/app/page-not-found";
import { AuctionsPage } from "~/components/discover/auctions-page";
import { showsAuctions } from "~/lib/features";
import { getOpenAuctions } from "~/lib/tokens";

// Every open auction: `/auctions`. The order and the view live in the URL
// (lib/auctions.ts). While auctions are off there is no such page.

export const route = {
  preload: ({ location }) => {
    if (!showsAuctions(location.search)) return httpStatus(404);
    void getOpenAuctions();
  },
} satisfies RouteDefinition;

export default function AuctionsRoute() {
  const shown = useAuctions();
  return (
    <Show when={shown()} fallback={<PageNotFound />}>
      <AuctionsPage />
    </Show>
  );
}
