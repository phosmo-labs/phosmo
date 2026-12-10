import Zap from "@lucide/solid/icons/zap";
import { Title } from "@solidjs/meta";
import { type RouteDefinition, useLocation, useSearchParams } from "@solidjs/router";
import { createMemo, For, Show } from "solid-js";

import { DiscoverHero } from "~/components/discover/discover-hero";
import { type FilterChange, SeedFilters, ViewSwitch } from "~/components/discover/seed-filters";
import { SeedList } from "~/components/discover/seed-list";
import { EmptyState } from "~/components/ui/empty-state";
import { Tabs, TabsList, TabsPanel, TabsTab } from "~/components/ui/tabs";
import { multiNetwork } from "~/lib/features";
import type { SeedView } from "~/lib/seed";
import {
  filterFromQuery,
  getPlatformStats,
  getSeeds,
  kinds,
  queryFor,
  queryForView,
  viewFromQuery,
} from "~/lib/seeds";
import { isWalletConnected } from "~/lib/wallet";

// Discover, the home page (Figma direction D): the hero with the platform's
// numbers for visitors without a wallet, then presales to browse as cards or
// a table. The filter and the view live in the URL (lib/seeds.ts), so a
// shared link or Back shows the same list.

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
  const view = createMemo(() => viewFromQuery(location.query));

  // Each change replaces the history entry and keeps the scroll: Back leaves
  // Discover instead of stepping through every chip.
  const change: FilterChange = (key, value) => {
    setParams(queryFor(key, value), { replace: true, scroll: false });
  };
  const changeView = (next: SeedView) =>
    setParams(queryForView(next), { replace: true, scroll: false });
  const clearFilters = () =>
    setParams(
      { ...queryFor("status", "all"), ...queryFor("chain", "all"), ...queryFor("q", "") },
      { replace: true, scroll: false },
    );

  return (
    <main class="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 pt-4 pb-16 md:gap-6 md:px-6 md:pt-7">
      <Title>Discover - Phosmo</Title>
      <Show when={!isWalletConnected()} fallback={<h1 class="sr-only">Discover</h1>}>
        <DiscoverHero />
      </Show>
      <Tabs
        value={filter().kind}
        onValueChange={(value) => {
          const kind = kinds.find((option) => option.value === value);
          if (kind) change("kind", kind.value);
        }}
        class="gap-4 md:gap-6"
      >
        {/* One row on a wide screen: tabs, filters, view. On a phone the
            tabs share a row with the view and the filters go below. */}
        <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-1.5 lg:shadow-[inset_0_-1px_0_var(--color-border)]">
          <div class="flex items-center justify-between gap-3 shadow-[inset_0_-1px_0_var(--color-border)] lg:contents">
            <TabsList aria-label="Seed type" class="shrink-0 shadow-none">
              <For each={kinds}>
                {(kind) => (
                  <TabsTab value={kind.value} class="h-10 text-base md:h-11.5 md:text-lg">
                    {kind.label}
                  </TabsTab>
                )}
              </For>
            </TabsList>
            <Show when={filter().kind === "presale"}>
              <ViewSwitch view={view()} onChange={changeView} class="shrink-0 lg:order-3" />
            </Show>
          </div>
          <Show when={filter().kind === "presale"}>
            <SeedFilters filter={filter()} onChange={change} class="lg:order-2 lg:ml-auto" />
          </Show>
        </div>
        <TabsPanel value="presale">
          <Show when={filter().kind === "presale"}>
            <SeedList
              filter={filter()}
              view={view()}
              onStatus={(status) => change("status", status)}
              onClear={clearFilters}
            />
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
