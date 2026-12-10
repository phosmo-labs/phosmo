import type { JSX } from "@solidjs/web";
import { createMemo, Loading, Repeat } from "solid-js";

import { Amount } from "~/components/ui/amount";
import { Skeleton } from "~/components/ui/skeleton";
import { cn } from "~/lib/cn";
import { formatCount } from "~/lib/format";
import { getPlatformStats } from "~/lib/seeds";

// Discover's opening for visitors without a wallet (direction D): one plate
// of brushed metal from the logo's materials, the headline and a line on the
// whole platform, then the platform in numbers. Text only: the header
// already shows the logo. On a phone the line gives way to the stats, and
// refunds drop out to keep three. Connected wallets skip it.

const stat = "flex flex-col-reverse gap-0.5";

function Stat(props: { value: JSX.Element; label: string; class?: string }) {
  return (
    // The term comes first for screen readers; the number shows on top.
    <div class={cn(stat, props.class)}>
      <dt class="text-xs whitespace-nowrap text-text-muted">{props.label}</dt>
      <dd class="text-lg leading-6 font-semibold whitespace-nowrap tabular-nums md:text-xl">
        {props.value}
      </dd>
    </div>
  );
}

/** A dark line and a light one: a groove pressed into the plate between two stats. */
function Groove(props: { class?: string }) {
  return (
    <span
      aria-hidden="true"
      class={cn(
        "h-8.5 w-0.5 shrink-0 self-center bg-[linear-gradient(to_right,var(--plate-groove-dark)_50%,var(--plate-groove-light)_50%)] md:h-10",
        props.class,
      )}
    />
  );
}

function StatsSkeleton() {
  return (
    <div aria-busy="true" class="flex gap-5.5 max-md:justify-between">
      <Repeat count={3}>
        {() => (
          <div class="flex flex-col gap-2 py-1">
            <Skeleton class="h-4 w-16" />
            <Skeleton class="h-2.5 w-12" />
          </div>
        )}
      </Repeat>
    </div>
  );
}

export function DiscoverHero() {
  const stats = createMemo(() => getPlatformStats());
  return (
    <section class="flex flex-col gap-3.5 rounded-2xl plate p-4 md:min-h-32 md:flex-row md:items-center md:justify-between md:gap-10 md:py-6 md:pr-8 md:pl-5.5">
      <div class="flex min-w-0 flex-col gap-1">
        <h1 class="text-xl leading-5.5 font-bold tracking-tight text-balance md:text-[1.75rem] md:leading-[2.125rem]">
          See through every launch.
        </h1>
        <p class="text-sm text-text-muted max-md:hidden">
          Presale or quick launch, every seed shows its score, vesting and liquidity before you back
          it.
        </p>
      </div>
      <Loading fallback={<StatsSkeleton />}>
        <dl class="flex shrink-0 justify-between gap-4 md:gap-5.5">
          <Stat
            label="committed"
            value={
              <>
                <Amount value={stats().committed} fractionDigits={0} /> MON
              </>
            }
          />
          <Groove />
          <Stat label="backers" value={formatCount(stats().backers)} />
          <Groove />
          <Stat
            label="launched"
            value={formatCount(stats().launched)}
            class="md:[&>dt]:before:content-['seeds_']"
          />
          <Groove class="max-md:hidden" />
          <Stat
            label="refunded in full"
            value={formatCount(stats().refunded)}
            class="max-md:hidden"
          />
        </dl>
      </Loading>
    </section>
  );
}
