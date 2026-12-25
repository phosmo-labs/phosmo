import { Repeat } from "solid-js";

import { Card, CardContent } from "~/components/ui/card";
import { Skeleton } from "~/components/ui/skeleton";
import { cn } from "~/lib/cn";

import { ChartSkeleton } from "./price-chart";
import { rows, sectionCard, sideCard } from "./section-card";
import {
  headerFacts,
  headerGrid,
  headerLaunch,
  headerLinks,
  headerName,
  headerPicture,
  headerStats,
  headerTicker,
} from "./token-header";
import { column, columns, tradeColumn } from "./token-page";
import { statCells, statGrid } from "./token-stats";
import { TradeBarFrame } from "./trade-bar";
import { TradeFormSkeleton } from "./trade-form";

// The token page while its token loads: the same frame, with a block where
// each thing will be, so nothing moves when it lands.

export function TokenPageSkeleton() {
  return (
    <>
      <p role="status" class="sr-only">
        Loading the token
      </p>
      <div aria-busy="true" class={headerGrid}>
        <Skeleton class={headerPicture} />
        <div class={cn(headerName, "flex h-8 items-center md:h-10")}>
          <Skeleton class="h-6 w-32 md:h-8 md:w-40" />
        </div>
        <div class={cn(headerLinks, "max-md:hidden")}>
          <Skeleton class="size-8 rounded-lg" />
          <Skeleton class="size-8 rounded-lg" />
          <Skeleton class="h-8 w-21 rounded-lg" />
          <Skeleton class="mx-3 h-3 w-11" />
        </div>
        <div class={cn(headerTicker, "h-5 md:h-6")}>
          <Skeleton class="h-3 w-42 md:w-88" />
        </div>
        <div class={headerLaunch}>
          <Skeleton class="h-3 w-36 md:w-76" />
          <Skeleton class="ml-auto h-3 w-11 md:hidden" />
        </div>
        <div class={headerFacts}>
          <Skeleton class="h-3 w-28" />
          <Skeleton class="ml-auto h-7 w-15.5 rounded-full" />
        </div>
        <div class={cn(statGrid, headerStats)}>
          <StatSkeleton class={statCells.marketCap} />
          <StatSkeleton class={statCells.volume} />
          <StatSkeleton class={statCells.liquidity} />
          <StatSkeleton class={statCells.holders} />
        </div>
      </div>
      <div class={columns}>
        <div class={column}>
          <Card class={sectionCard}>
            <div class="flex justify-between gap-2 px-(--card-inset)">
              <Skeleton class="h-8 w-34 rounded-lg" />
              <Skeleton class="h-8 w-38 rounded-lg" />
            </div>
            <CardContent>
              <ChartSkeleton />
            </CardContent>
          </Card>
          <Card class={sectionCard}>
            <div class="flex h-7 items-center justify-between px-(--card-inset)">
              <Skeleton class="h-4 w-16" />
              <Skeleton class="h-5 w-32" />
            </div>
            <CardContent class="flex flex-col gap-4">
              <Skeleton class="h-1.5 rounded-full" />
              <div class={cn(rows, "border-t border-border")}>
                <Repeat count={6}>
                  {() => (
                    <div class="flex h-16.25 items-center justify-between gap-4">
                      <div class="flex flex-1 flex-col gap-2.5">
                        <Skeleton class="h-3 w-28" />
                        <Skeleton class="h-3 w-4/5 max-w-65" />
                      </div>
                      <Skeleton class="h-3 w-18" />
                    </div>
                  )}
                </Repeat>
              </div>
            </CardContent>
          </Card>
        </div>
        <div class={tradeColumn}>
          <Card class={sideCard}>
            <CardContent>
              <TradeFormSkeleton />
            </CardContent>
          </Card>
        </div>
      </div>
      <TradeBarFrame>
        <div class="flex items-center gap-2.5">
          <Skeleton class="size-10 rounded-md" />
          <div class="flex flex-col gap-2">
            <Skeleton class="h-3.5 w-18" />
            <Skeleton class="h-3 w-32 max-[22.5rem]:w-16" />
          </div>
        </div>
        <Skeleton class="h-10 w-36 rounded-lg" />
      </TradeBarFrame>
    </>
  );
}

/** A label, a figure and the line under it. */
function StatSkeleton(props: { class: string }) {
  return (
    <div class={cn("flex flex-col gap-0.5 border-border", props.class)}>
      <div class="flex h-5 items-center">
        <Skeleton class="h-2.5 w-16" />
      </div>
      <div class="flex h-6.5 items-center md:h-7">
        <Skeleton class="h-4.5 w-28 md:h-5" />
      </div>
      <div class="flex h-5 items-center">
        <Skeleton class="h-2.5 w-20" />
      </div>
    </div>
  );
}
