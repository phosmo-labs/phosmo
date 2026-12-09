import Zap from "@lucide/solid/icons/zap";
import { Title } from "@solidjs/meta";
import { type RouteDefinition, useLocation, useSearchParams } from "@solidjs/router";
import { createMemo, For, Show } from "solid-js";

import { DiscoverHero } from "~/components/discover/discover-hero";
import { PlatformStats } from "~/components/discover/platform-stats";
import { type FilterChange, SeedFilters } from "~/components/discover/seed-filters";
import { SeedList } from "~/components/discover/seed-list";
import { EmptyState } from "~/components/ui/empty-state";
import { Tabs, TabsList, TabsPanel, TabsTab } from "~/components/ui/tabs";
import { multiNetwork } from "~/lib/features";
import {
  filterFromQuery,
  getPlatformStats,
  getSeeds,
  kinds,
  PAGE_SIZE,
  queryFor,
} from "~/lib/seeds";
import { isWalletConnected } from "~/lib/wallet";

// Discover, the home page (wireframe "Discover"): the hero for visitors
// without a wallet, the platform's numbers, then presales to browse. The
// whole filter lives in the URL (lib/seeds.ts), so a shared link or Back
// shows the same list.

export const route = {
  preload: ({ location }) => {
    void getPlatformStats();
    const filter = filterFromQuery(location.query, multiNetwork);
    if (filter.kind === "presale") void getSeeds(filter);
  },
} satisfies RouteDefinition;

export default function Discover() {
  const location = useLocation();
  const [, setParams] = useSearchParams();
  const filter = createMemo(() => filterFromQuery(location.query, multiNetwork));

  // Each change replaces the history entry and keeps the scroll: Back leaves
  // Discover instead of stepping through every chip.
  const change: FilterChange = (key, value) => {
    setParams(queryFor(key, value), { replace: true, scroll: false });
  };
  const loadMore = () => change("limit", filter().limit + PAGE_SIZE);
  const clearFilters = () =>
    setParams(
      { ...queryFor("status", "all"), ...queryFor("chain", "all"), ...queryFor("q", "") },
      { replace: true, scroll: false },
    );

  return (
    <main class="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 pt-8 pb-16 md:gap-10 md:px-6 md:pt-14">
      <Title>Discover - Phosmo</Title>
      <Show when={!isWalletConnected()} fallback={<h1 class="sr-only">Discover</h1>}>
        <DiscoverHero />
      </Show>
      <PlatformStats />
      <Tabs
        value={filter().kind}
        onValueChange={(value) => {
          const kind = kinds.find((option) => option.value === value);
          if (kind) change("kind", kind.value);
        }}
        class="gap-6"
      >
        <div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <TabsList aria-label="Seed type" class="shrink-0">
            <For each={kinds}>
              {(kind) => (
                <TabsTab value={kind.value} class="text-base max-md:flex-1 md:text-lg">
                  {kind.label}
                </TabsTab>
              )}
            </For>
          </TabsList>
          <Show when={filter().kind === "presale"}>
            <SeedFilters filter={filter()} onChange={change} />
          </Show>
        </div>
        <TabsPanel value="presale">
          <Show when={filter().kind === "presale"}>
            <SeedList filter={filter()} onLoadMore={loadMore} onClear={clearFilters} />
          </Show>
        </TabsPanel>
        <TabsPanel value="quick">
          <EmptyState
            icon={<Zap />}
            title="Quick launches are coming"
            description="They will show here once they open. Presales are live now."
          />
        </TabsPanel>
      </Tabs>
    </main>
  );
}
