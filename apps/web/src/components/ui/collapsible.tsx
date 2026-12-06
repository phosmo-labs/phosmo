import type { ComponentProps } from "@solidjs/web";
import {
  CollapsiblePanel as SdkCollapsiblePanel,
  CollapsibleTrigger as SdkCollapsibleTrigger,
  Collapsible as SdkCollapsible,
} from "@ui-sdk/solid/collapsible";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

import { asButton, type TriggerStyle } from "./popup";

// One panel that shows and hides, like a seed page's "and N more" founders.
// Collapsible > CollapsibleTrigger + CollapsiblePanel. For a set of panels
// where opening one may close another, use Accordion.

export { createCollapsibleController } from "@ui-sdk/solid/collapsible";

export const Collapsible = SdkCollapsible;

export type CollapsibleTriggerProps = Omit<ComponentProps<typeof SdkCollapsibleTrigger>, "class"> &
  TriggerStyle & { class?: string };

/** A Button (outline by default); `render` puts the trigger on another element. */
export function CollapsibleTrigger(props: CollapsibleTriggerProps) {
  const rest = omit(props, "variant", "size", "render");
  return <SdkCollapsibleTrigger {...rest} render={props.render ?? asButton(props)} />;
}

// The height ui-sdk measures, animated to and from 0; reduced motion turns it off.
export const panelMotion =
  "overflow-hidden transition-[height] duration-normal ease-out data-ending-style:h-0 data-starting-style:h-0";

export type CollapsiblePanelProps = Omit<ComponentProps<typeof SdkCollapsiblePanel>, "class"> & {
  class?: string;
};

export function CollapsiblePanel(props: CollapsiblePanelProps) {
  const rest = omit(props, "class");
  return (
    <SdkCollapsiblePanel
      {...rest}
      class={cn("h-(--collapsible-panel-height)", panelMotion, props.class)}
    />
  );
}
