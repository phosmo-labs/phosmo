import { createMemo, createSignal, For, Show } from "solid-js";

import {
  ChartDot,
  chartPlot,
  ChartRule,
  ChartSlider,
  ChartTag,
  pct,
} from "~/components/token/chart-reading";
import { Avatar, avatarShape } from "~/components/ui/avatar";
import { cn } from "~/lib/cn";
import { formatAmount, formatPercent } from "~/lib/format";
import type { DraftLock } from "~/lib/launch-draft";
import { daysOfChange, freeOn, lockedAt } from "~/lib/lock-schedule";

import { WalletName } from "./wallet-name";
import { dayIn, nameFor } from "./words";

// How much of the founders' tokens is still locked, day by day, if the token
// launched today: one line for a lock they share, or a row each, in the colour
// of their face and on one scale. A pointer, a finger or the arrow keys go
// from today to the end of the lock, where nothing changes in between, and
// then day by day through the release.

const percentAt = (lock: DraftLock, day: number) => formatPercent(lockedAt(lock, day), 0);

/** The day being read, on a chart that ends when the last token is free. */
function createReading(locks: () => DraftLock[]) {
  const [index, setIndex] = createSignal<number>();
  const days = createMemo(() => daysOfChange(locks()));
  const end = () => days()[days().length - 1];
  const x = (day: number) => pct((day / end()) * 100);
  const active = () => {
    const at = index();
    return at === undefined ? undefined : Math.min(at, days().length - 1);
  };
  /** The nearest day on which there is something to read. */
  const readUnder = (event: PointerEvent & { currentTarget: HTMLElement }) => {
    const box = event.currentTarget.getBoundingClientRect();
    if (box.width === 0) return;
    const day = ((event.clientX - box.left) / box.width) * end();
    const after = days().findIndex((other) => other >= day);
    if (after < 0) setIndex(days().length - 1);
    else if (after === 0) setIndex(0);
    else setIndex(day - days()[after - 1] < days()[after] - day ? after - 1 : after);
  };
  return {
    days,
    end,
    x,
    active,
    day: () => {
      const at = active();
      return at === undefined ? undefined : days()[at];
    },
    read: setIndex,
    /** For the box the pointer moves over. */
    pointer: {
      onPointerDown: readUnder,
      onPointerMove: readUnder,
      onPointerLeave: () => setIndex(undefined),
      onPointerCancel: () => setIndex(undefined),
    },
  };
}

/** One lock's line: flat while nothing moves, then down to where all is free. */
function LockLine(props: { lock: DraftLock; x: (day: number) => number }) {
  const line = () => {
    const start = `M0 0H${props.x(props.lock.days)}`;
    return props.lock.release > 0 ? `${start}L${props.x(freeOn(props.lock))} 100` : `${start}V100`;
  };
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      class="absolute inset-0 size-full overflow-visible"
    >
      <path d={`${line()}H0Z`} fill="currentColor" fill-opacity="0.2" />
      <path
        d={line()}
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linejoin="round"
        vector-effect="non-scaling-stroke"
      />
    </svg>
  );
}

/** Where the line stands on a day, in percent from the top. */
const heightAt = (lock: DraftLock, day: number) => pct((1 - lockedAt(lock, day)) * 100);

export type LockChartProps = {
  lock: DraftLock;
  /** How many tokens it locks, for all founders together. */
  tokens: number;
  /** What they are called: the ticker, once there is one. */
  unit: string;
};

/** One lock, for all of the founders' tokens. */
export function LockChart(props: LockChartProps) {
  const chart = createReading(() => [props.lock]);
  const amount = (tokens: number) =>
    `${formatAmount(String(Math.floor(tokens)), { compact: true })} ${props.unit}`;
  /** What there is to say about a day, and when that is. */
  const reading = (day: number) => {
    const { lock, tokens } = props;
    const date = day === 0 ? "Today" : dayIn(day);
    if (day === freeOn(lock)) return { value: `All ${amount(tokens)} free`, moment: date };
    if (day === lock.days) {
      return {
        value: "Release starts",
        moment: `${date}, ${amount(tokens / lock.release)} a day`,
      };
    }
    if (day < lock.days) return { value: "All locked", moment: date };
    const free = amount(tokens * (1 - lockedAt(lock, day)));
    return { value: `${percentAt(lock, day)} locked`, moment: `${date}, ${free} free` };
  };
  return (
    <div class="flex flex-col gap-1.5 text-text-muted tabular-nums">
      <p class="sr-only">
        Launched today: nothing moves until {dayIn(props.lock.days)}
        {props.lock.release > 0
          ? `, then a little all the time until ${dayIn(freeOn(props.lock))}.`
          : ", then all of it is free."}
      </p>
      <div data-slot="lock-plot" class={cn(chartPlot, "h-25")} {...chart.pointer}>
        <p aria-hidden="true" class={chart.day() === undefined ? undefined : "invisible"}>
          Still locked, if you launch today
        </p>
        <div
          aria-hidden="true"
          class="absolute inset-x-0 top-9 bottom-0 border-b border-border-strong text-signal-locks"
        >
          <LockLine lock={props.lock} x={chart.x} />
          <Show when={chart.day() !== undefined}>
            <ChartRule x={chart.x(chart.day() ?? 0)} class="-top-1.5" />
            <ChartDot
              x={chart.x(chart.day() ?? 0)}
              y={heightAt(props.lock, chart.day() ?? 0)}
              class="bg-current"
            />
          </Show>
        </div>
        <Show when={chart.day() !== undefined}>
          <DayTag {...reading(chart.day() ?? 0)} x={chart.x(chart.day() ?? 0)} />
        </Show>
        <ChartSlider
          label="Locked tokens over time"
          count={chart.days().length}
          active={chart.active()}
          text={(index) => {
            const { value, moment } = reading(chart.days()[index]);
            return `${value}, ${moment}`;
          }}
          onRead={chart.read}
        />
      </div>
      <LockDates lock={props.lock} at={chart.x(props.lock.days)} />
    </div>
  );
}

/** In the band above the lines, along which it slides, so it ends inside the plot at both edges. */
function DayTag(props: { value: string; moment: string; x: number }) {
  return (
    <ChartTag
      value={props.value}
      moment={props.moment}
      class="-top-1 items-baseline gap-2 py-1 text-xs"
      style={{ left: `${props.x}%`, translate: `-${props.x}%` }}
    />
  );
}

/** Closer to an edge than this, in percent, the lock's end has no room beside the date there. */
const ROOM = 24;

/** The dates under the chart, each where its day is. */
function LockDates(props: { lock: DraftLock; at: number }) {
  const lockEnd = () => dayIn(props.lock.days);
  const end = () => dayIn(freeOn(props.lock));
  const late = () => props.at > 100 - ROOM;
  /** That the line starts today goes without saying. */
  const early = () => props.at < ROOM;
  return (
    <div aria-hidden="true" class="relative flex justify-between">
      <span class={early() ? "invisible" : undefined}>Today</span>
      <Show when={props.lock.release > 0 && !late()}>
        <span
          class={cn("absolute font-medium text-text", !early() && "-translate-x-1/2")}
          // A few pixels off the edge would look like a slip.
          style={{ left: props.at < 4 ? 0 : `${props.at}%` }}
        >
          {lockEnd()}
        </span>
      </Show>
      <span class="font-medium text-text">
        {props.lock.release > 0 && late() ? `${lockEnd()} to ${end()}` : end()}
      </span>
    </div>
  );
}

export type LockLane = {
  id: string;
  /** Its name and its face, which also gives the line its colour. */
  address: string;
  lock: DraftLock;
};

/** Every founder's own lock, one row each. */
export function LockLanes(props: { lanes: LockLane[] }) {
  const chart = createReading(() => props.lanes.map((lane) => lane.lock));
  const reading = () => chart.day() !== undefined;
  const moment = (day: number) => (day === 0 ? "Today" : dayIn(day));
  /** At rest the day all of it is free, else how much is locked on the day being read. */
  const figure = (lock: DraftLock) => {
    const day = chart.day();
    if (lock.days === 0) return "No lock";
    return day === undefined ? dayIn(freeOn(lock)) : percentAt(lock, day);
  };
  return (
    <div class="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3 gap-y-1.5 text-text-muted tabular-nums">
      <ul class="sr-only">
        <For each={props.lanes} keyed={(lane) => lane.id}>
          {(lane) => (
            <li>
              {nameFor(lane())}:{" "}
              {lane().lock.days === 0
                ? "no lock"
                : `locked until ${dayIn(lane().lock.days)}, all free on ${dayIn(freeOn(lane().lock))}`}
            </li>
          )}
        </For>
      </ul>
      <div aria-hidden="true" class="flex flex-col gap-2.5 pt-9">
        <For each={props.lanes} keyed={(lane) => lane.id}>
          {(lane) => (
            <span class="flex h-8 items-center gap-2">
              <Avatar address={lane().address} look="shapes" size="sm" decorative />
              <span class="max-md:hidden">
                <WalletName wallet={lane()} />
              </span>
            </span>
          )}
        </For>
      </div>
      <div data-slot="lock-plot" class={cn(chartPlot, "pt-9")} {...chart.pointer}>
        <p aria-hidden="true" class={cn("absolute top-0", reading() && "invisible")}>
          If you launch today
        </p>
        <div aria-hidden="true" class="relative flex flex-col gap-2.5">
          <For each={props.lanes} keyed={(lane) => lane.id}>
            {(lane) => (
              <div class="relative h-8 border-b border-border-strong">
                <div class="absolute inset-0" style={{ color: avatarShape(lane().address).disc }}>
                  <Show when={lane().lock.days > 0}>
                    <LockLine lock={lane().lock} x={chart.x} />
                    <Show when={reading()}>
                      <ChartDot
                        x={chart.x(chart.day() ?? 0)}
                        y={heightAt(lane().lock, chart.day() ?? 0)}
                        class="z-1 bg-current"
                      />
                    </Show>
                  </Show>
                </div>
              </div>
            )}
          </For>
          <Show when={reading()}>
            <ChartRule x={chart.x(chart.day() ?? 0)} class="-top-1.5" />
          </Show>
        </div>
        <Show when={reading()}>
          <DayTag
            value={moment(chart.day() ?? 0)}
            moment={chart.day() === 0 ? "at launch" : `in ${chart.day()} days`}
            x={chart.x(chart.day() ?? 0)}
          />
        </Show>
        <ChartSlider
          label="Locked tokens over time"
          count={chart.days().length}
          active={chart.active()}
          text={(index) => {
            const day = chart.days()[index];
            const each = props.lanes.map(
              (lane) => `${nameFor(lane)} ${percentAt(lane.lock, day)} locked`,
            );
            return `${moment(day)}: ${each.join(", ")}`;
          }}
          onRead={chart.read}
        />
      </div>
      <div aria-hidden="true" class="flex min-w-16 flex-col gap-2.5 text-right">
        <span class="-mb-2.5 h-9">{reading() ? "Locked" : "All free"}</span>
        <For each={props.lanes} keyed={(lane) => lane.id}>
          {(lane) => (
            <span
              class={cn(
                "flex h-8 items-center justify-end",
                lane().lock.days > 0 && "font-medium text-text",
              )}
            >
              {figure(lane().lock)}
            </span>
          )}
        </For>
      </div>
      <p aria-hidden="true" class="col-start-2 flex justify-between">
        <span>Today</span>
        <span>{dayIn(chart.end())}</span>
      </p>
    </div>
  );
}
