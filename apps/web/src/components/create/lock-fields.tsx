import LockOpen from "@lucide/solid/icons/lock-open";
import { For, Show } from "solid-js";

import { Avatar } from "~/components/ui/avatar";
import { Field, FieldError, FieldLabel } from "~/components/ui/field";
import { Input, InputGroup, InputGroupText } from "~/components/ui/input";
import { SegmentedControl, SegmentedControlItem } from "~/components/ui/segmented-control";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { cn } from "~/lib/cn";
import {
  type DraftFounder,
  type DraftLock,
  LOCK_CHOICES,
  lockDays,
  RELEASE_CHOICES,
} from "~/lib/launch-draft";
import { LOCK_DAYS } from "~/lib/launch-rules";

import { useLaunchForm } from "./create-state";
import { WalletName } from "./wallet-name";
import { dayIn, nameFor } from "./words";

// The founders' locks: one for all of them, or one each. A lock is a time in
// which nothing moves, then a release over some days, or all at once.

const OTHER = "other";

/** The option a lock stands on: a length, or "Other" once it is typed. */
const choiceOf = (lock: DraftLock) => (lock.other === undefined ? String(lock.days) : OTHER);

/** The lock with another option picked. "Other" starts from the length that was there. */
function pick(lock: DraftLock, choice: string): DraftLock {
  const { release } = lock;
  if (choice !== OTHER) return { days: Number(choice), release };
  return { days: lock.days, release, other: lock.days > 0 ? String(lock.days) : "" };
}

type LockProps = {
  /** Whose lock it is, to change it and to find its error. */
  founder: DraftFounder;
};

/** Reads and changes one founder's lock. */
function createLockControl(founder: () => DraftFounder) {
  const form = useLaunchForm();
  return {
    lock: () => founder().lock,
    error: () => form.errorAt(`lock-${founder().id}`),
    set: (next: DraftLock) => form.setLock(founder().id, next),
  };
}

/** The days of a lock that is none of the buttons'. */
function OtherDays(props: LockProps & { label: string; class?: string }) {
  const { lock, error, set } = createLockControl(() => props.founder);
  return (
    <Field invalid={Boolean(error())} class={cn("w-40", props.class)}>
      <InputGroup>
        <Input
          data-field={`lock-${props.founder.id}`}
          aria-label={props.label}
          inputmode="numeric"
          autocomplete="off"
          placeholder={String(LOCK_DAYS.max)}
          class="tabular-nums"
          value={lock().other ?? ""}
          onValueChange={(text, details) => {
            if (/^\d{0,3}$/.test(text)) set({ ...lock(), other: text });
            else details.cancel();
          }}
        />
        <InputGroupText>days</InputGroupText>
      </InputGroup>
      <Show when={error()}>{(text) => <FieldError match>{text()}</FieldError>}</Show>
    </Field>
  );
}

/** One lock for everyone, as two rows of buttons, and the days it comes to. */
export function SharedLock(props: LockProps) {
  const { lock, set } = createLockControl(() => props.founder);
  const days = () => lockDays(lock());
  return (
    <div class="flex flex-col gap-4 border-t border-border pt-4">
      <div class="grid items-start gap-4 md:grid-cols-2">
        <div class="flex flex-col gap-2">
          <Field>
            <div class="flex w-full items-baseline justify-between gap-3">
              <FieldLabel>Locked for</FieldLabel>
              <span class="text-text-muted">days</span>
            </div>
            <SegmentedControl
              class="w-full *:data-[slot=segmented-control-item]:px-1"
              value={choiceOf(lock())}
              onValueChange={(choice) => choice && set(pick(lock(), String(choice)))}
            >
              <For each={LOCK_CHOICES}>
                {(length) => (
                  <SegmentedControlItem value={String(length)}>
                    {length === 0 ? "No lock" : length}
                  </SegmentedControlItem>
                )}
              </For>
              <SegmentedControlItem value={OTHER}>Other</SegmentedControlItem>
            </SegmentedControl>
          </Field>
          <Show when={lock().other !== undefined}>
            <OtherDays founder={props.founder} label="Locked for, in days" />
          </Show>
        </div>
        <Show when={choiceOf(lock()) !== "0"}>
          <Field>
            <div class="flex w-full items-baseline justify-between gap-3">
              <FieldLabel>Then released over</FieldLabel>
              <span class="text-text-muted">days</span>
            </div>
            <SegmentedControl
              class="w-full *:data-[slot=segmented-control-item]:px-1"
              value={String(lock().release)}
              onValueChange={(release) => set({ ...lock(), release: Number(release) })}
            >
              <For each={RELEASE_CHOICES}>
                {(length) => (
                  <SegmentedControlItem value={String(length)}>
                    {length === 0 ? "At once" : length}
                  </SegmentedControlItem>
                )}
              </For>
            </SegmentedControl>
          </Field>
        </Show>
      </div>
      <Show when={days() > 0} fallback={<NotLocked />}>
        <LockTimeline days={days()} release={lock().release} />
      </Show>
    </div>
  );
}

/** The lock and its release as one bar, with the days they end on if the launch is today. */
function LockTimeline(props: { days: number; release: number }) {
  return (
    <div class="flex flex-col gap-2">
      <div aria-hidden="true" class="flex h-2.5 gap-0.5 overflow-hidden rounded-xs">
        <span
          class="rounded-[2px] bg-signal-locks"
          style={{ "flex-grow": props.days, "flex-basis": 0 }}
        />
        <Show when={props.release > 0}>
          <span
            class="rounded-[2px] bg-linear-to-r from-signal-locks to-track"
            style={{ "flex-grow": props.release, "flex-basis": 0 }}
          />
        </Show>
      </div>
      <p class="text-text-muted">
        Launched today: nothing moves until{" "}
        <strong class="font-medium text-text">{dayIn(props.days)}</strong>
        <Show when={props.release > 0} fallback=", then all of it is free.">
          , then a little each day until{" "}
          <strong class="font-medium text-text">{dayIn(props.days + props.release)}</strong>.
        </Show>
      </p>
    </div>
  );
}

function NotLocked() {
  return (
    <p class="flex gap-2 rounded-lg bg-surface-2 px-3.5 py-2.5">
      <LockOpen aria-hidden="true" class="mt-0.5 size-4 shrink-0 text-text-muted" />
      <span>
        Founders can sell from the first block. Buyers see that, and the score stops at 49.
      </span>
    </p>
  );
}

const lengthText = (days: number) => (days === 0 ? "No lock" : `${days} days`);
const releaseText = (days: number) => (days === 0 ? "At once" : `Over ${days} days`);

/** A lock for each founder who gets tokens. */
export function OwnLocks() {
  const form = useLaunchForm();
  /** Without tokens there is nothing to lock. */
  const holding = () =>
    form.draft.founders.filter((_, i) => (form.plan().founders[i]?.tokens ?? 0) > 0);
  return (
    <div class="flex flex-col gap-3 border-t border-border pt-4">
      <div class="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 class="font-medium">Locks</h3>
        <span class="text-text-muted">Locked for, then released over</span>
      </div>
      <ul class="flex flex-col divide-y divide-border">
        <For each={holding()} keyed={(founder) => founder.id}>
          {(founder) => <OwnLock founder={founder()} />}
        </For>
      </ul>
    </div>
  );
}

function OwnLock(props: LockProps) {
  const form = useLaunchForm();
  const { lock, set } = createLockControl(() => props.founder);
  const name = () => nameFor(props.founder);
  const whose = () => (name() === "You" ? "your tokens" : name());
  return (
    <li class="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
      <span class="flex min-w-36 flex-1 items-center gap-3">
        <Avatar
          address={props.founder.address || form.issuer() || ""}
          look="shapes"
          size="md"
          decorative
        />
        <span class="text-base font-medium">
          <WalletName wallet={props.founder} />
        </span>
      </span>
      <span class="flex w-full gap-2 md:w-auto">
        <Select
          value={choiceOf(lock())}
          onValueChange={(choice) => choice && set(pick(lock(), String(choice)))}
        >
          <SelectTrigger aria-label={`Lock ${whose()} for`} class="flex-1 md:w-36 md:flex-none">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <For each={LOCK_CHOICES}>
              {(length) => <SelectItem value={String(length)}>{lengthText(length)}</SelectItem>}
            </For>
            <SelectItem value={OTHER}>Other</SelectItem>
          </SelectContent>
        </Select>
        <Show
          when={choiceOf(lock()) !== "0"}
          fallback={<span class="flex-1 md:w-41 md:flex-none" />}
        >
          <Select
            value={String(lock().release)}
            onValueChange={(release) => set({ ...lock(), release: Number(release) })}
          >
            <SelectTrigger
              aria-label={`Then release ${whose()} over`}
              class="flex-1 md:w-41 md:flex-none"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <For each={RELEASE_CHOICES}>
                {(length) => <SelectItem value={String(length)}>{releaseText(length)}</SelectItem>}
              </For>
            </SelectContent>
          </Select>
        </Show>
      </span>
      <Show when={lock().other !== undefined}>
        <OtherDays
          founder={props.founder}
          label={`Lock ${whose()} for, in days`}
          class="md:ml-auto md:w-79"
        />
      </Show>
    </li>
  );
}
