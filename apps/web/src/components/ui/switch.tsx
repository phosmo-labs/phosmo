import type { ComponentProps } from "@solidjs/web";
import { Switch as SdkSwitch, SwitchThumb as SdkSwitchThumb } from "@ui-sdk/solid/switch";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

export type SwitchProps = Omit<ComponentProps<typeof SdkSwitch>, "class" | "children"> & {
  class?: string;
};

/**
 * On or off, taking effect at once (a setting). For a choice submitted with a
 * form, use a Checkbox. Name it with a FieldLabel in a horizontal Field.
 */
export function Switch(props: SwitchProps) {
  const rest = omit(props, "class");
  return (
    <SdkSwitch
      {...rest}
      class={cn(
        // after: widens the touch target without moving the layout.
        "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors duration-fast ease-out group-data-[orientation=horizontal]/field:mt-px after:absolute after:-inset-x-1 after:-inset-y-2 data-checked:bg-accent data-disabled:cursor-not-allowed data-disabled:opacity-50 data-invalid:outline-2 data-invalid:outline-danger data-unchecked:bg-border-strong",
        props.class,
      )}
    >
      <SdkSwitchThumb class="size-4 rounded-full bg-accent-fg shadow-xs transition-transform duration-fast ease-out data-checked:translate-x-4" />
    </SdkSwitch>
  );
}
