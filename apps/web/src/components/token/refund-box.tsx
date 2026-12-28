import Check from "@lucide/solid/icons/check";
import { Loading, Match, Show, Switch } from "solid-js";

import { ConnectDialog, createConnectOpen } from "~/components/app/connect-dialog";
import { Address, shortenAddress } from "~/components/ui/address";
import { Button } from "~/components/ui/button";
import { Skeleton } from "~/components/ui/skeleton";
import { TimeAgo } from "~/components/ui/time-ago";
import { toast } from "~/components/ui/toast";
import { transactionOnExplorer } from "~/lib/chains";
import { type MissedDetails, pairDecimals, type WalletBid } from "~/lib/token";
import { isWalletConnected, walletState } from "~/lib/wallet";

import { createWalletBid } from "./bid-box";
import { amountText, BoxRow } from "./box-row";
import { sectionTitle, smallPrint } from "./section-card";

// The connected wallet's refund, in the bid box's place: connect, nothing to
// claim, a bid to claim back, or one that is back already. On a phone the bar
// at the bottom says the same (refund-bar.tsx). No transaction leaves it yet;
// once one does, the button's handler returns its promise, and the button is
// busy by itself until the wallet has answered.

export const nothingClaimed = () =>
  toast("Claiming isn't live yet", { description: "Nothing was sent." });

/** What a wallet bid, all of which comes back: "25 MON". */
export const refundText = (token: MissedDetails, bid: WalletBid) =>
  amountText(bid.amount, { symbol: token.pair, decimals: pairDecimals[token.pair] });

export function RefundBox(props: { token: MissedDetails }) {
  const bid = createWalletBid(() => props.token);
  const [connecting, setConnecting] = createConnectOpen();
  let box: HTMLDivElement | undefined;
  return (
    <>
      <div ref={(el) => (box = el)} tabindex="-1" class="text-sm outline-none">
        <Loading fallback={<RefundSkeleton />}>
          <section aria-label="Your refund" class="flex flex-col gap-4">
            <div class="flex items-baseline justify-between gap-3">
              <h2 class={sectionTitle}>Your refund</h2>
              <Show when={bid()}>
                {(mine) => (
                  <Show
                    when={mine().refund}
                    fallback={<span class="text-success">Ready to claim</span>}
                  >
                    <span class="flex items-center gap-1.5 text-text-muted">
                      <Check aria-hidden="true" class="size-3.5 text-success" />
                      Claimed
                    </span>
                  </Show>
                )}
              </Show>
            </div>
            <Switch>
              <Match when={props.token.bids === 0n}>
                <p class="text-text-muted">
                  Nobody bid on {props.token.name}, so there is nothing to claim.
                </p>
              </Match>
              <Match when={!isWalletConnected()}>
                <p class="text-text-muted">Connect the wallet you bid with to see your refund.</p>
                <Button
                  data-refund-action
                  variant="outline"
                  aria-haspopup="dialog"
                  class="w-full"
                  onClick={() => setConnecting(true)}
                >
                  Connect wallet
                </Button>
              </Match>
              <Match when={bid()}>{(mine) => <Refund token={props.token} bid={mine()} />}</Match>
              <Match when={true}>
                <p class="text-text-muted">
                  You didn't bid on this token from <ThisWallet />, so there is nothing to claim.
                </p>
              </Match>
            </Switch>
          </section>
        </Loading>
      </div>
      {/* The button that opened it is gone once a wallet connects, and there may be none in its place. */}
      <ConnectDialog
        open={connecting()}
        onOpenChange={setConnecting}
        finalFocus={() => box?.querySelector<HTMLElement>("[data-refund-action]") ?? box}
      />
    </>
  );
}

/** The bid, what comes back of it, and the button; or that it came back, and how. */
function Refund(props: { token: MissedDetails; bid: WalletBid }) {
  const amount = () => refundText(props.token, props.bid);
  return (
    <>
      <dl class="flex flex-col gap-2.5 tabular-nums">
        <BoxRow label="You bid">
          {amount()}, <TimeAgo from={props.bid.at} />
        </BoxRow>
        <Show
          when={props.bid.refund}
          fallback={
            <>
              <BoxRow label="Deducted">Nothing</BoxRow>
              <BoxRow label="You get back">{amount()}</BoxRow>
            </>
          }
        >
          {(refund) => (
            <>
              <BoxRow label="Claimed back">
                {amount()}, <TimeAgo from={refund().at} />
              </BoxRow>
              <BoxRow label="Transaction">
                <Address
                  value={refund().tx}
                  copyable={false}
                  explorer={transactionOnExplorer(props.token.chain, refund().tx)}
                />
              </BoxRow>
            </>
          )}
        </Show>
      </dl>
      <Show
        when={!props.bid.refund}
        fallback={<p class={smallPrint}>The full {amount()} is back in your wallet.</p>}
      >
        <Button data-refund-action class="w-full" onClick={() => void nothingClaimed()}>
          Claim {amount()} back
        </Button>
        <p class={smallPrint}>
          Your {props.token.pair} stays in the auction until you claim it. You only pay the network
          fee.
        </p>
      </Show>
    </>
  );
}

/** The connected wallet's short address, once the wallet has answered. */
function ThisWallet() {
  const address = () => {
    const wallet = walletState();
    return wallet.status === "connected" ? wallet.address : undefined;
  };
  return (
    <Show when={address()} fallback="this wallet">
      {(value) => <span class="font-mono">{shortenAddress(value())}</span>}
    </Show>
  );
}

/** A bid to claim back at its real size, while the wallet's bid loads. */
function RefundSkeleton() {
  return (
    <div aria-busy="true" class="flex flex-col gap-4">
      <Skeleton class="my-1 h-4 w-28" />
      <div class="flex flex-col gap-4.5 py-1">
        <Skeleton class="h-3" />
        <Skeleton class="h-3" />
        <Skeleton class="h-3" />
      </div>
      <Skeleton class="h-10 rounded-lg" />
      <Skeleton class="h-7" />
    </div>
  );
}
