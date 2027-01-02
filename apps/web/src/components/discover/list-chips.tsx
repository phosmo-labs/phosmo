import type Flame from "@lucide/solid/icons/flame";
import { createEffect, For, Show } from "solid-js";

import { Toggle, ToggleGroup, type ToggleProps } from "~/components/ui/toggle";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";

// The row of chips over a list, one of them pressed: Discover's lists, and
// those of the auctions page. On a wide screen they sit in one row after the
// heading, as tall as the view switch beside them; on a phone they scroll
// sideways under a fade, where the pressed one comes into view by itself.

type ListChip<T extends string> = {
  value: T;
  label: string;
  Icon: typeof Flame;
  /** What the label leaves open, on hover or focus. */
  tip?: string;
};

/** Scrolls a row sideways, and nothing else, until a chip in it is clear of the fades. */
function showWhole(row: HTMLElement, chip: Element) {
  const FADE = 24;
  const [outer, inner] = [row.getBoundingClientRect(), chip.getBoundingClientRect()];
  const before = inner.left - FADE - outer.left;
  const after = inner.right + FADE - outer.right;
  if (after > 0) row.scrollLeft += after;
  else if (before < 0) row.scrollLeft += before;
}

export function ListChips<T extends string>(props: {
  /** The group's name for screen readers. */
  label: string;
  chips: ListChip<T>[];
  value: T;
  onPick: (value: T) => void;
  /** The pressed chip was pressed again. It stays pressed. */
  onAgain?: () => void;
}) {
  let row: HTMLDivElement | undefined;
  createEffect(
    () => props.value,
    () => {
      const pressed = row?.querySelector("[aria-pressed=true]");
      if (row && pressed) showWhole(row, pressed);
    },
  );
  return (
    // Scrolls under the fade on a phone; the padding keeps focus rings inside the scroller.
    // From 1024px it all fits, so no fade: Safari clips a mask to the row's
    // box (it lacks the mask's no-clip), which cut off a pressed chip's sink
    // and shadow once the padding goes.
    <ToggleGroup
      ref={(el) => (row = el)}
      aria-label={props.label}
      value={[props.value]}
      // Pressing the pressed chip asks to clear the group.
      onValueChange={(value, details) => {
        if (value[0]) return props.onPick(value[0]);
        details.cancel();
        props.onAgain?.();
      }}
      class="-my-1 -mr-4 min-w-0 scroll-fade-x [scrollbar-width:none] flex-nowrap gap-1.5 overflow-x-auto py-1 pr-4 pl-0.5 lg:order-2 lg:mr-0 lg:ml-auto lg:overflow-visible lg:p-0 lg:[mask:none]"
    >
      <For each={props.chips}>
        {(chip) => {
          const { Icon } = chip;
          const toggle = (part?: ToggleProps) => (
            <Toggle
              {...part}
              value={chip.value}
              variant="chip"
              size="sm"
              class="h-7 shrink-0 gap-1.5 pl-2.5 text-sm lg:h-8 [&_svg]:size-3.5"
            >
              <Icon aria-hidden="true" />
              {chip.label}
            </Toggle>
          );
          return (
            <Show when={chip.tip} fallback={toggle()}>
              {(tip) => (
                <Tooltip>
                  <TooltipTrigger render={toggle} />
                  <TooltipContent>{tip()}</TooltipContent>
                </Tooltip>
              )}
            </Show>
          );
        }}
      </For>
    </ToggleGroup>
  );
}
