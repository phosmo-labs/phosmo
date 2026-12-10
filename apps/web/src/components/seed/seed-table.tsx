import ChevronDown from "@lucide/solid/icons/chevron-down";
import { For, Repeat, Show } from "solid-js";

import { Amount } from "~/components/ui/amount";
import { ScoreDot } from "~/components/ui/score-bar";
import { Skeleton } from "~/components/ui/skeleton";
import { cn } from "~/lib/cn";
import { formatAmount, formatCount } from "~/lib/format";
import { type Seed, seedHref, type SeedSort } from "~/lib/seed";

import { SeedIcon } from "./seed-art";
import { ScoreWithTip } from "./seed-card";
import { RaisePercent, SeedRaiseBar } from "./seed-raise";
import { StatusLine, StatusPill } from "./seed-status";

// Discover's table view (direction D): on a wide screen a table with a row
// per seed; on a phone a list of short rows, the icon, the name with the
// score, the bar, and the percent with the time left. Each row is one link
// to the seed page, like a card.

const failed = (seed: Pick<Seed, "stage">) => seed.stage === "missed" || seed.stage === "refunding";

/** How many placeholder rows show while seeds load. */
const SKELETON_ROWS = 6;

const frame = "overflow-hidden rounded-xl border border-border bg-surface";

// Widths from the frame; the name column takes what is left.
const columns = [
  { label: "Seed", class: "pl-5" },
  { label: "Raise", class: "w-75" },
  { label: "Committed", class: "w-35 text-right" },
  { label: "Backers", class: "w-26 text-right" },
  { label: "New (24h)", class: "w-26 text-right", sort: "backers24h" },
  { label: "Score", class: "w-24 text-right" },
  { label: "Founders", class: "w-24 text-right" },
  { label: "Ends", class: "w-40 pr-5 text-right" },
] satisfies { label: string; class: string; sort?: SeedSort }[];

const head =
  "h-10 px-0 text-left align-middle text-xs font-medium whitespace-nowrap text-text-muted";
const cell = "h-16 align-middle whitespace-nowrap tabular-nums";

function TableHead(props: { sort?: SeedSort }) {
  return (
    <thead>
      <tr class="border-b border-border">
        <For each={columns}>
          {(column) => (
            <th
              scope="col"
              aria-sort={column.sort && column.sort === props.sort ? "descending" : undefined}
              class={cn(head, column.class, column.sort === props.sort && "text-text")}
            >
              {column.label}
              <Show when={column.sort === props.sort}>
                <ChevronDown aria-hidden="true" class="ml-0.5 inline size-3.5 align-[-3px]" />
              </Show>
            </th>
          )}
        </For>
      </tr>
    </thead>
  );
}

export function SeedTable(props: { seeds: Seed[]; sort?: SeedSort; class?: string }) {
  return (
    <div class={cn(frame, props.class)}>
      <table class="w-full table-fixed text-sm">
        <caption class="sr-only">Presales</caption>
        <TableHead sort={props.sort} />
        <tbody class="[&>tr:last-child]:border-0">
          <For each={props.seeds} keyed={(seed) => seed.id}>
            {(seed) => <SeedTableRow seed={seed()} />}
          </For>
        </tbody>
      </table>
    </div>
  );
}

function SeedTableRow(props: { seed: Seed }) {
  const whole = (value: bigint) => formatAmount(value, { fractionDigits: 0 });
  return (
    // The name's link stretches over the row; the score's tip sits above it.
    <tr class="relative border-b border-border transition-colors duration-fast hover:bg-surface-hover has-[a:focus-visible]:outline-2 has-[a:focus-visible]:-outline-offset-2 has-[a:focus-visible]:outline-focus-ring">
      <th scope="row" class={cn(cell, "pl-5 text-left font-normal")}>
        <span class="flex min-w-0 items-center gap-2.5">
          <SeedIcon seed={props.seed} size="lg" faded={failed(props.seed)} />
          <a
            href={seedHref(props.seed)}
            class="flex min-w-0 flex-col outline-none after:absolute after:inset-0"
          >
            <span
              class={cn(
                "truncate text-[0.875rem] leading-[1.1875rem] font-semibold",
                failed(props.seed) && "text-text-muted",
              )}
            >
              {props.seed.name}
            </span>
            <span class="truncate text-xs text-text-muted">${props.seed.ticker}</span>
          </a>
        </span>
      </th>
      <td class={cell}>
        <span class="flex items-center gap-3.5">
          <SeedRaiseBar seed={props.seed} class="w-49" />
          <Show
            when={props.seed.stage !== "upcoming"}
            fallback={<span class="text-[0.875rem] text-text-muted">Not open</span>}
          >
            <RaisePercent seed={props.seed} class="text-[0.875rem]" />
          </Show>
        </span>
      </td>
      <td class={cn(cell, "text-right")}>
        <Show
          when={props.seed.stage !== "upcoming"}
          fallback={<span class="text-text-muted">{whole(props.seed.minimum)} min</span>}
        >
          <Amount value={props.seed.committed} fractionDigits={0} /> MON
        </Show>
      </td>
      <td class={cn(cell, "text-right")}>{formatCount(props.seed.backers)}</td>
      <td
        class={cn(
          cell,
          "text-right font-medium",
          props.seed.backers24h === 0 && "font-normal text-text-muted",
        )}
      >
        {props.seed.backers24h > 0 ? `+${formatCount(props.seed.backers24h)}` : "0"}
      </td>
      <td class={cn(cell, "text-right")}>
        <ScoreWithTip score={props.seed.score} class="text-[0.875rem]" />
      </td>
      <td class={cn(cell, "text-right")}>{props.seed.founders}</td>
      <td class={cn(cell, "pr-5 text-right")}>
        <StatusPill seed={props.seed} />
      </td>
    </tr>
  );
}

export function SeedTableSkeleton(props: { class?: string }) {
  return (
    <div aria-busy="true" class={cn(frame, props.class)}>
      <div class="flex h-10 items-center border-b border-border px-5">
        <Skeleton class="h-2.5 w-10 rounded-full" />
      </div>
      <Repeat count={SKELETON_ROWS}>
        {() => (
          <div class="flex h-16 items-center gap-2.5 border-b border-border px-5 last:border-0">
            <Skeleton class="size-10 rounded-[10px]" />
            <div class="flex w-58 flex-col gap-2">
              <Skeleton class="h-2.5 w-20 rounded-full" />
              <Skeleton class="h-2 w-12 rounded-full" />
            </div>
            <Skeleton class="h-1.5 w-49 rounded-full" />
            <Skeleton class="ml-auto h-2.5 w-16 rounded-full" />
            <Skeleton class="ml-12 h-2.5 w-10 rounded-full" />
            <Skeleton class="ml-12 h-2.5 w-14 rounded-full" />
          </div>
        )}
      </Repeat>
    </div>
  );
}

// ---------------------------------------------------------------------------
// The phone's list

export function SeedRows(props: { seeds: Seed[]; class?: string }) {
  return (
    <ul class={cn("flex flex-col", props.class)}>
      <For each={props.seeds} keyed={(seed) => seed.id}>
        {(seed) => <SeedRow seed={seed()} />}
      </For>
    </ul>
  );
}

function SeedRow(props: { seed: Seed }) {
  return (
    <li class="relative flex items-center gap-3 border-b border-border py-2.5 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-focus-ring">
      <SeedIcon seed={props.seed} size="lg" faded={failed(props.seed)} />
      <div class="flex min-w-0 flex-1 flex-col gap-1.5">
        <p class="flex min-w-0 items-center gap-1.5">
          <a
            href={seedHref(props.seed)}
            class={cn(
              "min-w-0 truncate outline-none after:absolute after:inset-0",
              failed(props.seed) && "text-text-muted",
            )}
          >
            <span class="text-base leading-5 font-semibold">{props.seed.name}</span>
            <span class="ml-1.5 text-sm text-text-muted">${props.seed.ticker}</span>
          </a>
          <ScoreDot value={props.seed.score.value} class="shrink-0 text-xs text-text-muted" />
        </p>
        <SeedRaiseBar seed={props.seed} size="sm" tip={false} class="w-44 max-w-full" />
      </div>
      <div class="flex shrink-0 flex-col items-end gap-0.5">
        <Show
          when={props.seed.stage !== "upcoming"}
          fallback={<span class="text-base font-semibold text-text-muted">Not open</span>}
        >
          <RaisePercent seed={props.seed} class="text-base" />
        </Show>
        <StatusLine seed={props.seed} />
      </div>
    </li>
  );
}

export function SeedRowsSkeleton(props: { class?: string }) {
  return (
    <div aria-busy="true" class={cn("flex flex-col", props.class)}>
      <Repeat count={SKELETON_ROWS}>
        {() => (
          <div class="flex items-center gap-3 border-b border-border py-2.5">
            <Skeleton class="size-10 rounded-[10px]" />
            <div class="flex flex-1 flex-col gap-2.5">
              <Skeleton class="h-2.5 w-28 rounded-full" />
              <Skeleton class="h-1.25 w-44 rounded-full" />
            </div>
            <div class="flex flex-col items-end gap-2">
              <Skeleton class="h-3 w-10 rounded-full" />
              <Skeleton class="h-2 w-12 rounded-full" />
            </div>
          </div>
        )}
      </Repeat>
    </div>
  );
}
