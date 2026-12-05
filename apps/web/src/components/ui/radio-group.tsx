import type { ComponentProps } from "@solidjs/web";
import {
  RadioGroup as SdkRadioGroup,
  RadioIndicator as SdkRadioIndicator,
  Radio as SdkRadio,
} from "@ui-sdk/solid/radio";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

import { focusHalo } from "./focus";

export type RadioGroupProps = Omit<ComponentProps<typeof SdkRadioGroup>, "class"> & {
  class?: string;
};

/**
 * One choice from a few visible options. Name the group with a FieldLabel (or
 * a FieldLegend in a FieldSet). Each Radio sits in a Label with its text,
 * or in its own horizontal Field when it needs a description.
 */
export function RadioGroup(props: RadioGroupProps) {
  const rest = omit(props, "class");
  return <SdkRadioGroup {...rest} class={cn("flex flex-col gap-3", props.class)} />;
}

export type RadioProps = Omit<ComponentProps<typeof SdkRadio>, "class" | "children"> & {
  class?: string;
};

export function Radio(props: RadioProps) {
  const rest = omit(props, "class");
  return (
    <SdkRadio
      {...rest}
      class={cn(
        focusHalo,
        // after: widens the touch target without moving the layout.
        "relative inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border-strong bg-surface transition-colors duration-fast ease-out group-data-[orientation=horizontal]/field:mt-0.5 after:absolute after:-inset-2 aria-invalid:border-danger data-checked:border-accent data-checked:bg-accent data-disabled:cursor-not-allowed data-disabled:opacity-50",
        props.class,
      )}
    >
      <SdkRadioIndicator class="size-1.5 rounded-full bg-accent-fg" />
    </SdkRadio>
  );
}
