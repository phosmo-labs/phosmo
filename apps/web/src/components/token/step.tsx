import Check from "@lucide/solid/icons/check";
import X from "@lucide/solid/icons/x";
import type { JSX } from "@solidjs/web";
import { Match, Switch } from "solid-js";

import { cn } from "~/lib/cn";

// The stages of a countdown in a row, stacked on a phone: what bidders do, what
// the launch does, what follows.

/** The list they stand in. */
export const steps = "grid max-md:divide-y max-md:divide-border md:mt-1 md:grid-cols-3 md:gap-4";

type StepLook = "current" | "ahead" | "done" | "failed";

const lines = {
  current: "md:border-accent",
  ahead: "md:border-border",
  done: "md:border-border-strong",
  failed: "md:border-danger",
} satisfies Record<StepLook, string>;

const marks = {
  current: "bg-accent text-accent-fg",
  ahead: "text-text-muted inset-ring inset-ring-border-strong",
  done: "bg-surface-2 text-text-muted",
  failed: "bg-danger-subtle text-danger-text",
} satisfies Record<StepLook, string>;

/** One stage; the current one carries the accent, and one that is over says how it went. */
export function Step(props: {
  number: number;
  title: JSX.Element;
  tip?: JSX.Element;
  current?: boolean;
  /** How it went, once that is settled: a check mark or a cross in the number's place. */
  outcome?: "done" | "failed";
  children: JSX.Element;
}) {
  const look = (): StepLook => props.outcome ?? (props.current ? "current" : "ahead");
  return (
    <li
      aria-current={props.current ? "step" : undefined}
      class={cn(
        "flex flex-col gap-1.5 max-md:py-3 max-md:first:pt-0 max-md:last:pb-0 md:border-t-2 md:pt-3.5",
        lines[look()],
      )}
    >
      <div class="flex items-center gap-2 font-medium">
        <span
          aria-hidden="true"
          class={cn(
            "flex size-5 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
            marks[look()],
          )}
        >
          <Switch fallback={props.number}>
            <Match when={props.outcome === "done"}>
              <Check class="size-3" />
            </Match>
            <Match when={props.outcome === "failed"}>
              <X class="size-3" />
            </Match>
          </Switch>
        </span>
        <h3>{props.title}</h3>
        {props.tip}
      </div>
      <p class="text-text-muted max-md:pl-7">{props.children}</p>
    </li>
  );
}
