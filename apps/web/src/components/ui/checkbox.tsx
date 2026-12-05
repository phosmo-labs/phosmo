import Check from "@lucide/solid/icons/check";
import Minus from "@lucide/solid/icons/minus";
import type { ComponentProps } from "@solidjs/web";
import {
  CheckboxGroup as SdkCheckboxGroup,
  CheckboxIndicator as SdkCheckboxIndicator,
  Checkbox as SdkCheckbox,
} from "@ui-sdk/solid/checkbox";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

import { focusHalo } from "./focus";

export type CheckboxProps = Omit<ComponentProps<typeof SdkCheckbox>, "class" | "children"> & {
  class?: string;
};

/**
 * Name it with a FieldLabel in a horizontal Field, or wrap it and its text in
 * a Label. `checked="indeterminate"` shows a dash, for a partly checked group.
 */
export function Checkbox(props: CheckboxProps) {
  const rest = omit(props, "class");
  return (
    <SdkCheckbox
      {...rest}
      class={cn(
        focusHalo,
        // after: widens the touch target without moving the layout.
        "group/checkbox relative inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-border-strong bg-surface text-accent-fg transition-colors duration-fast ease-out group-data-[orientation=horizontal]/field:mt-0.5 after:absolute after:-inset-2 aria-invalid:border-danger data-checked:border-accent data-checked:bg-accent data-disabled:cursor-not-allowed data-disabled:opacity-50 data-indeterminate:border-accent data-indeterminate:bg-accent",
        props.class,
      )}
    >
      <SdkCheckboxIndicator class="flex items-center justify-center [&>svg]:size-3">
        <Check strokeWidth={3} class="group-data-indeterminate/checkbox:hidden" />
        <Minus strokeWidth={3} class="hidden group-data-indeterminate/checkbox:block" />
      </SdkCheckboxIndicator>
    </SdkCheckbox>
  );
}

export type CheckboxGroupProps = Omit<ComponentProps<typeof SdkCheckboxGroup>, "class"> & {
  class?: string;
};

/** Checkboxes sharing one name; its value is the list of checked values. */
export function CheckboxGroup(props: CheckboxGroupProps) {
  const rest = omit(props, "class");
  return <SdkCheckboxGroup {...rest} class={cn("flex flex-col gap-3", props.class)} />;
}
