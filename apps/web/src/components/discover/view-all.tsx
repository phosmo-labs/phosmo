import ChevronRight from "@lucide/solid/icons/chevron-right";

import { Button } from "~/components/ui/button";
import { cn } from "~/lib/cn";
import { paths } from "~/router";

// The link at the end of a heading that leads to the page with all of a kind:
// beside Discover's lane, and beside the auctions a search found.

export type ViewAllLink = {
  href: string;
  /** What they are: "open auctions". */
  of: string;
  /** Beside a search's finds, where "all" alone could mean those: names them on screen, a size smaller. */
  named?: boolean;
};

/** Every open auction (routes/auctions.tsx). */
export const allAuctions: ViewAllLink = { href: paths.auctions(), of: "open auctions" };

export function ViewAll(props: ViewAllLink) {
  return (
    <Button
      href={props.href}
      variant="link"
      size="sm"
      class={cn("shrink-0 gap-1", !props.named && "text-base")}
    >
      View all
      <span class={props.named ? undefined : "sr-only"}> {props.of}</span>
      <ChevronRight aria-hidden="true" class="-mr-1 size-4 rtl:-scale-x-100" />
    </Button>
  );
}
