import { Loading } from "solid-js";

import { TokenPicture } from "~/components/discover/token-picture";
import { Countdown } from "~/components/ui/countdown";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";
import { LocalTime } from "~/components/ui/local-time";
import { hasStopped } from "~/lib/bid";
import { formatPrice } from "~/lib/format";
import { afterCountdown, type CountdownDetails, priceFromCap } from "~/lib/token";

import { BidBox, createWalletBid } from "./bid-box";
import { TradeBarFrame } from "./trade-bar";

// Below 1024px, the bar a launched token has for Buy and Sell: here the time
// left and the price now, the two things a bid depends on, and one button that
// opens the bid box in a sheet.

export function BidBar(props: { token: CountdownDetails }) {
  return (
    <TradeBarFrame>
      <div class="flex min-w-0 items-center gap-2.5">
        <TokenPicture token={props.token} size="sm" />
        <div class="flex min-w-0 flex-col">
          <Countdown
            to={props.token.launchesAt}
            clock
            suffix=" left"
            ended={afterCountdown(props.token)}
            class="leading-5 font-semibold"
          />
          <span class="truncate text-sm leading-4.5 text-text-muted tabular-nums">
            {formatPrice(priceFromCap(props.token.marketCap, props.token.pair))} {props.token.pair}{" "}
            now
          </span>
        </div>
      </div>
      <BidSheet token={props.token} />
    </TradeBarFrame>
  );
}

function BidSheet(props: { token: CountdownDetails }) {
  const bid = createWalletBid(() => props.token);
  const stopped = () => {
    const mine = bid();
    return mine ? hasStopped(props.token, mine) : false;
  };
  // What depends on the wallet's bid has a boundary of its own, so the page
  // around it never waits for the wallet.
  return (
    <Dialog>
      <DialogTrigger variant="primary" class="min-w-20 shrink-0">
        <Loading fallback="Bid">{bid() ? "Your bid" : "Bid"}</Loading>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            <Loading fallback={`Bid for ${props.token.ticker}`}>
              {bid() ? "Your bid" : `Bid for ${props.token.ticker}`}
            </Loading>
          </DialogTitle>
          <DialogDescription>
            <Loading>{stopped() ? "Stopped buying. " : ""}</Loading>
            Launches at <LocalTime at={props.token.launchesAt} />,{" "}
            <Countdown to={props.token.launchesAt} clock prefix="in " ended="bidding has ended" />
          </DialogDescription>
        </DialogHeader>
        <BidBox token={props.token} sheet />
      </DialogContent>
    </Dialog>
  );
}
