import FunnelX from "@lucide/solid/icons/funnel-x";
import SearchX from "@lucide/solid/icons/search-x";
import {
  createEffect,
  createMemo,
  For,
  isPending,
  Loading,
  Match,
  Repeat,
  Show,
  Switch,
} from "solid-js";

import { useOriginRef } from "~/components/app/link-origin";
import { Button } from "~/components/ui/button";
import { EmptyState } from "~/components/ui/empty-state";
import { formatCount } from "~/lib/format";
import {
  allTokensHref,
  launchHref,
  sortOf,
  STRONG_SCORE,
  type TokenChip,
  type TokenFilter,
  type TokenSort,
  type TokenView,
} from "~/lib/token";
import { getTokens, sortLabel } from "~/lib/tokens";

import { TokenCard, TokenCardSkeleton } from "./token-card";
import { TokenRows, TokenTable, TokenTableSkeleton } from "./token-table";

// Discover's tokens: a page of cards, three across on a wide screen, two on a
// tablet and one on a phone; or the table (a list on a phone). A new chip or
// search shows skeletons at the real size; a new sort keeps the rows and
// moves them when the new order lands, so focus stays on the header. The
// list ends in a link to every token. Each chip has its own empty state.

const grid = "grid gap-3 md:grid-cols-2 md:gap-6 min-[72rem]:grid-cols-3";

/** Two rows of a wide screen's cards. */
const CARD_SKELETONS = 6;

/**
 * The list on screen last, in this tab, and its length. Coming back to it
 * from a token draws as many skeletons: the router restores the scroll while
 * they show, and cuts it off where the page ends.
 */
let lastShown = { list: "", tokens: 0 };

type TokenListProps = {
  filter: TokenFilter;
  view: TokenView;
  /** An empty state's way out: another chip. */
  onChip: (chip: TokenChip) => void;
  /** An empty state's way out of a launch type. */
  onAllLaunches: () => void;
  /** Clears the chip, the launch type and the search. */
  onClear: () => void;
  /** A table header or the sort menu asks for another order. */
  onSort: (sort: TokenSort) => void;
};

export function TokenList(props: TokenListProps) {
  const page = createMemo(() => getTokens(props.filter));
  // What the list holds, not the view or the sort: switching views keeps
  // the list on screen, and a sort moves the rows it has.
  const listKey = createMemo(() =>
    JSON.stringify([props.filter.chip, props.filter.launch, props.filter.q]),
  );
  const sort = () => sortOf(props.filter);
  const count = () => (page().total === 1 ? "1 token" : `${formatCount(page().total)} tokens`);
  return (
    <Loading
      on={listKey()}
      fallback={
        <TokenListSkeleton
          table={props.view === "table"}
          tokens={lastShown.list === listKey() ? lastShown.tokens : undefined}
        />
      }
    >
      <Show
        when={page().total > 0}
        fallback={
          <NoTokens
            filter={props.filter}
            onChip={props.onChip}
            onAllLaunches={props.onAllLaunches}
            onClear={props.onClear}
          />
        }
      >
        <Switch>
          <Match when={props.view === "table"}>
            <div
              aria-busy={isPending(() => page()) ? "true" : undefined}
              class="transition-opacity aria-busy:opacity-70 aria-busy:delay-150"
            >
              <TokenTable
                tokens={page().tokens}
                sort={sort()}
                onSort={props.onSort}
                class="max-lg:hidden"
              />
              <TokenRows tokens={page().tokens} sort={sort()} class="lg:hidden" />
            </div>
          </Match>
          <Match when>
            <ul class={grid}>
              <For each={page().tokens} keyed={(token) => token.id}>
                {(token) => (
                  <li class="flex min-w-0">
                    <TokenCard token={token()} class="min-w-0 flex-1" />
                  </li>
                )}
              </For>
            </ul>
          </Match>
        </Switch>
        <div class="mt-6 flex justify-center max-md:mt-4">
          <Button
            href={allTokensHref}
            variant="outline"
            class="h-9 text-sm max-md:h-11 max-md:w-full"
          >
            View all tokens
          </Button>
        </div>
        <RememberShown list={listKey()} tokens={page().tokens.length} />
      </Show>
      {/* Says what a filter, search or sort found, without moving focus. */}
      <p role="status" class="sr-only">
        {props.view === "table"
          ? `${count()}, sorted by ${sortLabel(sort()).toLowerCase()}`
          : count()}
      </p>
    </Loading>
  );
}

// What each chip says when it has nothing, and where it points instead.
// Trending, New and Top list every token, so they are empty only when no
// token has launched yet: they point to launching one.
const noTokensYet = {
  title: "No tokens yet",
  description: "Tokens show up here as soon as they launch.",
  action: undefined,
};

const empties = {
  trending: noTokensYet,
  new: noTokensYet,
  top: noTokensYet,
  strong: {
    title: "No token has a strong score yet",
    description: `A token scoring ${STRONG_SCORE} or more shows up here.`,
    action: { label: "Show all tokens", chip: "trending" },
  },
  locked: {
    title: "No token has its founders locked",
    description: "A token shows up here once every founder's share is locked after launch.",
    action: { label: "Show all tokens", chip: "trending" },
  },
} satisfies Record<
  TokenChip,
  { title: string; description: string; action?: { label: string; chip: TokenChip } }
>;

/** What a chip's list says when it has no token of the picked launch type. */
const noLaunches = {
  instant: "No instant launches in this list",
  auction: "No auction launches in this list",
};

/** A filter or search that found nothing: what it shows, and the way out. */
export function NoTokens(props: {
  filter: TokenFilter;
  onChip: (chip: TokenChip) => void;
  onAllLaunches: () => void;
  onClear: () => void;
}) {
  const origin = useOriginRef();
  const empty = () => {
    const { chip, launch } = props.filter;
    if (launch === "all") return empties[chip];
    return {
      title: noLaunches[launch],
      description: "Tokens that launched the other way may be in it.",
      action: { label: "Show all launches", chip: undefined },
    };
  };
  return (
    <Show
      when={!props.filter.q}
      fallback={
        <EmptyState
          icon={<SearchX />}
          title="No tokens match"
          description="Try another search or chip, or clear the filters to see every token."
          class="min-h-58"
        >
          <Button variant="outline" size="sm" onClick={props.onClear}>
            Clear filters
          </Button>
        </EmptyState>
      }
    >
      <EmptyState
        icon={<FunnelX />}
        title={empty().title}
        description={empty().description}
        class="min-h-58"
      >
        <Show
          when={empty().action}
          fallback={
            <Button href={launchHref} ref={origin} variant="outline" size="sm">
              Launch a token
            </Button>
          }
        >
          {(action) => (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const { chip } = action();
                if (chip) props.onChip(chip);
                else props.onAllLaunches();
              }}
            >
              {action().label}
            </Button>
          )}
        </Show>
      </EmptyState>
    </Show>
  );
}

/** An effect, so it never runs on the server, whose requests share this module. */
function RememberShown(props: { list: string; tokens: number }) {
  createEffect(
    () => ({ list: props.list, tokens: props.tokens }),
    (shown) => {
      lastShown = shown;
    },
  );
  return null;
}

/** `tokens`: how many the list will have, when that is known. */
function TokenListSkeleton(props: { table?: boolean; tokens?: number }) {
  return (
    <>
      <Show when={!props.table} fallback={<TokenTableSkeleton rows={props.tokens} />}>
        <CardSkeletons count={props.tokens} />
      </Show>
      {/* The room "View all tokens" takes. */}
      <Show when={props.tokens}>
        <div class="mt-6 h-9 max-md:mt-4 max-md:h-11" />
      </Show>
    </>
  );
}

function CardSkeletons(props: { count?: number }) {
  return (
    <div aria-busy="true" class={grid}>
      <Repeat count={props.count ?? CARD_SKELETONS}>
        {(index) => (
          // A phone shows three; the rest would only push the footer away.
          <TokenCardSkeleton
            class={props.count === undefined && index > 2 ? "max-md:hidden" : undefined}
          />
        )}
      </Repeat>
    </div>
  );
}
