import ArrowDown from "@lucide/solid/icons/arrow-down";
import ArrowDownUp from "@lucide/solid/icons/arrow-down-up";
import ArrowUp from "@lucide/solid/icons/arrow-up";
import type { ComponentProps, JSX } from "@solidjs/web";
import { Match, omit, Show, Switch } from "solid-js";

import { cn } from "~/lib/cn";

import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

// Rows of data, like a seed's activity or the Portfolio. Plain HTML table
// parts: Table > TableCaption, TableHeader > TableRow > TableHead, TableBody >
// TableRow > TableCell, TableFooter. A wide table scrolls sideways on a phone
// rather than squeezing its columns.
//
// A sortable column's header is a button (`onSort`), and the sorted one says
// which way in `aria-sort`. Move the rows in place on a sort (a keyed <For>),
// so focus stays on the header. The button keeps the column's name, so a
// screen reader hears "Market cap, button, Sortable" and the header's sort;
// the arrow is decoration. A terse sortable header can carry a `tip` that says
// what it means, on hover and keyboard focus.

export function Table(props: ComponentProps<"table">) {
  const rest = omit(props, "class");
  return (
    <div data-slot="table-container" class="relative w-full overflow-x-auto">
      <table data-slot="table" {...rest} class={cn("w-full caption-bottom text-sm", props.class)} />
    </div>
  );
}

export function TableHeader(props: ComponentProps<"thead">) {
  const rest = omit(props, "class");
  return <thead data-slot="table-header" {...rest} class={cn("[&_tr]:border-b", props.class)} />;
}

export function TableBody(props: ComponentProps<"tbody">) {
  const rest = omit(props, "class");
  return (
    <tbody data-slot="table-body" {...rest} class={cn("[&_tr:last-child]:border-0", props.class)} />
  );
}

export function TableFooter(props: ComponentProps<"tfoot">) {
  const rest = omit(props, "class");
  return (
    <tfoot
      data-slot="table-footer"
      {...rest}
      class={cn("border-t border-border font-medium [&>tr]:last:border-b-0", props.class)}
    />
  );
}

export function TableRow(props: ComponentProps<"tr">) {
  const rest = omit(props, "class");
  return <tr data-slot="table-row" {...rest} class={cn("border-b border-border", props.class)} />;
}

type CellProps = {
  /** Right-aligned, so digits line up: amounts, prices, counts. */
  numeric?: boolean;
};

export type TableSort = "ascending" | "descending";

type HeadProps = ComponentProps<"th"> &
  CellProps & {
    /** Makes the column sortable: its name becomes a button that asks for the sort. */
    onSort?: () => void;
    /** Set on the column the table is sorted by, and only there. */
    sort?: TableSort;
    /** What a sortable header's name means, like "New holders in the last 24 hours". */
    tip?: string;
  };

export function TableHead(props: HeadProps) {
  const rest = omit(props, "class", "numeric", "onSort", "sort", "tip", "children");
  return (
    <th
      data-slot="table-head"
      scope="col"
      aria-sort={props.sort}
      {...rest}
      class={cn(
        "h-10 px-3 text-left align-middle text-xs font-medium whitespace-nowrap text-text-muted first:pl-0 last:pr-0",
        props.numeric && "text-right",
        props.sort && "text-text",
        props.class,
      )}
    >
      <Show when={props.onSort} fallback={props.children}>
        {(onSort) => {
          // A numeric column's arrow goes before its name, so the name stays
          // flush right over the figures.
          const button = (part: JSX.ButtonHTMLAttributes<HTMLButtonElement>) => (
            <button
              {...part}
              type="button"
              class={cn(
                "group/sort relative -mx-1 inline-flex min-h-6 items-center gap-1 rounded-xs px-1 align-middle transition-colors hover:text-text",
                props.numeric && "flex-row-reverse",
              )}
            >
              <span>{props.children}</span>
              <SortArrow sort={props.sort} numeric={props.numeric} />
            </button>
          );
          return (
            <Show
              when={props.tip}
              fallback={button({ "aria-description": "Sortable", onClick: () => onSort()() })}
            >
              {(tip) => (
                // The tip becomes the description, which outranks
                // aria-description, so it says "sortable" itself.
                <Tooltip type="description">
                  <TooltipTrigger onClick={() => onSort()()} render={button} />
                  <TooltipContent>
                    {tip()}
                    <span class="sr-only">, sortable</span>
                  </TooltipContent>
                </Tooltip>
              )}
            </Show>
          );
        }}
      </Show>
    </th>
  );
}

/**
 * Down for descending, up for ascending; unsorted, a faint two-way arrow on
 * hover or focus. That one sits outside the button's flow, beside the name,
 * so only the sorted column makes room for an arrow and the rest stay as
 * narrow as their names.
 */
function SortArrow(props: { sort?: TableSort; numeric?: boolean }) {
  return (
    <Switch
      fallback={
        <ArrowDownUp
          aria-hidden="true"
          class={cn(
            "pointer-events-none absolute top-1/2 size-3 -translate-y-1/2 opacity-0 transition-opacity group-hover/sort:opacity-60 group-focus-visible/sort:opacity-60",
            props.numeric ? "right-full" : "left-full",
          )}
        />
      }
    >
      <Match when={props.sort === "descending"}>
        <ArrowDown aria-hidden="true" class="size-3 shrink-0" />
      </Match>
      <Match when={props.sort === "ascending"}>
        <ArrowUp aria-hidden="true" class="size-3 shrink-0" />
      </Match>
    </Switch>
  );
}

export function TableCell(props: ComponentProps<"td"> & CellProps) {
  const rest = omit(props, "class", "numeric");
  return (
    <td
      data-slot="table-cell"
      {...rest}
      class={cn(
        "h-12 px-3 align-middle whitespace-nowrap first:pl-0 last:pr-0",
        props.numeric && "text-right tabular-nums",
        props.class,
      )}
    />
  );
}

export function TableCaption(props: ComponentProps<"caption">) {
  const rest = omit(props, "class");
  return (
    <caption
      data-slot="table-caption"
      {...rest}
      class={cn("mt-3 text-sm text-text-muted", props.class)}
    />
  );
}
