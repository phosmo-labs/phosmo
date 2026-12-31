import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";

import { Field, FieldError, FieldLabel } from "~/components/ui/field";
import { SegmentedControl, SegmentedControlItem } from "~/components/ui/segmented-control";
import { cn } from "~/lib/cn";

// Create's figures are typed, with the usual ones as buttons beside them that
// fill the field in. So there is no "Other" that opens a field, the field
// always says what counts, and the buttons only light up when they match.

type Choice = { value: string; text: string };

type QuickPicksProps = {
  /** What screen readers hear: "Locked for, usual lengths". */
  label: string;
  choices: Choice[];
  /** What counts now; lights up nothing when it is none of the choices. */
  value: string;
  onPick: (value: string) => void;
  disabled?: boolean;
  class?: string;
};

/** The usual values. Lower than the field they belong to, but for a finger on a phone. */
export function QuickPicks(props: QuickPicksProps) {
  const picked = () => props.choices.find((choice) => choice.value === props.value)?.value ?? null;
  return (
    <SegmentedControl
      aria-label={props.label}
      class={cn(
        "w-full *:data-[slot=segmented-control-item]:px-1 md:h-8 md:gap-0.5 md:rounded-[calc(var(--radius-md)+--spacing(0.5))] md:p-0.5 md:*:data-[slot=segmented-control-item]:h-7",
        props.class,
      )}
      disabled={props.disabled}
      value={picked()}
      onValueChange={(value) => value && props.onPick(String(value))}
    >
      <For each={props.choices} keyed={(choice) => choice.value}>
        {(choice) => (
          <SegmentedControlItem value={choice().value}>{choice().text}</SegmentedControlItem>
        )}
      </For>
    </SegmentedControl>
  );
}

type PickRowProps = {
  label: string;
  /** What the number counts, in the label for screen readers: "days". */
  unit: string;
  error?: string;
  disabled?: boolean;
  /** The field, with `figureField` for its look. */
  children: JSX.Element;
  picks: Omit<QuickPicksProps, "class" | "disabled">;
};

/** One figure on a line: what it is, its field, and the usual values. On a phone those are under it. */
export function PickRow(props: PickRowProps) {
  return (
    <div class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 md:grid-cols-[minmax(0,1fr)_auto_auto]">
      {/* The field's parts stand in the line's own columns. */}
      <Field class="contents" invalid={Boolean(props.error)} disabled={props.disabled}>
        <FieldLabel>
          {props.label}
          <span class="sr-only">, in {props.unit}</span>
        </FieldLabel>
        {props.children}
        <Show when={props.error}>
          {(text) => (
            <FieldError
              match
              class="col-span-full max-md:text-right md:order-last md:col-start-2 md:col-end-4"
            >
              {text()}
            </FieldError>
          )}
        </Show>
      </Field>
      <QuickPicks
        {...props.picks}
        disabled={props.disabled}
        class="max-md:col-span-full md:w-60 lg:w-64"
      />
    </div>
  );
}

/** The look of a field for a short figure: as low as the buttons beside it, the number next to its unit. */
export const figureField =
  "w-28 gap-1.5 md:h-8 md:w-25 md:px-2.5 md:text-sm [&_input]:text-right [&_input]:tabular-nums";

/** For such a field's `onFocus`: selects the whole number, so typing replaces it. */
export function selectAll(event: FocusEvent & { currentTarget: HTMLInputElement }) {
  const input = event.currentTarget;
  const { value } = input;
  input.select();
  // The press that gave it the focus may still place its caret after this.
  requestAnimationFrame(() => {
    if (document.activeElement === input && input.value === value) input.select();
  });
}
