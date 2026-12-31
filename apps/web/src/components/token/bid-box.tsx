import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, Loading, Show } from "solid-js";

import { ConnectDialog, createConnectOpen } from "~/components/app/connect-dialog";
import { SimilarTokenHint } from "~/components/app/similar-token";
import { AmountInput } from "~/components/ui/amount-input";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Countdown } from "~/components/ui/countdown";
import { Field, FieldDescription, FieldError, FieldLabel } from "~/components/ui/field";
import { LocalTime } from "~/components/ui/local-time";
import { Price } from "~/components/ui/price";
import { Skeleton } from "~/components/ui/skeleton";
import { toast } from "~/components/ui/toast";
import { averageCap, capFromPrice, hasStopped, priceDecimals, quoteBid } from "~/lib/bid";
import { createPassed } from "~/lib/clock";
import { cn } from "~/lib/cn";
import { formatAmount, formatPrice, fromDecimal } from "~/lib/format";
import {
  afterAuction,
  type AuctionDetails,
  minimumReached,
  pairDecimals,
  priceFromCap,
  TOKEN_DECIMALS,
  type WalletBid,
} from "~/lib/token";
import { getWalletBalances, getWalletBid } from "~/lib/tokens";
import { isWalletConnected } from "~/lib/wallet";

import { amountText, BoxRow, maxAmount } from "./box-row";
import { PairUnit } from "./pair-logo";
import { sectionTitle, sideCard, smallPrint } from "./section-card";

// Bidding in an auction, in the page's right column and in the phone's
// sheet: a form until the wallet has bid, then what its bid has done so far.
// As in the trade box, everything but the button works without a wallet. No
// transaction leaves it yet.

const nothingSent = () => toast("Bidding isn't live yet", { description: "Nothing was sent." });

const pairUnit = (token: AuctionDetails) => ({
  symbol: token.pair,
  decimals: pairDecimals[token.pair],
});

/** The connected wallet's bid; null without one, or without a wallet. */
export function createWalletBid(token: () => Pick<AuctionDetails, "id">) {
  return createMemo(() => (isWalletConnected() ? getWalletBid(token().id) : null));
}

type BidBoxProps = {
  token: AuctionDetails;
  /** In the phone's sheet, whose own title says what it is and when it ends. */
  sheet?: boolean;
};

export function BidBox(props: BidBoxProps) {
  const bid = createWalletBid(() => props.token);
  const [connecting, setConnecting] = createConnectOpen();
  let box: HTMLDivElement | undefined;
  return (
    <>
      <div ref={(el) => (box = el)} tabindex="-1" class="text-sm outline-none">
        <Loading fallback={<BidFormSkeleton sheet={props.sheet} />}>
          <Show
            when={bid()}
            fallback={
              <BidForm
                token={props.token}
                sheet={props.sheet}
                onConnect={() => setConnecting(true)}
              />
            }
          >
            {(mine) => <YourBid token={props.token} bid={mine()} sheet={props.sheet} />}
          </Show>
        </Loading>
      </div>
      {/* The wallet that connects may have a bid already: then no form is left to go back to. */}
      <ConnectDialog
        open={connecting()}
        onOpenChange={setConnecting}
        finalFocus={() => box?.querySelector<HTMLElement>("[data-bid-action]") ?? box}
      />
    </>
  );
}

function BidForm(props: BidBoxProps & { onConnect: () => void }) {
  const [text, setText] = createSignal("");
  const [highest, setHighest] = createSignal("");
  // Every price starts with zeros on its way in, so it is judged once typed.
  const [typed, setTyped] = createSignal(false);
  const balances = createMemo(() =>
    isWalletConnected() ? getWalletBalances(props.token.id) : null,
  );
  const ended = createPassed(() => props.token.launchesAt);

  const unit = () => pairUnit(props.token);
  const amount = () => fromDecimal(text(), unit().decimals);
  const balance = () => balances()?.pair;
  const short = () => {
    const have = balance();
    return have !== undefined && amount() > have;
  };
  const tooLow = () =>
    highest() !== "" && capFromPrice(highest(), props.token.pair) <= props.token.marketCap;
  const ready = () => isWalletConnected() && amount() > 0n && !short() && !tooLow() && !ended();
  const price = () => priceFromCap(props.token.marketCap, props.token.pair);
  const tokens = () => (tooLow() ? 0n : quoteBid(props.token.marketCap, amount()));

  return (
    <form
      class="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setTyped(true);
        if (ready()) nothingSent();
      }}
    >
      <Field invalid={short()} class="gap-3">
        <div class="flex flex-col gap-1">
          <div
            class={cn(
              "flex flex-wrap items-baseline justify-between gap-x-3",
              props.sheet && "sr-only",
            )}
          >
            <FieldLabel class={sectionTitle}>Bid for {props.token.ticker}</FieldLabel>
            <Show when={!props.sheet}>
              <Countdown
                to={props.token.launchesAt}
                clock
                prefix="ends in "
                class="text-text-muted"
              />
            </Show>
          </div>
          <Show when={!ended()}>
            {/* People know auctions with one winner, where waiting pays off. */}
            <p class="text-text-muted">
              Many people can win, not just one. Early bids usually pay less.
            </p>
          </Show>
        </div>
        <AmountInput
          size="lg"
          value={text()}
          onValueChange={setText}
          decimals={unit().decimals}
          symbol={<PairUnit pair={props.token.pair} />}
          max={maxAmount(balance(), unit().decimals)}
        />
        <Show when={short()}>
          <FieldError match>You don't have that much {unit().symbol}</FieldError>
        </Show>
      </Field>

      <Field invalid={typed() && tooLow()} class="gap-2">
        <div class="flex items-baseline justify-between gap-3">
          <FieldLabel>Highest price</FieldLabel>
          <span class="text-text-muted">Optional</span>
        </div>
        <AmountInput
          value={highest()}
          onValueChange={setHighest}
          onBlur={() => setTyped(true)}
          decimals={priceDecimals(props.token.pair)}
          placeholder="No limit"
          symbol={
            <span class="text-text-muted">
              {props.token.pair} per {props.token.ticker}
            </span>
          }
        />
        <Show
          when={typed() && tooLow()}
          fallback={
            <FieldDescription class="text-xs">
              Past this price you stop buying. The rest stays yours.
            </FieldDescription>
          }
        >
          <FieldError match class="text-xs">
            The price is already {formatPrice(price())}. Enter more than that, or leave it empty.
          </FieldError>
        </Show>
      </Field>

      <dl class="flex flex-col gap-2.5 tabular-nums">
        <Show when={balance() !== undefined}>
          <BoxRow label="Balance">{amountText(balance() ?? 0n, unit())}</BoxRow>
        </Show>
        <PriceNow token={props.token} />
        <BoxRow
          label="You get"
          tip="An estimate at the price now. Your bid buys until launch, and a higher price buys less."
        >
          <Show when={tokens() > 0n} fallback={`0 ${props.token.ticker}`}>
            <span aria-hidden="true">≈ </span>
            <span class="sr-only">about </span>
            {formatAmount(tokens(), { decimals: TOKEN_DECIMALS, significantDigits: 2 })}{" "}
            {props.token.ticker} at this price
          </Show>
        </BoxRow>
      </dl>

      <Show
        when={isWalletConnected() || ended()}
        fallback={
          <Button
            data-bid-action
            aria-haspopup="dialog"
            class="w-full"
            onClick={() => props.onConnect()}
          >
            Connect wallet
          </Button>
        }
      >
        {/* Focusable while disabled: focus lands here once a wallet has connected. */}
        <Button
          type="submit"
          data-bid-action
          disabled={!ready()}
          focusableWhenDisabled
          class="w-full"
        >
          {ended()
            ? "Bidding has ended"
            : amount() > 0n
              ? `Bid ${amountText(amount(), unit())}`
              : "Enter an amount"}
        </Button>
      </Show>

      <SimilarTokenHint similar={props.token.similar} />

      <p class={smallPrint}>
        A bid can't be withdrawn. It buys bit by bit until launch, so you may get less if the price
        rises. Claim your {props.token.ticker} after launch.
      </p>
    </form>
  );
}

/** What the wallet's bid has done: still buying, or stopped once the price passed its highest. */
function YourBid(props: BidBoxProps & { bid: WalletBid }) {
  const ended = createPassed(() => props.token.launchesAt);
  const unit = () => pairUnit(props.token);
  const left = () => props.bid.amount - props.bid.spent;
  const stopped = () => hasStopped(props.token, props.bid);
  /** Once the auction has ended: what is left to do. */
  const over = () =>
    minimumReached(props.token)
      ? `The auction has ended. After launch, claim your ${props.token.ticker} and any ${props.token.pair} left over.`
      : `The minimum raise wasn't reached, so you get all ${amountText(props.bid.amount, unit())} back.`;
  const bought = () =>
    `${formatAmount(props.bid.bought, { decimals: TOKEN_DECIMALS, fractionDigits: 0 })} ${props.token.ticker}`;

  return (
    <section aria-label="Your bid" class="flex flex-col gap-4">
      <Show when={!props.sheet}>
        <div class="flex items-baseline justify-between gap-3">
          <h2 class={sectionTitle}>Your bid</h2>
          <BidStatus token={props.token} bid={props.bid} />
        </div>
      </Show>
      <Show
        when={stopped()}
        fallback={
          <>
            <Rows>
              <BoxRow label="Bid">{amountText(props.bid.amount, unit())}</BoxRow>
              <BoxRow label="Spent so far">{amountText(props.bid.spent, unit())}</BoxRow>
              <BoxRow label="Bought so far">{bought()}</BoxRow>
              <Show when={averageCap(props.bid)}>
                {(cap) => (
                  <BoxRow label="Average price">
                    <Price
                      value={priceFromCap(cap(), props.token.pair)}
                      symbol={props.token.pair}
                    />
                  </BoxRow>
                )}
              </Show>
              <HighestPrice token={props.token} bid={props.bid} />
            </Rows>
            <p class={smallPrint}>
              <Show when={!ended()} fallback={over()}>
                The other {amountText(left(), unit())} keeps buying until launch at{" "}
                <LocalTime at={props.token.launchesAt} />
                {props.bid.maxCap === undefined ? "" : ", or until the price passes your highest"}.
                Then you can claim your {props.token.ticker}.
              </Show>
            </p>
          </>
        }
      >
        <Rows>
          <BoxRow label="Bid">{amountText(props.bid.amount, unit())}</BoxRow>
          <BoxRow label="Spent">{amountText(props.bid.spent, unit())}</BoxRow>
          <BoxRow label="Bought">{bought()}</BoxRow>
          <Show
            when={minimumReached(props.token)}
            fallback={<BoxRow label="Left over">{amountText(left(), unit())}</BoxRow>}
          >
            <HighestPrice token={props.token} bid={props.bid} />
          </Show>
          <PriceNow token={props.token} />
        </Rows>
        <Show
          when={minimumReached(props.token)}
          fallback={
            <p class={smallPrint}>
              <Show when={!ended()} fallback={over()}>
                You can take back the {amountText(left(), unit())} once the minimum raise is
                reached. If it isn't, you get all {amountText(props.bid.amount, unit())} back after
                the auction.
              </Show>
            </p>
          }
        >
          <Button data-bid-action class="w-full" onClick={nothingSent}>
            Take back {amountText(left(), unit())}
          </Button>
          <p class={smallPrint}>
            The price can't fall, so this bid won't buy more. Your {props.token.ticker} is ready to
            claim after launch.
          </p>
        </Show>
      </Show>
    </section>
  );
}

/** Where the bid stands, in a word: "6:41 left", or "Stopped buying". */
function BidStatus(props: { token: AuctionDetails; bid: WalletBid }) {
  return (
    <Show
      when={!hasStopped(props.token, props.bid)}
      fallback={<span class="text-text-muted">Stopped buying</span>}
    >
      <Countdown
        to={props.token.launchesAt}
        clock
        suffix=" left"
        ended={afterAuction(props.token)}
        class="text-text-muted"
      />
    </Show>
  );
}

const Rows = (props: { children: JSX.Element }) => (
  <dl class="flex flex-col gap-2.5 tabular-nums">{props.children}</dl>
);

function PriceNow(props: { token: AuctionDetails }) {
  return (
    <BoxRow
      label="Price now"
      tip="Everyone buys at the same price. It can rise or hold until launch, never fall."
    >
      <Price
        value={priceFromCap(props.token.marketCap, props.token.pair)}
        symbol={props.token.pair}
      />
    </BoxRow>
  );
}

function HighestPrice(props: { token: AuctionDetails; bid: WalletBid }) {
  return (
    <BoxRow label="Highest price">
      <Show when={props.bid.maxCap} fallback="No limit">
        {(cap) => <Price value={priceFromCap(cap(), props.token.pair)} symbol={props.token.pair} />}
      </Show>
    </BoxRow>
  );
}

/** Under the form in the right column. Once the wallet has bid, the box above says it all. */
export function BidPosition(props: { token: AuctionDetails }) {
  const bid = createWalletBid(() => props.token);
  return (
    <Loading>
      <Show when={!bid()}>
        <Card class={cn(sideCard, "gap-1")}>
          <CardHeader>
            <CardTitle role="heading" aria-level="2" class={sectionTitle}>
              Your position
            </CardTitle>
          </CardHeader>
          <CardContent class="text-text-muted">
            {isWalletConnected() ? "You haven't bid yet." : "Connect a wallet to see your bid."}
          </CardContent>
        </Card>
      </Show>
    </Loading>
  );
}

/** The form at its real size, while the wallet's bid loads. */
function BidFormSkeleton(props: { sheet?: boolean }) {
  return (
    <div aria-busy="true" class="flex flex-col gap-4">
      <Show when={!props.sheet}>
        <Skeleton class="my-1 -mb-1 h-4 w-28" />
      </Show>
      <div class="-mb-1 flex flex-col gap-2 py-1">
        <Skeleton class="h-3" />
        <Skeleton class="h-3 w-1/3" />
      </div>
      <Skeleton class="h-12 rounded-lg" />
      <Skeleton class="h-22 rounded-lg" />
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
