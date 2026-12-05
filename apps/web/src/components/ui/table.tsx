import type { ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

// Rows of data, like a seed's activity or the Portfolio. Plain HTML table
// parts: Table > TableCaption, TableHeader > TableRow > TableHead, TableBody >
// TableRow > TableCell, TableFooter. A wide table scrolls sideways on a phone
// rather than squeezing its columns.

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

export function TableHead(props: ComponentProps<"th"> & CellProps) {
  const rest = omit(props, "class", "numeric");
  return (
    <th
      data-slot="table-head"
      scope="col"
      {...rest}
      class={cn(
        "h-10 px-3 text-left align-middle text-xs font-medium whitespace-nowrap text-text-muted first:pl-0 last:pr-0",
        props.numeric && "text-right",
        props.class,
      )}
    />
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
