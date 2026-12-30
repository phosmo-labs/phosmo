import Minus from "@lucide/solid/icons/minus";
import Plus from "@lucide/solid/icons/plus";
import type { ComponentProps } from "@solidjs/web";
import {
  NumberInputControl as SdkNumberInputControl,
  NumberInputDecrement as SdkNumberInputDecrement,
  NumberInputGroup as SdkNumberInputGroup,
  NumberInputIncrement as SdkNumberInputIncrement,
  NumberInput as SdkNumberInput,
} from "@ui-sdk/solid/number-input";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

import { controlBase } from "./input";

// A number with a minus and a plus beside it. The buttons are neutral on
// purpose: neither way is the good one, red already means that something is
// lost, and green and red are prices. Their signs and sides tell them apart.
//
// From a tablet up the three parts are joined in one box, and the buttons are
// flat: a raised edge inside the box's border reads as a second one. On a phone
// they stand apart, so a thumb can't hit the wrong one, 8px from the number,
// which can also be typed. They are as high as any field, answer 2px around
// them, so to 44px, and take a stronger fill, as nothing else frames them.

export type NumberStepperProps = Omit<
  ComponentProps<typeof SdkNumberInput>,
  "class" | "children" | "value" | "onValueChange" | "step" | "largeStep" | "smallStep" | "format"
> & {
  value: number | null;
  onValueChange: (value: number | null) => void;
  /** What the number is, for screen readers: "Your share". */
  label: string;
  /** What minus, plus and the arrow keys move by. A typed value keeps its own digits. */
  step: number;
  /** Fraction digits a typed value can have; 2 by default. */
  digits?: number;
  /** Shows "5%" for 5. */
  percent?: boolean;
  /** Plus is off, though the number alone could be higher. */
  full?: boolean;
  invalid?: boolean;
  class?: string;
};

const button =
  "relative inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-surface-2 text-text transition-colors duration-fast ease-out select-none data-disabled:cursor-not-allowed data-disabled:text-text-disabled max-md:after:absolute max-md:after:-inset-0.5 max-md:not-data-disabled:bg-step-key max-md:not-data-disabled:edge-neutral max-md:not-data-disabled:hover:bg-step-key-hover max-md:not-data-disabled:hover:edge-hover max-md:not-data-disabled:active:bg-step-key-pressed max-md:not-data-disabled:active:edge-hover md:w-9 md:border md:border-border-strong md:not-data-disabled:hover:bg-surface-hover md:not-data-disabled:active:bg-surface-active [&>svg]:size-4.5 md:[&>svg]:size-4";

export function NumberStepper(props: NumberStepperProps) {
  const rest = omit(
    props,
    "class",
    "value",
    "onValueChange",
    "label",
    "step",
    "digits",
    "percent",
    "full",
    "invalid",
  );
  const digits = () => props.digits ?? 2;
  const now = () => props.value ?? 0;
  /** The next whole step up or down: from 2.3 up to 2.5, then to 3. */
  const stepped = (up: boolean): number => {
    const steps = now() / props.step;
    // A hair to the side, so a float right beside a step counts as on it.
    const next = up ? Math.floor(steps + 1e-6) + 1 : Math.ceil(steps - 1e-6) - 1;
    const value = Number((next * props.step).toFixed(digits()));
    return Math.min(props.max ?? Infinity, Math.max(props.min ?? -Infinity, value));
  };
  return (
    <SdkNumberInput
      {...rest}
      class={cn("w-full md:w-34", props.class)}
      value={props.value}
      // ui-sdk rounds a typed value to its step, so it gets the finest one and
      // the buttons' steps are taken here.
      step={10 ** -digits()}
      largeStep={props.step * 2}
      format={{
        maximumFractionDigits: digits(),
        ...(props.percent && { style: "unit", unit: "percent" }),
      }}
      onValueChange={(value, details) => {
        const { reason } = details;
        const to = value ?? 0;
        const press = reason === "increment-press" || reason === "decrement-press";
        // Page Up, Home and the like go further than one fine step.
        const arrow = reason === "step-key" && Math.abs(to - now()) < props.step / 2;
        if (!press && !arrow) return props.onValueChange(value);
        details.cancel();
        const up = press ? reason === "increment-press" : to > now();
        if (!up || !props.full) props.onValueChange(stepped(up));
      }}
    >
      <SdkNumberInputGroup class="flex gap-2 md:gap-0">
        <SdkNumberInputDecrement
          aria-label={`Less, ${props.label}`}
          // ui-sdk stops at `min` by itself, but not at an empty field, which counts as 0.
          disabled={props.value === null && now() <= (props.min ?? -Infinity)}
          class={cn(button, "md:rounded-r-none md:border-r-0")}
        >
          <Minus aria-hidden="true" />
        </SdkNumberInputDecrement>
        <SdkNumberInputControl
          aria-label={props.label}
          aria-invalid={props.invalid ? "true" : undefined}
          placeholder={props.percent ? "0%" : "0"}
          class={cn(
            controlBase,
            // Over its neighbours' borders while it has the focus ring.
            "h-10 flex-1 px-1 text-center text-base tabular-nums focus-visible:relative focus-visible:z-10 md:rounded-none",
          )}
        />
        <SdkNumberInputIncrement
          aria-label={`More, ${props.label}`}
          disabled={props.full}
          class={cn(button, "md:rounded-l-none md:border-l-0")}
        >
          <Plus aria-hidden="true" />
        </SdkNumberInputIncrement>
      </SdkNumberInputGroup>
    </SdkNumberInput>
  );
}
