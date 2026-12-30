import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";

import { Button } from "~/components/ui/button";
import { cn } from "~/lib/cn";

// What the pages that explain Phosmo share (How it works, Fees): a list of
// terms with a line of text each, and a link inside a paragraph.

/** Named facts with a rule between them; its children are `Fact`s. */
export function Facts(props: { children: JSX.Element }) {
  return (
    <dl class="flex flex-col divide-y divide-border border-y border-border">{props.children}</dl>
  );
}

/** One of them: beside its name, or under it on a phone. */
export function Fact(props: { name: JSX.Element; children: JSX.Element }) {
  return (
    <div class="flex flex-col gap-1 py-3 sm:flex-row sm:gap-6">
      <dt class="font-medium sm:w-40 sm:shrink-0">{props.name}</dt>
      <dd class="text-text-muted">{props.children}</dd>
    </div>
  );
}

/** A link within a sentence, underlined at rest. */
export function TextLink(props: {
  href: string;
  class?: string;
  /** From inside a form or a dialog: what was open stays open beside it. */
  newTab?: boolean;
  children: JSX.Element;
}) {
  return (
    <Button
      href={props.href}
      variant="link"
      {...{ target: props.newTab ? "_blank" : undefined }}
      class={cn(
        "inline underline decoration-accent-text/40 decoration-[0.1em] underline-offset-[0.2em] not-unavailable:hover:decoration-accent-text",
        props.class,
      )}
    >
      {props.children}
      <Show when={props.newTab}>
        <span class="sr-only"> (opens in a new tab)</span>
      </Show>
    </Button>
  );
}
