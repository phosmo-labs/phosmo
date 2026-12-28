import ExternalLink from "@lucide/solid/icons/external-link";
import type { JSX } from "@solidjs/web";
import { createSignal, Loading, Match, Switch } from "solid-js";

import { ConnectDialog, createConnectOpen } from "~/components/app/connect-dialog";
import { Button } from "~/components/ui/button";
import { TimeAgo } from "~/components/ui/time-ago";
import { transactionOnExplorer } from "~/lib/chains";
import { cn } from "~/lib/cn";
import type { MissedDetails } from "~/lib/token";
import { isWalletConnected } from "~/lib/wallet";

import { createWalletBid } from "./bid-box";
import { nothingClaimed, refundText } from "./refund-box";
import { TradeBarFrame } from "./trade-bar";

// Below 1024px, the refund box in one line: a claim has nothing to fill in, so
// its button stands in the bar itself and no sheet opens. A wallet that never
// bid has nothing to do here and gets no bar, unless it was connected from the
// bar: then it reads the answer it asked for.

/** The longest amount a phone has room for twice: "150 MON". */
const SHORT_AMOUNT = 7;

export function RefundBar(props: { token: MissedDetails }) {
  const bid = createWalletBid(() => props.token);
  const [connecting, setConnecting] = createConnectOpen();
  const [asked, setAsked] = createSignal(false);
  let bar: HTMLDivElement | undefined;
  const amount = () => {
    const mine = bid();
    return mine ? refundText(props.token, mine) : "";
  };
  return (
    // No box of its own: the bar inside it sticks to the screen, not to this.
    <div ref={(el) => (bar = el)} class="contents">
      <Loading>
        {/* Without a bar, some room before the footer. */}
        <Switch fallback={<div class="h-8 lg:hidden" />}>
          <Match when={props.token.bids > 0n && !isWalletConnected()}>
            <Bar
              title={`Did you bid on ${props.token.name}?`}
              note="Connect to see your refund"
              action={
                <Button
                  variant="outline"
                  aria-haspopup="dialog"
                  onClick={() => {
                    setAsked(true);
                    setConnecting(true);
                  }}
                >
                  Connect wallet
                </Button>
              }
            />
          </Match>
          <Match when={bid()?.refund}>
            {(refund) => (
              <Bar
                title={`${amount()} claimed back`}
                note={<TimeAgo from={refund().at} />}
                action={
                  <Button
                    variant="outline"
                    href={transactionOnExplorer(props.token.chain, refund().tx).href}
                    aria-label="Transaction (opens in a new tab)"
                    {...{ target: "_blank", rel: "noreferrer" }}
                  >
                    <span class="max-[22.5rem]:sr-only">Transaction</span>
                    <ExternalLink aria-hidden="true" class="size-4" />
                  </Button>
                }
              />
            )}
          </Match>
          <Match when={bid()}>
            <Bar
              title={`${amount()} to claim`}
              note="Your full bid"
              action={
                <Button onClick={() => void nothingClaimed()}>
                  {/* The title beside it says the amount too: where both don't fit, only that one does. */}
                  <span>
                    Claim{" "}
                    <span
                      class={cn(
                        "max-[22.5rem]:sr-only",
                        amount().length > SHORT_AMOUNT && "max-md:sr-only",
                      )}
                    >
                      {amount()}
                    </span>{" "}
                    back
                  </span>
                </Button>
              }
            />
          </Match>
          <Match when={asked()}>
            <Bar title="Nothing to claim" note="This wallet didn't bid" />
          </Match>
        </Switch>
      </Loading>
      <ConnectDialog
        open={connecting()}
        onOpenChange={setConnecting}
        finalFocus={() =>
          bar?.querySelector<HTMLElement>("button, a") ??
          bar?.querySelector<HTMLElement>("[tabindex]") ??
          null
        }
      />
    </div>
  );
}

function Bar(props: { title: string; note: JSX.Element; action?: JSX.Element }) {
  return (
    <TradeBarFrame>
      {/* Takes the focus where there is no button to. */}
      <div tabindex="-1" class="flex min-w-0 flex-col outline-none">
        <span class="truncate leading-5 font-semibold tabular-nums">{props.title}</span>
        <span class="truncate text-sm leading-4.5 text-text-muted">{props.note}</span>
      </div>
      {props.action}
    </TradeBarFrame>
  );
}
