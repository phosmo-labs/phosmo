import Coins from "@lucide/solid/icons/coins";
import Flag from "@lucide/solid/icons/flag";
import Hourglass from "@lucide/solid/icons/hourglass";
import Sparkles from "@lucide/solid/icons/sparkles";
import Timer from "@lucide/solid/icons/timer";
import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, For, Loading, onSettled, Show } from "solid-js";

import { PageMeta } from "~/components/app/page-meta";
import { Button } from "~/components/ui/button";
import { EmptyState } from "~/components/ui/empty-state";
import { Skeleton } from "~/components/ui/skeleton";
import {
  arrangeAuctions,
  type AuctionList,
  auctionLists,
  type AuctionOrder,
  isOpen,
} from "~/lib/auctions";
import { createSettledNow } from "~/lib/clock";
import { formatCount } from "~/lib/format";
import {
  allTokensHref,
  auctionLaunchHref,
  type AuctionToken,
  type EndedAuction,
} from "~/lib/token";
import { getEndedAuctions, getOpenAuctions } from "~/lib/tokens";

import { AuctionCard, AuctionCardSkeleton } from "./auction-card";
import { AuctionRows, AuctionTable } from "./auction-table";
import { EndedCard, EndedRows, EndedTable } from "./ended-auctions";
import { ListChips } from "./list-chips";
import { createAuctionParams } from "./list-params";
import { ViewSwitch } from "./token-filters";
import { cardGrid, CardSkeletons, RememberShown, shownBefore } from "./token-list";
import { TokenTableSkeleton } from "./token-table";
import { ListToolbar } from "./token-toolbar";

// The page of every open auction (routes/auctions.tsx), reached from the lane
// on Discover, whose cards it shows in a grid, or as a table. Its last chip
// lists the auctions of the last day that are over instead: they show how
// auctions go, and fill the page while none is open.
//
// An auction that ends while the page is open keeps its place and says
// "Launching", so nothing moves under the pointer; only the count beside the
// title goes down. It leaves with the next thing that redraws the list anyway:
// another order or view, or coming back to the tab.

const icons = {
  ending: Hourglass,
  opened: Sparkles,
  bids: Coins,
  ended: Flag,
} satisfies Record<AuctionList, typeof Coins>;

const chips = auctionLists.map((list) => ({ ...list, Icon: icons[list.value] }));

export function AuctionsPage() {
  const params = createAuctionParams();
  const over = createMemo(() => params.list() === "ended");
  const order = (): AuctionOrder => {
    const list = params.list();
    return list === "ended" ? "ending" : list;
  };
  // Only the list on screen asks the server.
  const auctions = createMemo(() => (over() ? [] : getOpenAuctions()));
  const ended = createMemo(() => (over() ? getEndedAuctions() : []));
  // Auctions that were over by then have left the page. 0 until the page has
  // settled: the first render has to match what the server sent.
  const [since, setSince] = createSignal(0);
  const dropEnded = () => setSince(Date.now());
  onSettled(() => {
    dropEnded();
    const onVisible = () => {
      if (document.visibilityState === "visible") dropEnded();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  });
  const listed = createMemo(() => arrangeAuctions(auctions(), order(), since()));
  const count = () => (over() ? ended() : listed()).length;
  const changeList = (list: AuctionList) => {
    dropEnded();
    params.changeList(list);
  };
  return (
    <main class="mx-auto flex w-full max-w-[83rem] flex-col gap-4 px-4 pt-7 pb-16 md:gap-5 md:px-6 md:pt-10">
      <PageMeta
        title={over() ? "Ended auctions" : "Open auctions"}
        description={
          over()
            ? "The auctions on Phosmo that ended in the last 24 hours: what each raised, and whether its token launched."
            : "Every token in its auction on Phosmo right now, with the time left, what was bid and by how many."
        }
      />
      <ListToolbar
        heading={
          <h1 class="flex items-baseline gap-2">
            <span class="text-xl font-semibold md:text-2xl">
              {over() ? "Ended auctions" : "Open auctions"}
            </span>
            <Loading on={over()} fallback={<Skeleton class="h-3 w-6 rounded-full" />}>
              <Show when={over()} fallback={<OpenCount tokens={listed()} />}>
                <Count count={ended().length}>
                  <span class="text-sm">
                    {" "}
                    in <span class="max-[23rem]:sr-only">the last </span>24h
                  </span>
                </Count>
              </Show>
            </Loading>
          </h1>
        }
        controls={
          <ViewSwitch
            view={params.view()}
            onChange={(view) => {
              dropEnded();
              params.changeView(view);
            }}
          />
        }
        chips={
          <ListChips
            label="Auctions to show"
            chips={chips}
            value={params.list()}
            onPick={changeList}
          />
        }
      />
      <Loading
        on={over()}
        fallback={<AuctionsSkeleton table={params.view() === "table"} list={shownKey(over())} />}
      >
        <Show
          when={count() > 0}
          fallback={
            <Show when={over()} fallback={<NoAuctions onEnded={() => changeList("ended")} />}>
              <NoneEnded />
            </Show>
          }
        >
          <Show
            when={over()}
            fallback={
              <OpenAuctions
                tokens={listed()}
                table={params.view() === "table"}
                order={order()}
                onOrder={changeList}
              />
            }
          >
            <EndedAuctions tokens={ended()} table={params.view() === "table"} />
          </Show>
        </Show>
        {/* On to what has launched, as Discover's list ends. */}
        <div class="mt-2 flex justify-center">
          <Button
            href={allTokensHref}
            variant="outline"
            class="h-9 text-sm max-md:h-11 max-md:w-full"
          >
            View all tokens
          </Button>
        </div>
        <RememberShown list={shownKey(over())} tokens={count()} />
        {/* Says what another chip did, without moving focus. */}
        <p role="status" class="sr-only">
          {inWords(count(), params.list())}
        </p>
      </Loading>
    </main>
  );
}

/** A list's name among those whose length is remembered (`RememberShown`). */
const shownKey = (over: boolean) => (over ? "ended auctions" : "auctions");

function OpenAuctions(props: {
  tokens: AuctionToken[];
  table: boolean;
  order: AuctionOrder;
  onOrder: (order: AuctionOrder) => void;
}) {
  return (
    <Show
      when={props.table}
      fallback={
        <ul class={cardGrid}>
          <For each={props.tokens} keyed={(token) => token.id}>
            {(token) => (
              <li class="min-w-0">
                <AuctionCard token={token()} />
              </li>
            )}
          </For>
        </ul>
      }
    >
      <div>
        <AuctionTable
          tokens={props.tokens}
          order={props.order}
          onOrder={props.onOrder}
          class="max-lg:hidden"
        />
        <AuctionRows tokens={props.tokens} order={props.order} class="lg:hidden" />
      </div>
    </Show>
  );
}

function EndedAuctions(props: { tokens: EndedAuction[]; table: boolean }) {
  return (
    <Show
      when={props.table}
      fallback={
        <ul class={cardGrid}>
          <For each={props.tokens} keyed={(token) => token.id}>
            {(token) => (
              <li class="min-w-0">
                <EndedCard token={token()} />
              </li>
            )}
          </For>
        </ul>
      }
    >
      <div>
        <EndedTable tokens={props.tokens} class="max-lg:hidden" />
        <EndedRows tokens={props.tokens} class="lg:hidden" />
      </div>
    </Show>
  );
}

const counted = (count: number) => (count === 1 ? "auction" : "auctions");

function inWords(count: number, list: AuctionList) {
  const sorted = auctionLists.find((option) => option.value === list)?.sorted;
  return `${formatCount(count)} ${counted(count)}, ${sorted}`;
}

/** The figure beside the title, and what goes with it. */
function Count(props: { count: number; children?: JSX.Element }) {
  return (
    <span class="text-[0.875rem] text-text-muted tabular-nums md:text-base">
      {formatCount(props.count)}
      <span class="sr-only"> {counted(props.count)}</span>
      {props.children}
    </span>
  );
}

/** How many still take bids: it goes down as they end. */
function OpenCount(props: { tokens: AuctionToken[] }) {
  const now = createSettledNow();
  return <Count count={props.tokens.filter((token) => isOpen(token, now())).length} />;
}

/** At the length the list had when it was last on screen, if it was. */
function AuctionsSkeleton(props: { table: boolean; list: string }) {
  return (
    <Show
      when={props.table}
      fallback={<CardSkeletons count={shownBefore(props.list)} Card={AuctionCardSkeleton} />}
    >
      <TokenTableSkeleton rows={shownBefore(props.list)} />
    </Show>
  );
}

function NoAuctions(props: { onEnded: () => void }) {
  return (
    <EmptyState
      icon={<Timer />}
      title="No auction is open right now"
      description="In an auction, a token is sold bit by bit before it starts trading, and the price follows demand. The next one will be here once it opens."
      class="min-h-58"
    >
      <Button variant="outline" size="sm" onClick={() => props.onEnded()}>
        See what just ended
      </Button>
      <Button href={auctionLaunchHref} variant="ghost" size="sm">
        How auctions work
      </Button>
    </EmptyState>
  );
}

function NoneEnded() {
  return (
    <EmptyState
      icon={<Flag />}
      title="No auction ended in the last 24 hours"
      description="Once one is over it stays here for a day, whether its token launched or not."
      class="min-h-58"
    />
  );
}
