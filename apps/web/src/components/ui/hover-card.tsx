import type { ComponentProps } from "@solidjs/web";
import {
  HoverCardContent as SdkHoverCardContent,
  HoverCardTrigger as SdkHoverCardTrigger,
  HoverCard as SdkHoverCard,
} from "@ui-sdk/solid/hover-card";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

import { floating, floatingMotion } from "./popup";

// A short preview on hover or keyboard focus: a line that says what
// something is, and a link to the page that explains it. The trigger is
// usually a link, which a tap or a click follows; where a click on it should
// do nothing (a card's score, like the signal icons beside it), it is a
// button. Touch never opens the card, so everything in it must be reachable
// elsewhere. HoverCard > HoverCardTrigger + HoverCardContent. A tip on a
// button that needs no link is a Tooltip; content that opens on a press is
// a Popover.
// The content renders in place (a <div>) while closed, so the card never
// goes inside a <p>: the browser would close the <p> early and hydration
// would fail.

export type HoverCardProps = ComponentProps<typeof SdkHoverCard>;

/** Opens after the same delay as a Tooltip. */
export function HoverCard(props: HoverCardProps) {
  return <SdkHoverCard delay={400} {...props} />;
}

/** A link (`href`) by default; `render` puts it on another element, like a button. */
export const HoverCardTrigger = SdkHoverCardTrigger;

export type HoverCardContentProps = Omit<ComponentProps<typeof SdkHoverCardContent>, "class"> & {
  class?: string;
};

export function HoverCardContent(props: HoverCardContentProps) {
  const rest = omit(props, "class", "sideOffset");
  return (
    <SdkHoverCardContent
      {...rest}
      sideOffset={props.sideOffset ?? 6}
      class={cn(
        floating,
        floatingMotion,
        "flex w-64 max-w-[calc(100vw-2rem)] flex-col gap-1.5 rounded-xl px-3.5 py-3 text-sm",
        props.class,
      )}
    />
  );
}
