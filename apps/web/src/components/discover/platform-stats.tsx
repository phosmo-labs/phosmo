import type { JSX } from "@solidjs/web";
import { createMemo, For, Loading } from "solid-js";

import { Amount } from "~/components/ui/amount";
import { Skeleton } from "~/components/ui/skeleton";
import { formatCount } from "~/lib/format";
import { getPlatformStats } from "~/lib/seeds";

// The platform in four numbers, for everyone: what a backer risks and gets
// back is the point of Phosmo, so refunds stand beside launches. Labels are
// shorter on a phone, where the strip is two by two.

const frame =
  "grid grid-cols-2 gap-x-6 gap-y-4 rounded-xl border border-border bg-surface p-4 md:grid-cols-4 md:px-6 md:py-5";

function Stat(props: { value: JSX.Element; short: string; long: string }) {
  return (
    // The term comes first for screen readers; the number shows on top.
    <div class="flex flex-col-reverse gap-0.5">
      <dt class="text-sm text-text-muted">
        <span class="md:hidden">{props.short}</span>
        <span class="max-md:hidden">{props.long}</span>
      </dt>
      <dd class="text-xl font-semibold tracking-tight tabular-nums md:text-2xl">{props.value}</dd>
    </div>
  );
}

function StatsSkeleton() {
  return (
    <div aria-busy="true" class={frame}>
      <For each={[0, 1, 2, 3]}>
        {() => (
          <div class="flex flex-col gap-2">
            <Skeleton class="h-7 w-28" />
            <Skeleton class="h-3.5 w-20" />
          </div>
        )}
      </For>
    </div>
  );
}

export function PlatformStats() {
  const stats = createMemo(() => getPlatformStats());
  return (
    <Loading fallback={<StatsSkeleton />}>
      <dl class={frame}>
        <Stat
          value={
            <>
              <Amount value={stats().committed} fractionDigits={0} /> MON
            </>
          }
          short="committed"
          long="committed in total"
        />
        <Stat value={formatCount(stats().launched)} short="launched" long="seeds launched" />
        <Stat value={formatCount(stats().refunded)} short="refunded" long="refunded in full" />
        <Stat value={formatCount(stats().backers)} short="backers" long="unique backers" />
      </dl>
    </Loading>
  );
}
