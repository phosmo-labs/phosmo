import { useLocation } from "@solidjs/router";
import { createMemo, For, isPending, Loading, Show } from "solid-js";

import { PageMeta } from "~/components/app/page-meta";
import { Pagination } from "~/components/ui/pagination";
import { Skeleton } from "~/components/ui/skeleton";
import { InfoTip } from "~/components/ui/tooltip";
import { formatCount } from "~/lib/format";
import { isPlainClick } from "~/lib/plain-click";
import { type AllTokensFilter, type AuctionToken, sortOf } from "~/lib/token";
import {
  allTokensUrl,
  allTokensView,
  defaultFilter,
  getAllTokens,
  queryForKnown,
  queryForPage,
  sortLabel,
} from "~/lib/tokens";

import { AuctionCard } from "./auction-card";
import { allTokensFilter, createListParams, type ListParams } from "./list-params";
import { cardGrid, NoTokens, RememberShown, TokenListSkeleton, TokenResults } from "./token-list";
import { TokenToolbar } from "./token-toolbar";
import { allAuctions, ViewAll } from "./view-all";

// The page of every token (routes/tokens.tsx): Discover's list without its end,
// a page at a time, and what a search finds. A search looks through the open
// auctions too and shows them first, since they are the ones that end. Tokens
// with a well-known one's name are hidden until someone asks for them, and a
// line says how many (docs/design/name-checks.md).

export function AllTokens() {
  const list = createListParams(allTokensFilter, allTokensView);
  const searching = () => list.filter().q !== "";
  let title: HTMLHeadingElement | undefined;
  return (
    <main class="mx-auto flex w-full max-w-[83rem] flex-col gap-4 px-4 pt-7 pb-16 md:gap-5 md:px-6 md:pt-10">
      <PageMeta
        title={searching() ? `${list.filter().q} - Search` : "All tokens"}
        previewTitle="All tokens"
        description="Every token launched on Phosmo, with its score, market cap, holders and founders."
      />
      <div class="flex flex-col gap-2.5">
        <TokenToolbar
          heading={
            <h1
              ref={(el) => (title = el)}
              tabindex="-1"
              class="flex items-baseline gap-2 outline-none"
            >
              <span class="text-xl font-semibold md:text-2xl">
                <Show when={!searching()} fallback="Results">
                  {/* Shorter on a phone, where the sort needs the row. */}
                  <span class="max-sm:hidden">All tokens</span>
                  <span class="sm:hidden">Tokens</span>
                </Show>
              </span>
              <Found filter={list.filter()} auctions={list.auctions()} />
            </h1>
          }
          list={list}
        />
        <Show when={!searching()}>
          <KnownLine filter={list.filter()} />
        </Show>
      </div>
      <Results
        list={list}
        // The new page starts at the top, and so does the keyboard.
        onPage={() => title?.focus({ preventScroll: true })}
      />
    </main>
  );
}

const auctionsIn = (page: { auctions: AuctionToken[] }, shown: boolean) =>
  shown ? page.auctions : [];

/** How many tokens match, beside the title. */
function Found(props: { filter: AllTokensFilter; auctions: boolean }) {
  const page = createMemo(() => getAllTokens(props.filter));
  const count = () => page().total + auctionsIn(page(), props.auctions).length;
  return (
    <Loading fallback={<Skeleton class="h-3 w-6 rounded-full" />}>
      <span class="text-[0.875rem] text-text-muted tabular-nums md:text-base">
        {formatCount(count())}
        <span class="sr-only"> {count() === 1 ? "token" : "tokens"}</span>
      </span>
    </Loading>
  );
}

/** "3 hidden · Show", and why, while the list has any. */
function KnownLine(props: { filter: AllTokensFilter }) {
  const location = useLocation();
  const page = createMemo(() => getAllTokens(props.filter));
  const shown = () => props.filter.showKnown;
  return (
    <Loading fallback={<Skeleton class="my-1 h-3 w-28 rounded-full" />}>
      <Show when={page().known > 0}>
        <div class="flex items-center gap-0.5 text-sm text-text-muted">
          <p>
            {formatCount(page().known)} {shown() ? "shown" : "hidden"}
            {" · "}
            <a
              href={allTokensUrl(location.search, queryForKnown(!shown()))}
              replace
              noscroll
              class="rounded-xs font-medium text-accent-text underline decoration-accent-text/40 decoration-[0.1em] underline-offset-[0.2em] hover:decoration-accent-text"
            >
              {shown() ? "Hide" : "Show"}
            </a>
          </p>
          <InfoTip label={shown() ? "Why they were hidden" : "Why they are hidden"} class="-my-0.5">
            They use the name or ticker of a well-known token, such as USDC. None of them is that
            token.
          </InfoTip>
        </div>
      </Show>
    </Loading>
  );
}

function Results(props: { list: ListParams<AllTokensFilter>; onPage: () => void }) {
  const location = useLocation();
  const filter = () => props.list.filter();
  const page = createMemo(() => getAllTokens(filter()));
  const auctions = () => auctionsIn(page(), props.list.auctions());
  // What the page holds, not the view or the sort, as on Discover.
  const listKey = createMemo(() => {
    const { chip, launch, q, page: number, showKnown } = filter();
    return JSON.stringify(["all", chip, launch, q, number, showKnown]);
  });
  const status = () => {
    const { total, pages, page: number } = page();
    const parts = [total === 1 ? "1 token" : `${formatCount(total)} tokens`];
    if (auctions().length > 0) parts.push(`${auctions().length} in an auction`);
    if (pages > 1) parts.push(`page ${number} of ${pages}`);
    if (props.list.view() === "table") {
      parts.push(`sorted by ${sortLabel(sortOf(filter())).toLowerCase()}`);
    }
    return parts.join(", ");
  };
  return (
    <Loading
      on={listKey()}
      fallback={<TokenListSkeleton table={props.list.view() === "table"} list={listKey()} />}
    >
      <Show when={auctions().length > 0}>
        <section class="mb-3 flex flex-col gap-3">
          <div class="flex items-baseline justify-between gap-4">
            <h2 class="text-base font-semibold">Open auctions</h2>
            <ViewAll {...allAuctions} named />
          </div>
          <ul class={cardGrid}>
            <For each={auctions()} keyed={(token) => token.id}>
              {(token) => (
                <li class="min-w-0">
                  <AuctionCard token={token()} />
                </li>
              )}
            </For>
          </ul>
        </section>
      </Show>
      <Show
        when={page().total > 0}
        fallback={
          <Show when={auctions().length === 0}>
            <NoTokens
              filter={filter()}
              onChip={(chip) => props.list.change("chip", chip)}
              onAllLaunches={() => props.list.change("launch", defaultFilter.launch)}
              onClear={props.list.clear}
            />
          </Show>
        }
      >
        <section class="flex flex-col gap-3">
          <Show when={auctions().length > 0}>
            <h2 class="text-base font-semibold">Launched</h2>
          </Show>
          <div>
            <TokenResults
              tokens={page().tokens}
              view={props.list.view()}
              sort={sortOf(filter())}
              onSort={props.list.changeSort}
              busy={isPending(() => page())}
            />
            <Show when={page().pages > 1}>
              <Pagination
                page={page().page}
                pages={page().pages}
                href={(number) => allTokensUrl(location.search, queryForPage(number))}
                onClick={(event) => {
                  if (isPlainClick(event)) props.onPage();
                }}
                class="mt-6 max-md:mt-4"
              />
            </Show>
          </div>
        </section>
        <RememberShown list={listKey()} tokens={page().tokens.length} />
      </Show>
      <p role="status" class="sr-only">
        {status()}
      </p>
    </Loading>
  );
}
