import type { JSX } from "@solidjs/web";
import { children, createUniqueId, Show } from "solid-js";

import {
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "~/components/ui/accordion";
import { Card } from "~/components/ui/card";
import { cn } from "~/lib/cn";

/** A card of the token page's left column: wider insets from the tablet up. */
export const sectionCard =
  "gap-4 rounded-2xl [--card-inset:--spacing(4)] md:[--card-inset:--spacing(6)] md:gap-5";

/** A card of the right column, which is narrower. */
export const sideCard = "rounded-2xl xl:[--card-inset:--spacing(5)]";

/**
 * The right column from 1024px: it stays in view under the header while the
 * left one scrolls, as tall as the screen allows, and scrolls by itself in a
 * short window. Its padding is room for the focus rings it would cut off.
 */
export const stickyColumn =
  "flex min-w-0 flex-col gap-4 lg:sticky lg:top-20 lg:-m-1 lg:max-h-[calc(100dvh-5rem)] lg:overflow-y-auto lg:p-1";

/** A section's title, whether it heads a card, a tab or a line of the accordion. */
export const sectionTitle = "text-base font-semibold md:text-lg";

/** Rows split by lines, in a card or an accordion. */
export const rows = "flex flex-col divide-y divide-border";

/** The small print at the end of a section. */
export const smallPrint = "text-xs text-text-muted";

type SectionCardProps = {
  title: string;
  /** At the right of the title: a count, a filter. */
  note?: JSX.Element;
  children: JSX.Element;
  /** Its id, when something on the page leads to it. */
  anchor?: string;
  class?: string;
};

/** One section of the page in a card, under its heading. */
export function SectionCard(props: SectionCardProps) {
  const id = createUniqueId();
  // Resolved once: `Show`'s check and the slot would each build it again.
  const note = children(() => props.note);
  return (
    <Card
      role="region"
      aria-labelledby={id}
      id={props.anchor}
      tabindex={props.anchor ? -1 : undefined}
      class={cn(sectionCard, props.anchor && "scroll-mt-18 md:scroll-mt-20", props.class)}
    >
      <div class="flex min-h-7 flex-wrap items-baseline justify-between gap-x-4 gap-y-2 px-(--card-inset)">
        <h2 id={id} class={sectionTitle}>
          {props.title}
        </h2>
        <Show when={note()}>
          <div class="text-sm text-text-muted">{note()}</div>
        </Show>
      </div>
      <div class="flex flex-col gap-4 px-(--card-inset)">{props.children}</div>
    </Card>
  );
}

type FoldedSectionProps = {
  value: string;
  title: string;
  /** The main thing, while the section is closed. */
  note: JSX.Element;
  children: JSX.Element;
};

/** The same section below 1024px: one line of an Accordion that opens into it. */
export function FoldedSection(props: FoldedSectionProps) {
  return (
    <AccordionItem value={props.value}>
      <AccordionHeader render={(part) => <h2 {...part} />}>
        <AccordionTrigger class={sectionTitle}>
          <span class="flex min-w-0 flex-1 items-baseline gap-4">
            <span class="shrink-0">{props.title}</span>{" "}
            <span class="flex min-w-0 flex-1 justify-end truncate text-sm font-normal text-text-muted">
              {props.note}
            </span>
          </span>
        </AccordionTrigger>
      </AccordionHeader>
      <AccordionPanel class="flex flex-col gap-4 pt-3 pb-6 text-text">
        {props.children}
      </AccordionPanel>
    </AccordionItem>
  );
}
