import type { JSX } from "@solidjs/web";

import { PairAmount } from "~/components/discover/token-card";
import { TokenPicture } from "~/components/discover/token-picture";
import type { ButtonVariant } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";
import { PriceChange } from "~/components/ui/price";
import { cn } from "~/lib/cn";
import type { Side } from "~/lib/quote";
import type { TokenDetails } from "~/lib/token";

import { TradeForm } from "./trade-form";

// Below 1024px the trade box has no column of its own: this bar stays at the
// bottom of the screen with Sell and Buy, each opening the box in a sheet (a
// dialog with a mouse), and the token they trade with what it is worth, which
// the header no longer says once it has scrolled away. It is the last thing in <main> and
// sticks rather than being fixed, so it stops above the footer. The blur sits
// on a layer behind it, as in BottomTabBar, so Safari tints its own bar from
// this one's colour. While it shows, toasts clear it (base.css).

/** The bar itself, for the loading state too. */
export function TradeBarFrame(props: { children: JSX.Element }) {
  return (
    <div
      data-slot="trade-bar"
      class="sticky bottom-0 isolate z-sticky -mx-4 border-t border-border bg-surface/80 px-4 pb-[env(safe-area-inset-bottom)] before:absolute before:inset-0 before:-z-10 before:backdrop-blur-(--bar-blur) md:-mx-6 md:px-6 lg:hidden transparency-reduce:bg-surface transparency-reduce:before:hidden"
    >
      <div class="flex h-15 items-center justify-between gap-4">{props.children}</div>
    </div>
  );
}

export function TradeBar(props: { token: TokenDetails }) {
  return (
    <TradeBarFrame>
      <div class="flex min-w-0 items-center gap-2.5">
        <TokenPicture token={props.token} size="sm" />
        <div class="flex min-w-0 flex-col">
          <span class="truncate leading-5 font-semibold">{props.token.name}</span>
          {/* One line high: where the day's change doesn't fit whole, it wraps out of sight. */}
          <span class="flex h-4.5 flex-wrap gap-x-1.5 overflow-hidden text-sm leading-4.5 text-text-muted">
            <PairAmount
              value={props.token.marketCap}
              pair={props.token.pair}
              label="Market cap"
              compact
            />
            <PriceChange value={props.token.change24h} icon="triangle" />
          </span>
        </div>
      </div>
      <div class="flex shrink-0 gap-2">
        <TradeSheet
          token={props.token}
          side="sell"
          variant="outline"
          label="Sell"
          class="text-price-down"
        />
        <TradeSheet token={props.token} side="buy" variant="primary" label="Buy" />
      </div>
    </TradeBarFrame>
  );
}

function TradeSheet(props: {
  token: TokenDetails;
  side: Side;
  variant: ButtonVariant;
  label: string;
  class?: string;
}) {
  return (
    <Dialog>
      <DialogTrigger variant={props.variant} class={cn("min-w-17", props.class)}>
        {props.label}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Trade {props.token.name}</DialogTitle>
        </DialogHeader>
        <TradeForm token={props.token} side={props.side} />
      </DialogContent>
    </Dialog>
  );
}
