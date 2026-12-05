import LoaderCircle from "@lucide/solid/icons/loader-circle";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

export type SpinnerProps = {
  /** What screen readers hear. Ignored when `aria-hidden` is set. */
  label?: string;
  "aria-hidden"?: "true" | "false";
  class?: string;
};

export function Spinner(props: SpinnerProps) {
  const rest = omit(props, "class", "label");
  const hidden = () => props["aria-hidden"] === "true";
  return (
    <LoaderCircle
      role={hidden() ? undefined : "status"}
      aria-label={hidden() ? undefined : (props.label ?? "Loading")}
      data-slot="spinner"
      {...rest}
      class={cn("size-4 shrink-0 animate-spin", props.class)}
    />
  );
}
