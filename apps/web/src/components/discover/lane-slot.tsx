import { createMemo, For, Loading, Repeat, Show } from "solid-js";

import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverInfoTrigger,
  PopoverTitle,
} from "~/components/ui/popover";
import { formatCount } from "~/lib/format";
import { getOpenAuctions, getTopTokens } from "~/lib/tokens";
import { paths } from "~/router";

import { AuctionCard, AuctionCardSkeleton } from "./auction-card";
import { Lane } from "./lane";
import { TopTokenCard, TopTokenCardSkeleton } from "./top-token-card";

// The lane above Discover's grid: the first open auctions while auction launches
// are on, else (or while none is open) the top tokens by 24h volume.

/**
 * How many auctions the lane shows: two screens of three at 1280px, so one
 * press of the arrow has shown them all and the last screen is a full one. On a
 * phone that is six swipes. The rest are a click away, on their own page.
 */
const AUCTIONS_IN_LANE = 6;

/** "View all": every open auction (routes/auctions.tsx). */
const allAuctions = { href: paths.auctions(), of: "open auctions" };

// Card widths: three Open auctions or four Top tokens cards span a 1280 page.
const auctionCard = "w-85 shrink-0 snap-start md:w-102.5";
const topCard = "w-72.5 shrink-0 snap-start md:w-76.25";

export function LaneSlot(props: { auctions: boolean }) {
  return (
    <Show when={props.auctions} fallback={<TopTokens />}>
      <OpenAuctions />
    </Show>
  );
}

function OpenAuctions() {
  const tokens = createMemo(() => getOpenAuctions());
  const first = () => tokens().slice(0, AUCTIONS_IN_LANE);
  return (
    <Loading
      fallback={
        <Lane title="Open auctions" info={<AuctionInfo />} all={allAuctions} fit={3} count={0}>
          <Repeat count={3}>
            {() => (
              <li class={auctionCard}>
                <AuctionCardSkeleton />
              </li>
            )}
          </Repeat>
        </Lane>
      }
    >
      <Show when={tokens().length > 0} fallback={<TopTokens />}>
        <Lane
          title="Open auctions"
          note={
            <>
              {formatCount(tokens().length)}
              <span class="sr-only"> tokens</span>
            </>
          }
          info={<AuctionInfo />}
          all={allAuctions}
          fit={3}
          count={first().length}
        >
          <For each={first()} keyed={(token) => token.id}>
            {(token) => (
              <li class={auctionCard}>
                <AuctionCard token={token()} />
              </li>
            )}
          </For>
        </Lane>
      </Show>
    </Loading>
  );
}

function TopTokens() {
  const tokens = createMemo(() => getTopTokens());
  return (
    <Loading
      fallback={
        <Lane title="Top tokens" note="By 24h volume" fit={4} count={0} listClass="md:gap-5">
          <Repeat count={4}>
            {() => (
              <li class={topCard}>
                <TopTokenCardSkeleton />
              </li>
            )}
          </Repeat>
        </Lane>
      }
    >
      <Show when={tokens().length > 0}>
        <Lane
          title="Top tokens"
          note="By 24h volume"
          fit={4}
          count={tokens().length}
          listClass="md:gap-5"
        >
          <For each={tokens()} keyed={(token) => token.id}>
            {(token) => (
              <li class={topCard}>
                <TopTokenCard token={token()} />
              </li>
            )}
          </For>
        </Lane>
      </Show>
    </Loading>
  );
}

/** What an auction is, behind the info button beside Open auctions. */
function AuctionInfo() {
  return (
    <Popover>
      <PopoverInfoTrigger label="About auction launches" />
      <PopoverContent>
        <PopoverTitle>Auction launch</PopoverTitle>
        <PopoverDescription>
          A token can open with an auction of 15 minutes to 4 hours: tokens sell bit by bit and the
          price follows demand, so early bids usually pay less. If a token misses its minimum raise,
          every bid can be claimed back.
        </PopoverDescription>
      </PopoverContent>
    </Popover>
  );
}
