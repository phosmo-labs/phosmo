import { createSignal, createUniqueId, Show } from "solid-js";

import { Card } from "~/components/ui/card";
import { Tabs, TabsList, TabsPanel, TabsTab } from "~/components/ui/tabs";
import { cn } from "~/lib/cn";
import { formatCount } from "~/lib/format";
import type { TokenDetails } from "~/lib/token";

import { ActivityFilterControl, type ActivityFilter, ActivityTable } from "./activity-list";
import { HoldersTable } from "./holders-list";
import { sectionCard, sectionTitle } from "./section-card";

// From 1024px, who trades the token and who holds it, in one card: two tables
// of the same wallets, read one at a time, which keeps the page short. The tabs
// fill the band above the line, so the filter beside them has the same room
// above and below.

const panel = "flex flex-col gap-4 px-(--card-inset)";

export function MarketCard(props: { token: TokenDetails }) {
  const id = createUniqueId();
  const [shows, setShows] = createSignal("activity");
  const [filter, setFilter] = createSignal<ActivityFilter>("all");
  return (
    <Card role="region" aria-labelledby={id} class={cn(sectionCard, "pt-0 md:pt-0")}>
      <h2 id={id} class="sr-only">
        Activity and holders
      </h2>
      <Tabs value={shows()} onValueChange={(value) => setShows(String(value))}>
        <div class="flex items-center justify-between gap-4 border-b border-border px-(--card-inset)">
          <TabsList
            aria-label="Activity and holders"
            class="-mb-px -ml-3 shadow-none *:data-[slot=tabs-tab]:h-14"
          >
            <TabsTab value="activity" class={sectionTitle}>
              Activity
            </TabsTab>
            <TabsTab value="holders" class={sectionTitle}>
              Holders{" "}
              <span class="text-sm font-normal text-text-muted">
                {formatCount(props.token.holders)}
              </span>
            </TabsTab>
          </TabsList>
          <Show when={shows() === "activity"}>
            <ActivityFilterControl value={filter()} onChange={setFilter} />
          </Show>
        </div>
        <TabsPanel value="activity" class={panel}>
          <ActivityTable token={props.token} filter={filter()} />
        </TabsPanel>
        <TabsPanel value="holders" class={panel}>
          <HoldersTable token={props.token} />
        </TabsPanel>
      </Tabs>
    </Card>
  );
}
