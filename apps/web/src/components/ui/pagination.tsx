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
import { For } from "solid-js";

import { cn } from "~/lib/cn";

import { buttonLook } from "./button";

// The pages of a long list, as links: they work before the page's script runs
// and without it, open in a new tab, and Back goes to the page before. The
// address says which page it is; `page` only follows it. From 768px a chevron
// stands on either side of the numbers, seven places at most, so the row keeps
// its width; a phone has the two as wide buttons with "Page 2 of 5" between
// them. Chevrons, since an arrow to the left leads back to the last page
// (BackArrow), and no words, since the numbers say what the row is for and two
// words of different widths push them off the middle. At either end the one
// that leads nowhere stays in its place, turned off, so the others don't move.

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
  return (
    <SdkPagination
      aria-label="Pages"
      page={props.page}
      pageCount={props.pages}
      getHref={(page) => props.href(page)}
      class={props.class}
    >
      <PaginationList class="flex items-center justify-center gap-3 md:gap-1">
        {({ items }) => (
          <>
            <PaginationItem class={stepItem}>
              <PaginationPrevious aria-label="Previous page" onClick={onClick} class={step}>
                <ChevronLeft aria-hidden="true" class={chevron} />
              </PaginationPrevious>
            </PaginationItem>
            <li class="shrink-0 px-1 text-base text-text-muted tabular-nums md:hidden">
              Page {props.page} of {props.pages}
            </li>
            <For each={items}>
              {(item) => (
                <PaginationItem class="max-md:hidden">
                  {typeof item === "number" ? (
                    <PaginationLink
                      page={item}
                      aria-label={`Page ${item}`}
                      onClick={onClick}
                      class={number}
                    />
                  ) : (
                    <PaginationEllipsis class="flex w-9 justify-center text-text-muted" />
                  )}
                </PaginationItem>
              )}
            </For>
            <PaginationItem class={stepItem}>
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

const stepItem = "max-md:flex-1 md:first:mr-2 md:last:ml-2";
const step = cn(buttonLook("outline"), "size-9 px-0 max-md:h-11 max-md:w-full");
const chevron = "size-4.5 max-md:size-5 rtl:-scale-x-100";
// The page you are on has a button's edge, and a fill past the hover's, so it
// stays the clearest one while the pointer is on another.
const number = cn(
  buttonLook("ghost"),
  "h-9 min-w-9 px-2 text-text-muted tabular-nums data-current:bg-surface-active data-current:text-text data-current:edge-neutral data-current:not-unavailable:hover:bg-surface-active",
);
