import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";

import { sortOf } from "~/lib/token";

import type { ListParams } from "./list-params";
import { ChipCaption, LaunchMenu, SortMenu, TokenFilters, ViewSwitch } from "./token-filters";

// What stands above a list of tokens, on Discover and on the page of every
// token. One row on a wide screen: heading, chips, launch type, view. On a
// phone the heading shares a row with the launch type and the view (and the
// table's sort menu), and the chips go below. On touch, which can't hover for
// the chips' tips, a line under it all says what the pressed chip lists.

export function TokenToolbar(props: { heading: JSX.Element; list: ListParams }) {
  return (
    <div class="flex flex-col gap-2.5">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-2">
        {/* Wraps on the narrowest phones, where the table's controls need a row. */}
        <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 lg:contents">
          {props.heading}
          <div class="flex shrink-0 items-center gap-2 lg:order-3">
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
          </div>
        </div>
        <TokenFilters
          filter={props.list.filter()}
          onChange={(key, value) => props.list.change(key, value)}
          class="lg:order-2 lg:ml-auto"
        />
      </div>
      <ChipCaption filter={props.list.filter()} class="pointer-fine:hidden" />
    </div>
  );
}
