import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";

import { sortOf } from "~/lib/token";

import type { ListParams } from "./list-params";
import { ChipCaption, LaunchMenu, SortMenu, TokenFilters, ViewSwitch } from "./token-filters";

/**
 * What stands above a list. One row on a wide screen: heading, chips, the
 * controls. On a phone the heading shares a row with the controls, and the
 * chips (`ListChips`) go below.
 */
export function ListToolbar(props: {
  heading: JSX.Element;
  chips: JSX.Element;
  /** The view switch, last, and what goes before it. */
  controls: JSX.Element;
}) {
  return (
    <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-2">
      {/* Wraps on the narrowest phones, where the table's controls need a row. */}
      <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 lg:contents">
        {props.heading}
        <div class="flex shrink-0 items-center gap-2 lg:order-3">{props.controls}</div>
      </div>
      {props.chips}
    </div>
  );
}

/**
 * Above a list of tokens, on Discover and on the page of every token: the
 * controls are the launch type and the view, and on a phone the table's sort
 * menu. On touch, which can't hover for the chips' tips, a line under it all
 * says what the pressed chip lists.
 */
export function TokenToolbar(props: { heading: JSX.Element; list: ListParams }) {
  return (
    <div class="flex flex-col gap-2.5">
      <ListToolbar
        heading={props.heading}
        controls={
          <>
            <Show when={props.list.view() === "table"}>
              <SortMenu
                sort={sortOf(props.list.filter())}
                onChange={(sort) => props.list.changeSort(sort)}
                class="lg:hidden"
              />
            </Show>
            <Show when={props.list.auctions()}>
              <LaunchMenu
                launch={props.list.filter().launch}
                onChange={(launch) => props.list.change("launch", launch)}
                compact={props.list.view() === "table"}
              />
            </Show>
            <ViewSwitch view={props.list.view()} onChange={(view) => props.list.changeView(view)} />
          </>
        }
        chips={
          <TokenFilters
            filter={props.list.filter()}
            onChange={(key, value) => props.list.change(key, value)}
          />
        }
      />
      <ChipCaption filter={props.list.filter()} class="pointer-fine:hidden" />
    </div>
  );
}
