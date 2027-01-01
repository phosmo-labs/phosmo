import Wallet from "@lucide/solid/icons/wallet";
import { Meta, Title } from "@solidjs/meta";
import { createMemo, Loading, Match, onCleanup, Repeat, Show, Switch } from "solid-js";

import { useAuctions } from "~/components/app/auctions";
import { ConnectDialog, createConnectOpen } from "~/components/app/connect-dialog";
import { frame, TokenTableSkeleton } from "~/components/discover/token-table";
import { Button } from "~/components/ui/button";
import { EmptyState } from "~/components/ui/empty-state";
import { Skeleton } from "~/components/ui/skeleton";
import { cn } from "~/lib/cn";
import { isEmptyPortfolio, type Portfolio } from "~/lib/portfolio";
import { getPortfolio } from "~/lib/tokens";
import { walletState } from "~/lib/wallet";
import { paths } from "~/router";

import { Bids } from "./bids";
import { claimLine, Claims } from "./claims";
import { Holdings, HoldingsTotal } from "./holdings";
import { Launches } from "./launches";
import { PortfolioSection } from "./section";

// The portfolio: what waits for the connected wallet first, then its running
// bids, the tokens it founded and the ones it holds, in one column on every
// screen. "To claim" always shows, since that is what people come to check;
// the other lists only with something in them.
//
// The server knows at most that the visitor has a wallet, so it renders the
// page without one or its skeletons. The browser asks for the rest once the
// wallet has answered, never while it is still reconnecting.

export function PortfolioPage() {
  const [connecting, setConnecting] = createConnectOpen();
  const auctions = useAuctions();
  let title: HTMLHeadingElement | undefined;
  return (
    <main class="mx-auto grid w-full max-w-[63rem] content-start gap-y-2 px-4 pt-7 pb-16 md:grid-cols-[1fr_auto] md:gap-x-6 md:px-6 md:pt-12">
      <Title>Portfolio - Phosmo</Title>
      <Meta
        name="description"
        content={`Your tokens${auctions() ? " and bids" : ""} on Phosmo, what you can claim, and the tokens you launched.`}
      />
      <h1
        ref={(el) => (title = el)}
        tabindex="-1"
        class="text-2xl font-semibold outline-none md:self-baseline md:text-3xl"
      >
        Portfolio
      </h1>
      <Switch fallback={<PortfolioSkeleton />}>
        <Match when={walletState().status === "disconnected"}>
          <EmptyState
            icon={<Wallet />}
            title="Connect a wallet to see your portfolio"
            description={`Your tokens${auctions() ? " and bids" : ""}, what you can claim, and your launches.`}
            class={cn(below, "py-16")}
          >
            <Button aria-haspopup="dialog" onClick={() => setConnecting(true)}>
              Connect wallet
            </Button>
          </EmptyState>
        </Match>
        <Match when={walletState().status === "connected"}>
          <Connected />
        </Match>
      </Switch>
      {/* The button that opened it is gone once a wallet connects. */}
      <ConnectDialog
        open={connecting()}
        onOpenChange={setConnecting}
        finalFocus={() => title ?? null}
      />
    </main>
  );
}

/** Everything under the title and the total. */
const below = "mt-6 md:col-span-2 md:mt-8";
const total = "md:col-start-2 md:row-start-1 md:self-baseline md:text-right";

/**
 * How tall the lists were when they were last on screen, in this tab. Coming
 * back to them from a token, the skeletons take as much room: the router
 * restores the scroll while they show, and cuts it off where the page ends.
 */
let lastHeight = 0;

/** Mounts with a connected wallet, so it never asks without one. */
function Connected() {
  const portfolio = createMemo(() => getPortfolio());
  return (
    <Loading fallback={<PortfolioSkeleton />}>
      <Show when={!isEmptyPortfolio(portfolio())} fallback={<NothingYet />}>
        <Lists portfolio={portfolio()} />
      </Show>
    </Loading>
  );
}

function Lists(props: { portfolio: Portfolio }) {
  let lists: HTMLDivElement | undefined;
  onCleanup(() => {
    lastHeight = lists?.offsetHeight ?? 0;
  });
  return (
    <>
      <Show when={props.portfolio.holdings.length > 0}>
        <HoldingsTotal holdings={props.portfolio.holdings} class={total} />
      </Show>
      <div ref={(el) => (lists = el)} class={cn(below, "flex min-w-0 flex-col gap-8 md:gap-10")}>
        <Claims claims={props.portfolio.claims} />
        <Show when={props.portfolio.bids.length > 0}>
          <Bids bids={props.portfolio.bids} />
        </Show>
        <Show when={props.portfolio.launches.length > 0}>
          <Launches launches={props.portfolio.launches} />
        </Show>
        <Show when={props.portfolio.holdings.length > 0}>
          <Holdings holdings={props.portfolio.holdings} />
        </Show>
      </div>
    </>
  );
}

function NothingYet() {
  const auctions = useAuctions();
  return (
    <EmptyState
      icon={<Wallet />}
      title="Nothing here yet"
      description={`Tokens you buy${auctions() ? " and auctions you bid in" : ""} show up here.`}
      class={cn(below, "py-16")}
    >
      <Button href={paths()}>Find a token</Button>
    </EmptyState>
  );
}

/** Two of the lists at their real size: how many there will be isn't known yet. */
function PortfolioSkeleton() {
  return (
    <>
      <div aria-hidden="true" class={cn(total, "flex flex-col md:items-end")}>
        {/* A space without width: its baseline lines up with the title's. */}
        <div class="flex items-center text-2xl">
          {"\u200B"}
          <Skeleton class="h-5 w-36 rounded-full" />
        </div>
        <div class="flex h-5 items-center">
          <Skeleton class="h-2.5 w-44 rounded-full" />
        </div>
      </div>
      <div
        style={{ "min-height": `${lastHeight}px` }}
        class={cn(below, "flex min-w-0 flex-col gap-8 md:gap-10")}
      >
        <p role="status" class="sr-only">
          Loading your portfolio
        </p>
        <PortfolioSection title="To claim">
          <div aria-busy="true" class={frame}>
            <Repeat count={2}>
              {() => (
                <div
                  class={cn(
                    claimLine,
                    "flex h-21.5 items-center gap-3 px-3 before:border-border sm:h-17.5 sm:px-4",
                  )}
                >
                  <Skeleton class="size-10 shrink-0 sm:size-9" />
                  <div class="flex flex-1 flex-col gap-2.5">
                    <Skeleton class="h-3 w-24 rounded-full" />
                    <Skeleton class="h-2.5 w-full max-w-56 rounded-full" />
                  </div>
                  <Skeleton class="h-8 w-22 rounded-lg" />
                </div>
              )}
            </Repeat>
          </div>
        </PortfolioSection>
        <PortfolioSection title="Tokens" note="in your wallet">
          <TokenTableSkeleton rows={4} />
        </PortfolioSection>
      </div>
    </>
  );
}
