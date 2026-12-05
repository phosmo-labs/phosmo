import { Separator as SdkSeparator } from "@ui-sdk/solid/separator";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

export type SeparatorProps = {
  orientation?: "horizontal" | "vertical";
  /**
   * A line that is only visual, hidden from screen readers. Leave it off when
   * the line divides content that should be heard as separate groups.
   */
  decorative?: boolean;
  class?: string;
};

export function Separator(props: SeparatorProps) {
  const rest = omit(props, "class", "orientation");
  return (
    <SdkSeparator
      {...rest}
      orientation={props.orientation ?? "horizontal"}
      class={cn(
        "shrink-0 bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-px data-[orientation=vertical]:self-stretch",
        props.class,
      )}
    />
  );
}
