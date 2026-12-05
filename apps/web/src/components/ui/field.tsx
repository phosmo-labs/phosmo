import type { ComponentProps } from "@solidjs/web";
import {
  Field as SdkField,
  FieldDescription as SdkFieldDescription,
  FieldError as SdkFieldError,
  FieldGroup as SdkFieldGroup,
  FieldLabel as SdkFieldLabel,
  FieldLegend as SdkFieldLegend,
  FieldSet as SdkFieldSet,
} from "@ui-sdk/solid/field";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

// A Field ties one control to its label, description and errors (ids,
// aria-labelledby/-describedby, aria-invalid). Errors show after a submit
// attempt, or at once with `invalid`.

type Classed<T> = Omit<T, "class"> & { class?: string };

export type FieldProps = Classed<ComponentProps<typeof SdkField>> & {
  /**
   * vertical: label above the control (text inputs, selects, groups).
   * horizontal: control first, then FieldContent with label and description
   * (checkbox, switch).
   */
  orientation?: "vertical" | "horizontal";
};

export function Field(props: FieldProps) {
  const rest = omit(props, "class", "orientation");
  return (
    <SdkField
      {...rest}
      data-orientation={props.orientation ?? "vertical"}
      class={cn(
        "group/field flex w-full gap-1.5 data-[orientation=horizontal]:flex-row data-[orientation=horizontal]:items-start data-[orientation=horizontal]:gap-3 data-[orientation=vertical]:flex-col",
        props.class,
      )}
    />
  );
}

/** Label and description beside the control of a horizontal Field. */
export function FieldContent(props: ComponentProps<"div">) {
  const rest = omit(props, "class");
  return (
    <div
      data-slot="field-content"
      {...rest}
      class={cn("flex flex-1 flex-col gap-0.5", props.class)}
    />
  );
}

export function FieldLabel(props: Classed<ComponentProps<typeof SdkFieldLabel>>) {
  const rest = omit(props, "class");
  return (
    <SdkFieldLabel
      {...rest}
      class={cn(
        // The required mark has empty alt text: aria-required already says it.
        "w-fit text-sm font-medium text-text select-none data-disabled:opacity-50 data-required:after:ml-0.5 data-required:after:text-danger-text data-required:after:content-['*'_/_'']",
        props.class,
      )}
    />
  );
}

export function FieldDescription(props: Classed<ComponentProps<typeof SdkFieldDescription>>) {
  const rest = omit(props, "class");
  return (
    <SdkFieldDescription
      {...rest}
      class={cn("text-sm text-text-muted data-disabled:opacity-50", props.class)}
    />
  );
}

/**
 * Shows while the field is invalid. Without children it shows the browser's
 * message; `match="valueMissing"` etc. pick one problem, `match` alone an
 * error from your code.
 */
export function FieldError(props: Classed<ComponentProps<typeof SdkFieldError>>) {
  const rest = omit(props, "class");
  return <SdkFieldError {...rest} class={cn("text-sm text-danger-text", props.class)} />;
}

/** A native fieldset: `disabled` disables every control inside. */
export function FieldSet(props: Classed<ComponentProps<typeof SdkFieldSet>>) {
  const rest = omit(props, "class");
  return (
    <SdkFieldSet {...rest} class={cn("flex min-w-0 flex-col gap-3 border-0 p-0", props.class)} />
  );
}

export function FieldLegend(props: Classed<ComponentProps<typeof SdkFieldLegend>>) {
  const rest = omit(props, "class");
  return (
    <SdkFieldLegend
      {...rest}
      class={cn("mb-1 p-0 text-base font-semibold text-text data-disabled:opacity-50", props.class)}
    />
  );
}

/** Stacks fields; in a FieldSet, or on its own. */
export function FieldGroup(props: Classed<ComponentProps<typeof SdkFieldGroup>>) {
  const rest = omit(props, "class");
  return <SdkFieldGroup {...rest} class={cn("flex flex-col gap-5", props.class)} />;
}
