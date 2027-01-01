import ChevronLeft from "@lucide/solid/icons/chevron-left";
import ChevronRight from "@lucide/solid/icons/chevron-right";
import {
  Pagination as SdkPagination,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
} from "@ui-sdk/solid/pagination";
import { createMemo, For } from "solid-js";

import { cn } from "~/lib/cn";

import { buttonLook } from "./button";

// The pages of a long list, as links: they work before the page's script runs
// and without it, open in a new tab, and Back goes to the page before. The
// address says which page it is; `page` only follows it. A chevron stands on
// either side of the numbers, which have seven places at most, and five on a
// phone below 480px: the first page, the last and the one you are on. So the
// row never wraps, and it keeps its width from page to page. Chevrons, since an
// arrow to the left leads back to the last page (BackArrow), and no words,
// since the numbers say what the row is for and two words of different widths
// push them off the middle. At either end the one that leads nowhere stays in
// its place, turned off, so the others don't move.

export type PaginationProps = {
  page: number;
  pages: number;
  /** The link to a page. */
  href: (page: number) => string;
  /** A click on a link, for moving the focus to where the new page starts. */
  onClick?: (event: MouseEvent) => void;
  class?: string;
};

export function Pagination(props: PaginationProps) {
  const onClick = (event: MouseEvent) => props.onClick?.(event);
  const narrow = createMemo(() => fivePlaces(props.page, props.pages));
  return (
    <SdkPagination
      aria-label="Pages"
      page={props.page}
      pageCount={props.pages}
      getHref={(page) => props.href(page)}
      class={props.class}
    >
      <PaginationList class="flex items-center justify-center gap-1">
        {({ items }) => (
          <>
            <PaginationItem class={cn(place, "mr-2")}>
              <PaginationPrevious aria-label="Previous page" onClick={onClick} class={step}>
                <ChevronLeft aria-hidden="true" class={chevron} />
              </PaginationPrevious>
            </PaginationItem>
            <For each={withGaps(items, narrow())}>
              {(item) => (
                <PaginationItem
                  class={cn(
                    place,
                    !narrow().includes(item) && "max-[30rem]:hidden",
                    !items.includes(item) && "min-[30rem]:hidden",
                  )}
                >
                  {typeof item === "number" ? (
                    <PaginationLink
                      page={item}
                      aria-label={`Page ${item}`}
                      onClick={onClick}
                      class={number}
                    />
                  ) : (
                    <PaginationEllipsis class="flex justify-center text-text-muted md:w-9" />
                  )}
                </PaginationItem>
              )}
            </For>
            <PaginationItem class={cn(place, "ml-2")}>
              <PaginationNext aria-label="Next page" onClick={onClick} class={step}>
                <ChevronRight aria-hidden="true" class={chevron} />
              </PaginationNext>
            </PaginationItem>
          </>
        )}
      </PaginationList>
    </SdkPagination>
  );
}

type Place = number | "ellipsis-start" | "ellipsis-end";

/** The narrow row. ui-sdk's own `paginationRange` is only in its core package, which dev would load a second time. */
function fivePlaces(page: number, pages: number): Place[] {
  if (pages <= 5) return Array.from({ length: pages }, (_, index) => index + 1);
  if (page <= 3) return [1, 2, 3, "ellipsis-end", pages];
  if (page >= pages - 2) return [1, "ellipsis-start", pages - 2, pages - 1, pages];
  return [1, "ellipsis-start", page, "ellipsis-end", pages];
}

/** The wide row's places, and the gaps that only the narrow one has. */
function withGaps(wide: Place[], narrow: Place[]): Place[] {
  const missing = (gap: Place) => narrow.includes(gap) && !wide.includes(gap);
  const places = [...wide];
  if (missing("ellipsis-start")) places.splice(1, 0, "ellipsis-start");
  if (missing("ellipsis-end")) places.splice(-1, 0, "ellipsis-end");
  return places;
}

// A finger gets 44px, or a little less where the phone is too narrow for that.
const place = "max-md:w-11 max-md:min-w-0";
const step = cn(buttonLook("outline"), "size-9 px-0 max-md:h-11 max-md:w-full");
const chevron = "size-4.5 max-md:size-5 rtl:-scale-x-100";
// The page you are on has a button's edge, and a fill past the hover's, so it
// stays the clearest one while the pointer is on another.
const number = cn(
  buttonLook("ghost"),
  "h-9 min-w-9 px-2 text-text-muted tabular-nums data-current:bg-surface-active data-current:text-text data-current:edge-neutral data-current:not-unavailable:hover:bg-surface-active max-md:h-11 max-md:w-full max-md:min-w-0 max-md:px-0",
);
