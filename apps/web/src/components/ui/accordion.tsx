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
// Rows split by lines, or with `variant="cards"`, each section a card. A row
// fills under the mouse and under a finger, like a Menu item.

export { createAccordionController } from "@ui-sdk/solid/accordion";

export type AccordionVariant = "lines" | "cards";

export type AccordionProps = Omit<ComponentProps<typeof SdkAccordion>, "class"> & {
  /** lines: rows split by a line. cards: each section a card of its own. */
  variant?: AccordionVariant;
  class?: string;
};

/** `value`/`defaultValue`/`onValueChange` (an array), `multiple`, `collapsible`. */
export function Accordion(props: AccordionProps) {
  const rest = omit(props, "class", "variant");
  return (
    <SdkAccordion
      {...rest}
      data-variant={props.variant ?? "lines"}
      class={cn("group/accordion flex w-full flex-col data-[variant=cards]:gap-2", props.class)}
    />
  );
}

export type AccordionItemProps = Omit<ComponentProps<typeof SdkAccordionItem>, "class"> & {
  class?: string;
};

export function AccordionItem(props: AccordionItemProps) {
  const rest = omit(props, "class");
  return (
    <SdkAccordionItem
      {...rest}
      class={cn(
        "border-b border-border group-data-[variant=cards]/accordion:overflow-hidden group-data-[variant=cards]/accordion:rounded-xl group-data-[variant=cards]/accordion:border group-data-[variant=cards]/accordion:bg-surface group-data-[variant=lines]/accordion:last:border-b-0",
        props.class,
      )}
    />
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

/**
 * The whole row: its text, then a chevron that turns as it opens. Between
 * lines the fill reaches past the text, which stays in line with the page;
 * in a card it spans the card's top.
 */
export function AccordionTrigger(props: AccordionTriggerProps) {
  const rest = omit(props, "class", "children");
  return (
    <SdkAccordionTrigger
      {...rest}
      class={cn(
        "flex min-h-12 min-w-0 flex-1 cursor-pointer items-center justify-between gap-4 py-3 text-left text-sm font-medium transition-colors duration-fast not-data-disabled:hover:bg-surface-hover not-data-disabled:active:bg-surface-active data-disabled:cursor-not-allowed data-disabled:opacity-50",
        "group-data-[variant=cards]/accordion:px-4 group-data-[variant=lines]/accordion:-mx-2 group-data-[variant=lines]/accordion:rounded-md group-data-[variant=lines]/accordion:px-2 group-data-[variant=cards]/accordion:focus-visible:-outline-offset-2",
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

/**
 * The padding sits on an inner box, so the animated height includes it. At the
 * top it keeps the text off the row's fill. Between lines the panel reaches
 * past the text on both sides, since it clips what is outside it: a focus ring,
 * or the fill of a button whose icon lines up with the text.
 */
export function AccordionPanel(props: AccordionPanelProps) {
  const rest = omit(props, "class", "children");
  return (
    <SdkAccordionPanel
      {...rest}
      class={cn(
        "h-(--accordion-panel-height) group-data-[variant=lines]/accordion:-mx-3",
        panelMotion,
      )}
    >
      <div
        class={cn(
          "px-3 pt-2 pb-4 text-sm text-text-muted group-data-[variant=cards]/accordion:px-4",
          props.class,
        )}
      >
        {props.children}
      </div>
    </SdkAccordionPanel>
  );
}
