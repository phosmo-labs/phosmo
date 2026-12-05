import type { ComponentProps } from "@solidjs/web";
import { Label as SdkLabel } from "@ui-sdk/solid/label";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

export type LabelProps = Omit<ComponentProps<typeof SdkLabel>, "class"> & { class?: string };

/**
 * A control and its text in one label, like a checkbox or a radio without a
 * description: `<Label><Checkbox /> Presales ending soon</Label>`. A press
 * anywhere on it reaches the control. Inside a Field, use FieldLabel.
 */
export function Label(props: LabelProps) {
  const rest = omit(props, "class");
  return (
    <SdkLabel
      {...rest}
      class={cn(
        "inline-flex w-fit cursor-pointer items-center gap-2 text-sm text-text select-none has-data-disabled:cursor-not-allowed has-data-disabled:text-text-disabled",
        props.class,
      )}
    />
  );
}
