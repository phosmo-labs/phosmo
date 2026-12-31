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
// address says which page it is; `page` only follows it. From 768px Previous
// and Next stand around the numbers, seven places at most, so the row keeps
// its width; a phone has the two as wide buttons with "Page 2 of 5" between
// them. At either end the one that leads nowhere stays in its place, turned
// off, so the others don't move.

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
              <PaginationPrevious onClick={onClick} class={step}>
                <ChevronLeft aria-hidden="true" class="-ml-1 size-4 rtl:-scale-x-100" />
                Previous
              </PaginationPrevious>
            </PaginationItem>
            <li class="shrink-0 px-1 text-sm text-text-muted tabular-nums md:hidden">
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
              <PaginationNext onClick={onClick} class={step}>
                Next
                <ChevronRight aria-hidden="true" class="-mr-1 size-4 rtl:-scale-x-100" />
              </PaginationNext>
            </PaginationItem>
          </>
        )}
      </PaginationList>
    </SdkPagination>
  );
}

const stepItem = "max-md:flex-1 md:first:mr-2 md:last:ml-2";
const step = cn(buttonLook("outline"), "h-9 gap-1.5 text-sm max-md:h-11 max-md:w-full");
// The page you are on has a button's edge, and a fill past the hover's, so it
// stays the clearest one while the pointer is on another.
const number = cn(
  buttonLook("ghost"),
  "h-9 min-w-9 px-2 text-sm text-text-muted tabular-nums data-current:bg-surface-active data-current:text-text data-current:edge-neutral data-current:not-unavailable:hover:bg-surface-active",
);
