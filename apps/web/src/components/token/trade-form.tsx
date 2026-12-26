import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, Loading, Show } from "solid-js";

import { ConnectDialog, createConnectOpen } from "~/components/app/connect-dialog";
import { AmountInput } from "~/components/ui/amount-input";
import { Button } from "~/components/ui/button";
import { Field, FieldError, FieldLabel } from "~/components/ui/field";
import { Price } from "~/components/ui/price";
import { SegmentedControl, SegmentedControlItem } from "~/components/ui/segmented-control";
import { Skeleton } from "~/components/ui/skeleton";
import { toast } from "~/components/ui/toast";
import { InfoTip } from "~/components/ui/tooltip";
import { formatAmount, formatPercent, fromDecimal, toDecimal } from "~/lib/format";
import { quoteTrade, type Side, tradeUnits } from "~/lib/quote";
import { priceFromCap, type TokenDetails, TRADING_FEE } from "~/lib/token";
import { getWalletBalances } from "~/lib/tokens";
import { isWalletConnected } from "~/lib/wallet";

import { sectionTitle, smallPrint } from "./section-card";

// Buying and selling, in the page's right column and in the phone's sheet.
// The amount and what it would give work without a wallet; only the button
// needs one, and until then it opens the connect dialog, over the sheet too.
// No transaction leaves it yet: the numbers are estimates (lib/quote.ts) and
// the slippage is the design's, not a decision.

/** Shown only: nothing sets or uses it yet. */
const MAX_SLIPPAGE = 0.025;

type TradeFormProps = {
  token: TokenDetails;
  /** The side it opens on; "buy" by default. */
  side?: Side;
};

export function TradeForm(props: TradeFormProps) {
  const [side, setSide] = createSignal<Side>(() => props.side ?? "buy");
  const [text, setText] = createSignal("");
  const [connecting, setConnecting] = createConnectOpen();
  let form: HTMLFormElement | undefined;
  const balances = createMemo(() =>
    isWalletConnected() ? getWalletBalances(props.token.id) : null,
  );

  const units = () => tradeUnits(side(), props.token);
  const amount = () => fromDecimal(text(), units().in.decimals);
  const quote = createMemo(() => quoteTrade(props.token, side(), amount()));
  /** What the wallet has of what goes in; nothing without a wallet. */
  const balance = () => {
    const have = balances();
    return have ? (side() === "buy" ? have.pair : have.token) : undefined;
  };
  const short = () => {
    const have = balance();
    return have !== undefined && amount() > have;
  };
  const ready = () => isWalletConnected() && amount() > 0n && !short();
  const verb = () => (side() === "buy" ? "Buy" : "Sell");

  const show = (value: bigint, unit: { symbol: string; decimals: number }) => {
    // Whole tokens once there are thousands of them: the rest is noise.
    const large = value >= 1_000n * 10n ** BigInt(unit.decimals);
    return `${formatAmount(value, { decimals: unit.decimals, fractionDigits: large ? 0 : 4 })} ${unit.symbol}`;
  };

  return (
    <>
      <Loading fallback={<TradeFormSkeleton />}>
        <form
          ref={(el) => (form = el)}
          class="flex flex-col gap-4 text-sm"
          onSubmit={(event) => {
            event.preventDefault();
            if (ready()) toast("Trading isn't live yet", { description: "Nothing was sent." });
          }}
        >
          <SegmentedControl
            aria-label="Buy or sell"
            class="w-full"
            value={side()}
            onValueChange={(value) => {
              setSide(value as Side);
              // The amount was in the other side's unit.
              setText("");
            }}
          >
            <SegmentedControlItem value="buy" tone="up">
              Buy
            </SegmentedControlItem>
            <SegmentedControlItem value="sell" tone="down">
              Sell
            </SegmentedControlItem>
          </SegmentedControl>

          <Field invalid={short()} class="gap-2">
            <div class="flex flex-wrap items-baseline justify-between gap-x-3">
              <FieldLabel class={sectionTitle}>
                {verb()} {props.token.ticker}
              </FieldLabel>
              <span class="text-sm whitespace-nowrap text-text-muted">
                1 {props.token.ticker} ={" "}
                <Price
                  value={priceFromCap(props.token.marketCap, props.token.pair)}
                  symbol={props.token.pair}
                />
              </span>
            </div>
            <AmountInput
              size="lg"
              value={text()}
              onValueChange={setText}
              decimals={units().in.decimals}
              symbol={units().in.symbol}
              max={maxAmount(balance(), units().in.decimals)}
            />
            <Show when={short()}>
              <FieldError match>You don't have that much {units().in.symbol}</FieldError>
            </Show>
          </Field>

          <dl class="flex flex-col gap-2.5 tabular-nums">
            <Show when={balance() !== undefined}>
              <Row label="Balance">{show(balance() ?? 0n, units().in)}</Row>
            </Show>
            <Row label="You get">
              <Show when={quote().out > 0n}>
                <span aria-hidden="true">≈ </span>
                <span class="sr-only">about </span>
              </Show>
              {show(quote().out, units().out)}
            </Row>
            <Row label="Price impact">{formatPercent(quote().impact)}</Row>
            <Row
              label="Trading fee"
              tip="Part of every trade. It goes to the pool and the wallets listed under “Where the trading fee goes”."
            >
              {formatPercent(TRADING_FEE)}
              <Show when={quote().fee > 0n}>
                , {show(quote().fee, tradeUnits("buy", props.token).in)}
              </Show>
            </Row>
            <Row label="Max slippage">Auto, {formatPercent(MAX_SLIPPAGE)}</Row>
          </dl>

          <Show
            when={isWalletConnected()}
            fallback={
              <Button
                data-trade-action
                aria-haspopup="dialog"
                class="w-full"
                onClick={() => setConnecting(true)}
              >
                Connect wallet
              </Button>
            }
          >
            {/* Focusable while disabled: focus lands here once a wallet has connected. */}
            <Button
              type="submit"
              data-trade-action
              disabled={!ready()}
              focusableWhenDisabled
              class="w-full"
            >
              {amount() > 0n ? `${verb()} ${props.token.ticker}` : "Enter an amount"}
            </Button>
          </Show>

          <p class={smallPrint}>
            Your trade goes straight to the locked Uniswap pool. Phosmo takes no fee.
          </p>
        </form>
      </Loading>
      {/* Outside the form: a dialog's own buttons and keys are none of its business. */}
      <ConnectDialog
        open={connecting()}
        onOpenChange={setConnecting}
        finalFocus={() => form?.querySelector<HTMLElement>("[data-trade-action]")}
      />
    </>
  );
}

/** The whole balance as the field takes it; nothing when there is none to fill in. */
const maxAmount = (balance: bigint | undefined, decimals: number) =>
  balance ? toDecimal(balance, decimals) : undefined;

function Row(props: { label: string; tip?: string; children: JSX.Element }) {
  return (
    <div class="flex items-center justify-between gap-4">
      <dt class="flex items-center gap-0.5 text-text-muted">
        {props.label}
        <Show when={props.tip}>
          {(tip) => (
            <InfoTip
              label={`About the ${props.label.toLowerCase()}`}
              class="-my-0.5 [&_svg]:size-3.5"
            >
              {tip()}
            </InfoTip>
          )}
        </Show>
      </dt>
      <dd class="min-w-0 truncate text-right font-medium">{props.children}</dd>
    </div>
  );
}

/** The form at its real size, while the token or the balances load. */
export function TradeFormSkeleton() {
  return (
    <div aria-busy="true" class="flex flex-col gap-4">
      <Skeleton class="h-10 rounded-lg" />
      <div class="flex flex-col gap-2">
        <div class="flex h-6 items-center">
          <Skeleton class="h-4 w-24" />
        </div>
        <Skeleton class="h-12 rounded-lg" />
      </div>
      <div class="flex flex-col gap-2.5">
        <SkeletonRow label="w-14" value="w-20" />
        <SkeletonRow label="w-20" value="w-10" />
        <SkeletonRow label="w-18" value="w-8" />
        <SkeletonRow label="w-22" value="w-18" />
      </div>
      <Skeleton class="h-10 rounded-lg" />
      <Skeleton class="my-0.5 h-3 w-4/5" />
    </div>
  );
}

function SkeletonRow(props: { label: string; value: string }) {
  return (
    <div class="flex h-5 items-center justify-between">
      <Skeleton class={`h-3 ${props.label}`} />
      <Skeleton class={`h-3 ${props.value}`} />
    </div>
  );
}
