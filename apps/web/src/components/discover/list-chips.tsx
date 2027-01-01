import type Flame from "@lucide/solid/icons/flame";
import { For, Show } from "solid-js";

import { Toggle, ToggleGroup, type ToggleProps } from "~/components/ui/toggle";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";
import { cn } from "~/lib/cn";

// The row of chips over a list, one of them pressed: Discover's lists, and the
// orders of the open auctions. On a wide screen they sit in one row after the
// heading, as tall as the view switch beside them; on a phone they scroll
// sideways under a fade.

type ListChip<T extends string> = {
  value: T;
  label: string;
  Icon: typeof Flame;
  /** What the label leaves open, on hover or focus. */
  tip?: string;
};

export function ListChips<T extends string>(props: {
  /** The group's name for screen readers. */
  label: string;
  chips: ListChip<T>[];
  value: T;
  onPick: (value: T) => void;
  /** The pressed chip was pressed again. It stays pressed. */
  onAgain?: () => void;
  /** Closer together on the narrowest phones, for a short row that then fits without scrolling. */
  snug?: boolean;
}) {
  return (
    // Scrolls under the fade on a phone; the padding keeps focus rings inside the scroller.
    // From 1024px it all fits, so no fade: Safari clips a mask to the row's
    // box (it lacks the mask's no-clip), which cut off a pressed chip's sink
    // and shadow once the padding goes.
    <ToggleGroup
      aria-label={props.label}
      value={[props.value]}
      // Pressing the pressed chip asks to clear the group.
      onValueChange={(value, details) => {
        if (value[0]) return props.onPick(value[0]);
        details.cancel();
        props.onAgain?.();
      }}
      class={cn(
        "-my-1 -mr-4 min-w-0 scroll-fade-x [scrollbar-width:none] flex-nowrap gap-1.5 overflow-x-auto py-1 pr-4 pl-0.5 lg:order-2 lg:mr-0 lg:ml-auto lg:overflow-visible lg:p-0 lg:[mask:none]",
        props.snug && "max-[24rem]:gap-1",
      )}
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
              class={cn(
                "h-7 shrink-0 gap-1.5 pl-2.5 text-sm lg:h-8 [&_svg]:size-3.5",
                props.snug && "max-[24rem]:gap-1 max-[24rem]:px-2 max-[23rem]:px-1.75",
              )}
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
