import Coins from "@lucide/solid/icons/coins";
import Hourglass from "@lucide/solid/icons/hourglass";
import Sparkles from "@lucide/solid/icons/sparkles";
import Timer from "@lucide/solid/icons/timer";
import { Meta, Title } from "@solidjs/meta";
import { createMemo, createSignal, For, Loading, onSettled, Show } from "solid-js";

import { Button } from "~/components/ui/button";
import { EmptyState } from "~/components/ui/empty-state";
import { Skeleton } from "~/components/ui/skeleton";
import { arrangeAuctions, type AuctionOrder, auctionOrders, isOpen } from "~/lib/auctions";
import { createSettledNow } from "~/lib/clock";
import { formatCount } from "~/lib/format";
import { allTokensHref, auctionLaunchHref, type AuctionToken } from "~/lib/token";
import { getOpenAuctions } from "~/lib/tokens";

import { AuctionCard, AuctionCardSkeleton } from "./auction-card";
import { AuctionRows, AuctionTable } from "./auction-table";
import { ListChips } from "./list-chips";
import { createAuctionParams } from "./list-params";
import { ViewSwitch } from "./token-filters";
import { cardGrid, CardSkeletons, RememberShown, shownBefore } from "./token-list";
import { TokenTableSkeleton } from "./token-table";
import { ListToolbar } from "./token-toolbar";

// The page of every open auction (routes/auctions.tsx), reached from the lane
// on Discover, whose cards it shows in a grid, or as a table.
//
// An auction that ends while the page is open keeps its place and says
// "Launching", so nothing moves under the pointer; only the count beside the
// title goes down. It leaves with the next thing that redraws the list anyway:
// another order or view, or coming back to the tab.

const orderIcons = {
  ending: Hourglass,
  opened: Sparkles,
  bids: Coins,
} satisfies Record<AuctionOrder, typeof Coins>;

const orderChips = auctionOrders.map((order) => ({ ...order, Icon: orderIcons[order.value] }));

/** The list's name among those whose length is remembered (`RememberShown`). */
const LIST = "auctions";

export function AuctionsPage() {
  const list = createAuctionParams();
  const auctions = createMemo(() => getOpenAuctions());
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
  const listed = createMemo(() => arrangeAuctions(auctions(), list.order(), since()));
  const changeOrder = (order: AuctionOrder) => {
    dropEnded();
    list.changeOrder(order);
  };
  return (
    <main class="mx-auto flex w-full max-w-[83rem] flex-col gap-4 px-4 pt-7 pb-16 md:gap-5 md:px-6 md:pt-10">
      <Title>Open auctions - Phosmo</Title>
      <Meta
        name="description"
        content="Every token in its auction on Phosmo right now, with the time left, what was bid and by how many."
      />
      <ListToolbar
        heading={
          <h1 class="flex items-baseline gap-2">
            <span class="text-xl font-semibold md:text-2xl">Open auctions</span>
            <Loading fallback={<Skeleton class="h-3 w-6 rounded-full" />}>
              <OpenCount tokens={listed()} />
            </Loading>
          </h1>
        }
        controls={
          <ViewSwitch
            view={list.view()}
            onChange={(view) => {
              dropEnded();
              list.changeView(view);
            }}
          />
        }
        chips={
          <ListChips
            label="Order"
            chips={orderChips}
            value={list.order()}
            onPick={changeOrder}
            snug
          />
        }
      />
      <Loading fallback={<AuctionsSkeleton table={list.view() === "table"} />}>
        <Show when={listed().length > 0} fallback={<NoAuctions />}>
          <Show
            when={list.view() === "table"}
            fallback={
              <ul class={cardGrid}>
                <For each={listed()} keyed={(token) => token.id}>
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
                tokens={listed()}
                order={list.order()}
                onOrder={changeOrder}
                class="max-lg:hidden"
              />
              <AuctionRows tokens={listed()} order={list.order()} class="lg:hidden" />
            </div>
          </Show>
        </Show>
        <RememberShown list={LIST} tokens={listed().length} />
        {/* Says what another order did, without moving focus. */}
        <p role="status" class="sr-only">
          {inWords(listed().length, list.order())}
        </p>
      </Loading>
    </main>
  );
}

const counted = (count: number) => (count === 1 ? "auction" : "auctions");

function inWords(count: number, order: AuctionOrder) {
  const sorted = auctionOrders.find((option) => option.value === order)?.sorted;
  return `${formatCount(count)} ${counted(count)}, ${sorted}`;
}

/** How many still take bids: it goes down as they end. */
function OpenCount(props: { tokens: AuctionToken[] }) {
  const now = createSettledNow();
  const open = createMemo(() => props.tokens.filter((token) => isOpen(token, now())).length);
  return (
    <span class="text-[0.875rem] text-text-muted tabular-nums md:text-base">
      {formatCount(open())}
      <span class="sr-only"> {counted(open())}</span>
    </span>
  );
}

/** At the length the list had when it was last on screen, if it was. */
function AuctionsSkeleton(props: { table: boolean }) {
  return (
    <Show
      when={props.table}
      fallback={<CardSkeletons count={shownBefore(LIST)} Card={AuctionCardSkeleton} />}
    >
      <TokenTableSkeleton rows={shownBefore(LIST)} />
    </Show>
  );
}

function NoAuctions() {
  return (
    <EmptyState
      icon={<Timer />}
      title="No auction is open right now"
      description="In an auction, a token is sold bit by bit before it starts trading, and the price follows demand. The next one will be here once it opens."
      class="min-h-58"
    >
      <Button href={allTokensHref} variant="outline" size="sm">
        View all tokens
      </Button>
      <Button href={auctionLaunchHref} variant="ghost" size="sm">
        How auctions work
      </Button>
    </EmptyState>
  );
}
