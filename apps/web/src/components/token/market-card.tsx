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
// stand low in the band above the table, near the line that marks them. The
// filter has 10px on all three sides in the card's corner; the 1px on the tabs'
// height is the line they overlap.

const panel = "flex flex-col gap-2 px-(--card-inset)";

export function MarketCard(props: { token: TokenDetails }) {
  const id = createUniqueId();
  const [shows, setShows] = createSignal("activity");
  const [filter, setFilter] = createSignal<ActivityFilter>("all");
  return (
    <Card role="region" aria-labelledby={id} class={cn(sectionCard, "pt-0 md:pt-0")}>
      <h2 id={id} class="sr-only">
        Activity and holders
      </h2>
      <Tabs class="gap-0" value={shows()} onValueChange={(value) => setShows(String(value))}>
        <div class="flex items-center justify-between gap-4 border-b border-border px-(--card-inset)">
          <TabsList
            aria-label="Activity and holders"
            class="-mb-px -ml-3 shadow-none *:data-[slot=tabs-tab]:h-[calc(--spacing(13)+1px)] *:data-[slot=tabs-tab]:pt-2"
          >
            <TabsTab value="activity" class={sectionTitle}>
              Activity
            </TabsTab>
            <TabsTab value="holders" class={sectionTitle}>
              <span>
                Holders{" "}
                <span class="ml-1 text-sm font-normal text-text-muted">
                  {formatCount(props.token.holders)}
                </span>
              </span>
            </TabsTab>
          </TabsList>
          <Show when={shows() === "activity"}>
            <ActivityFilterControl value={filter()} onChange={setFilter} class="-mr-3.5" />
          </Show>
        </div>
        <TabsPanel value="activity" class={panel}>
          <ActivityTable token={props.token} filter={filter()} />
        </TabsPanel>
        <TabsPanel value="holders" class={cn(panel, "pt-5")}>
          <HoldersTable token={props.token} />
        </TabsPanel>
      </Tabs>
    </Card>
  );
}
