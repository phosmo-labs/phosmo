import LockOpen from "@lucide/solid/icons/lock-open";
import { For, type ParentProps, Show } from "solid-js";

import { Avatar } from "~/components/ui/avatar";
import { Field, FieldError } from "~/components/ui/field";
import { Input, InputGroup, InputGroupText } from "~/components/ui/input";
import { cn } from "~/lib/cn";
import {
  type DraftFounder,
  type DraftLock,
  LOCK_CHOICES,
  RELEASE_CHOICES,
} from "~/lib/launch-draft";
import { LOCKED_FROM } from "~/lib/token";

import { useLaunchForm } from "./create-state";
import { figureField, PickRow, selectAll } from "./pick-row";
import { WalletName } from "./wallet-name";
import { dayIn, nameFor } from "./words";

// The founders' locks: one for all of them, or one each. A lock is a time in
// which nothing moves, then a release over some days, or all at once.

type LockProps = {
  /** Whose lock it is, to change it and to find its error. */
  founder: DraftFounder;
};

/** Which of a lock's two lengths: the time nothing moves, or the release after it. */
type Part = keyof DraftLock;

const FIELD = { days: "lock", release: "release" } satisfies Record<Part, string>;

/** Reads and changes one founder's lock. */
function createLockControl(founder: () => DraftFounder) {
  const form = useLaunchForm();
  const fieldOf = (part: Part) => `${FIELD[part]}-${founder().id}`;
  return {
    lock: () => founder().lock,
    fieldOf,
    error: (part: Part) => form.errorAt(fieldOf(part)),
    leave: (part: Part) => form.leave(fieldOf(part), String(founder().lock[part])),
    set: (part: Part, days: number) =>
      form.setLock(founder().id, { ...founder().lock, [part]: days }),
  };
}

type LockControl = ReturnType<typeof createLockControl>;

/** The days themselves. An empty field is none. */
function DaysInput(props: {
  control: LockControl;
  part: Part;
  label?: string;
  disabled?: boolean;
  class?: string;
}) {
  const days = () => props.control.lock()[props.part];
  return (
    <InputGroup class={cn(figureField, props.disabled && "opacity-50", props.class)}>
      <Input
        data-field={props.control.fieldOf(props.part)}
        aria-label={props.label}
        inputmode="numeric"
        autocomplete="off"
        placeholder="0"
        // The box around it fades as one.
        class="data-disabled:opacity-100"
        value={days() === 0 ? "" : String(days())}
        onValueChange={(text, details) => {
          if (/^\d{0,3}$/.test(text)) props.control.set(props.part, Number(text));
          else details.cancel();
        }}
        onFocus={selectAll}
        onBlur={() => props.control.leave(props.part)}
      />
      <InputGroupText>{days() === 1 ? "day" : "days"}</InputGroupText>
    </InputGroup>
  );
}

const picksOf = (days: number[], none: string) =>
  days.map((length) => ({ value: String(length), text: length === 0 ? none : String(length) }));
const lockPicks = picksOf(LOCK_CHOICES, "None");
const releasePicks = picksOf(RELEASE_CHOICES, "At once");

/** One lock for everyone, and the days it comes to. */
export function SharedLock(props: LockProps) {
  const control = createLockControl(() => props.founder);
  const { lock, set, error } = control;
  return (
    <div class="flex flex-col gap-4">
      <div class="flex flex-col gap-4 md:gap-2.5">
        <PickRow
          label="Locked for"
          unit="days"
          error={error("days")}
          picks={{
            label: "Locked for, usual lengths",
            choices: lockPicks,
            value: String(lock().days),
            onPick: (days) => set("days", Number(days)),
          }}
        >
          <DaysInput control={control} part="days" />
        </PickRow>
        <PickRow
          label="Then released over"
          unit="days"
          error={error("release")}
          // Without a lock there is nothing to release.
          disabled={lock().days === 0}
          picks={{
            label: "Then released over, usual lengths",
            choices: releasePicks,
            value: String(lock().release),
            onPick: (days) => set("release", Number(days)),
          }}
        >
          <DaysInput control={control} part="release" disabled={lock().days === 0} />
        </PickRow>
      </div>
      <Show
        when={lock().days > 0}
        fallback={
          <LockNote>
            Founders can sell from the first block. Buyers see that, and the score stops at 49.
          </LockNote>
        }
      >
        <LockTimeline days={lock().days} release={lock().release} />
        <Show when={lock().days < LOCKED_FROM}>
          <LockNote>
            Buyers see this lock, but under {LOCKED_FROM} days the token doesn't count as locked,
            and the score stops at 49.
          </LockNote>
        </Show>
      </Show>
    </div>
  );
}

/** Solid, so that two parts of it can overlap. */
const lockedFill = "bg-[color-mix(in_oklab,var(--color-signal-locks)_20%,var(--color-surface))]";

/**
 * How much is still locked, day by day: all of it, then less and less until
 * the last day of the release. The dates stand where their days are.
 */
function LockTimeline(props: { days: number; release: number }) {
  const end = () => dayIn(props.days + props.release);
  return (
    <div class="flex flex-col gap-2">
      <p class="sr-only">
        Launched today: nothing moves until {dayIn(props.days)}
        {props.release > 0
          ? `, then a little each day until ${end()}.`
          : ", then all of it is free."}
      </p>
      <p aria-hidden="true" class="text-text-muted">
        Still locked, if you launch today
      </p>
      <div
        aria-hidden="true"
        class="grid gap-y-1.5 text-text-muted"
        style={{
          "grid-template-columns":
            props.release > 0
              ? `minmax(max-content, ${props.days}fr) minmax(max-content, ${props.release}fr)`
              : "1fr",
        }}
      >
        <span
          class={cn(
            "h-9 rounded-tl-xs border-t-2 border-signal-locks",
            // All of it at once: the line falls straight down.
            props.release === 0 && "rounded-tr-xs border-r-2",
            lockedFill,
          )}
        />
        <Show when={props.release > 0}>
          {/* A pixel into the part before it, or a seam shows between the two. */}
          <span class="relative -ml-px h-9">
            <span
              class={cn("absolute inset-0 [clip-path:polygon(0_0,100%_100%,0_100%)]", lockedFill)}
            />
            <span class="absolute inset-0 bg-signal-locks [clip-path:polygon(0_0,100%_calc(100%-2px),100%_100%,0_2px)]" />
          </span>
        </Show>
        <span class={cn("flex justify-between gap-4", props.release > 0 && "pr-3")}>
          Today
          <Show when={props.release === 0}>
            <strong class="font-medium text-text">{end()}</strong>
          </Show>
        </span>
        <Show when={props.release > 0}>
          <span class="flex justify-between gap-4 font-medium text-text">
            <span>{dayIn(props.days)}</span>
            <span>{end()}</span>
          </span>
        </Show>
      </div>
    </div>
  );
}

/** What a missing or short lock means for the token. */
function LockNote(props: ParentProps<{ class?: string }>) {
  return (
    <p class={cn("flex gap-2 rounded-lg bg-surface-2 px-3.5 py-2.5", props.class)}>
      <LockOpen aria-hidden="true" class="mt-0.5 size-4 shrink-0 text-text-muted" />
      <span>{props.children}</span>
    </p>
  );
}

/** A lock for each founder who gets tokens. */
export function OwnLocks() {
  const form = useLaunchForm();
  /** Without tokens there is nothing to lock. */
  const holding = () =>
    form.draft.founders.filter((_, i) => (form.plan().founders[i]?.tokens ?? 0) > 0);
  return (
    <div>
      {/* On a phone each field says it itself. */}
      <p
        aria-hidden="true"
        class="flex justify-end gap-3 text-text-muted *:w-25 *:whitespace-nowrap max-md:hidden"
      >
        <span>Locked for</span>
        <span>Released over</span>
      </p>
      <ul class="flex flex-col divide-y divide-border">
        <For each={holding()} keyed={(founder) => founder.id}>
          {(founder) => <OwnLock founder={founder()} />}
        </For>
      </ul>
      <Show when={holding().some((founder) => founder.lock.days < LOCKED_FROM)}>
        <LockNote class="mt-4">
          Unless every founder locks for {LOCKED_FROM} days or more, the token doesn't count as
          locked, and the score stops at 49.
        </LockNote>
      </Show>
    </div>
  );
}

function OwnLock(props: LockProps) {
  const form = useLaunchForm();
  const control = createLockControl(() => props.founder);
  const name = () => nameFor(props.founder);
  const whose = () => (name() === "You" ? "your tokens" : name());
  return (
    <li class="flex flex-wrap items-center gap-x-3 gap-y-2.5 py-3 last:pb-0 max-md:first:pt-0 md:first:pt-2">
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
      <span class="flex w-full items-start gap-3 md:w-auto">
        <OwnDays
          control={control}
          part="days"
          heading="Locked for"
          label={`Lock ${whose()} for, in days`}
        />
        <OwnDays
          control={control}
          part="release"
          heading="Released over"
          label={`Then release ${whose()} over, in days`}
          disabled={control.lock().days === 0}
        />
      </span>
    </li>
  );
}

function OwnDays(props: {
  control: LockControl;
  part: Part;
  /** Above the field. */
  heading: string;
  /** What screen readers hear, with the name. */
  label: string;
  disabled?: boolean;
}) {
  const error = () => props.control.error(props.part);
  return (
    <Field
      invalid={Boolean(error())}
      disabled={props.disabled}
      class="flex-1 gap-1 md:w-25 md:flex-none"
    >
      <span aria-hidden="true" class="text-text-muted md:hidden">
        {props.heading}
      </span>
      <DaysInput
        control={props.control}
        part={props.part}
        label={props.label}
        disabled={props.disabled}
        class="w-full"
      />
      <Show when={error()}>{(text) => <FieldError match>{text()}</FieldError>}</Show>
    </Field>
  );
}
