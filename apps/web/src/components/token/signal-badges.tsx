import { dynamic } from "@solidjs/web";
import { createMemo, For, Show } from "solid-js";

import { signalsOf } from "~/components/discover/token-card";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";
import { cn } from "~/lib/cn";
import type { Token } from "~/lib/token";

// The token's signals as round badges, stacked like the founders' faces: the
// first on top. Resting on one, or focusing it, fans them out and says what it
// means. On a phone and on touch they always stand apart: nothing hovers there
// to fan them out, and a finger needs the room to tap one. That is all they do: a jump to the score
// surprised, as nothing on a badge says it. A countdown has no badge here: the
// header names the kind of launch in words (`LaunchKind`).

/** How far a badge moves per place: over the 4px overlap, to a 6px gap. */
const STEP = 10;

export function SignalBadges(props: { token: Token; class?: string }) {
  const list = createMemo(() => signalsOf(props.token).filter((it) => it.key !== "countdown"));
  return (
    <Show when={list().length > 0}>
      <ul
        aria-label="Signals"
        class={cn("group/badges isolate flex shrink-0 -space-x-1", props.class)}
        // The room they fan out into is the list's own: nothing beside it
        // moves, and the pointer can't fall into a gap that folds them again.
        style={{ "padding-right": `${(list().length - 1) * STEP}px` }}
      >
        <For each={list()} keyed={(signal) => signal.key}>
          {(signal, i) => {
            const Icon = dynamic(() => signal().Icon);
            return (
              <li
                style={{ "--fan": `${i() * STEP}px`, "z-index": list().length - i() }}
                class="flex translate-x-(--fan) ease-out motion-safe:transition-[translate] motion-safe:duration-normal md:pointer-fine:translate-x-0 md:pointer-fine:group-hover/badges:translate-x-(--fan) md:pointer-fine:group-has-focus-visible/badges:translate-x-(--fan)"
              >
                <Tooltip type="description" toggleable>
                  <TooltipTrigger
                    render={(part) => (
                      <button
                        {...part}
                        type="button"
                        aria-label={signal().name.replace(/^./, (first) => first.toUpperCase())}
                        class={cn(
                          "flex size-7 cursor-help items-center justify-center rounded-full signal-disc",
                          signal().color,
                        )}
                      >
                        <Icon aria-hidden="true" class="size-3.5" />
                      </button>
                    )}
                  />
                  <TooltipContent
                    class={cn("max-w-50 border-current/40 signal-tip", signal().color)}
                  >
                    <span class="text-text">{signal().tip}</span>
                  </TooltipContent>
                </Tooltip>
              </li>
            );
          }}
        </For>
      </ul>
    </Show>
  );
}
