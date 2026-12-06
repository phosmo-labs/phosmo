import ChevronDown from "@lucide/solid/icons/chevron-down";
import type { ComponentProps, JSX } from "@solidjs/web";
import {
  AccordionHeader as SdkAccordionHeader,
  AccordionItem as SdkAccordionItem,
  AccordionPanel as SdkAccordionPanel,
  AccordionTrigger as SdkAccordionTrigger,
  Accordion as SdkAccordion,
} from "@ui-sdk/solid/accordion";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

import { panelMotion } from "./collapsible";

// A set of sections that open and close, like a seed page's sections on a
// phone. Accordion > AccordionItem (`value`) > AccordionHeader >
// AccordionTrigger, then AccordionPanel. One open at a time unless `multiple`.

export { createAccordionController } from "@ui-sdk/solid/accordion";

export type AccordionProps = Omit<ComponentProps<typeof SdkAccordion>, "class"> & {
  class?: string;
};

/** `value`/`defaultValue`/`onValueChange` (an array), `multiple`, `collapsible`. */
export function Accordion(props: AccordionProps) {
  const rest = omit(props, "class");
  return <SdkAccordion {...rest} class={cn("flex w-full flex-col", props.class)} />;
}

export type AccordionItemProps = Omit<ComponentProps<typeof SdkAccordionItem>, "class"> & {
  class?: string;
};

export function AccordionItem(props: AccordionItemProps) {
  const rest = omit(props, "class");
  return (
    <SdkAccordionItem {...rest} class={cn("border-b border-border last:border-b-0", props.class)} />
  );
}

export type AccordionHeaderProps = Omit<ComponentProps<typeof SdkAccordionHeader>, "class"> & {
  class?: string;
};

/** An h3 by default: pass `render` for the level that fits the page. */
export function AccordionHeader(props: AccordionHeaderProps) {
  const rest = omit(props, "class");
  return <SdkAccordionHeader {...rest} class={cn("flex", props.class)} />;
}

export type AccordionTriggerProps = Omit<
  ComponentProps<typeof SdkAccordionTrigger>,
  "class" | "children"
> & {
  class?: string;
  children?: JSX.Element;
};

/** The whole row: its text, then a chevron that turns as it opens. */
export function AccordionTrigger(props: AccordionTriggerProps) {
  const rest = omit(props, "class", "children");
  return (
    <SdkAccordionTrigger
      {...rest}
      class={cn(
        "flex min-h-12 flex-1 cursor-pointer items-center justify-between gap-4 rounded-md py-3 text-left text-sm font-medium transition-colors duration-fast not-data-disabled:hover:text-text-muted data-disabled:cursor-not-allowed data-disabled:opacity-50",
        props.class,
      )}
    >
      {props.children}
      <ChevronDown
        aria-hidden="true"
        class="size-4 shrink-0 text-text-muted transition-transform duration-normal ease-out in-data-open:rotate-180"
      />
    </SdkAccordionTrigger>
  );
}

export type AccordionPanelProps = Omit<
  ComponentProps<typeof SdkAccordionPanel>,
  "class" | "children"
> & {
  class?: string;
  children?: JSX.Element;
};

/** The padding sits on an inner box, so the animated height includes it. */
export function AccordionPanel(props: AccordionPanelProps) {
  const rest = omit(props, "class", "children");
  return (
    <SdkAccordionPanel {...rest} class={cn("h-(--accordion-panel-height)", panelMotion)}>
      <div class={cn("pb-4 text-sm text-text-muted", props.class)}>{props.children}</div>
    </SdkAccordionPanel>
  );
}
