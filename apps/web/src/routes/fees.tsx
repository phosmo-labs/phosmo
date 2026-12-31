import { Meta, Title } from "@solidjs/meta";
import type { JSX } from "@solidjs/web";
import { For } from "solid-js";

import { Fact, Facts } from "~/components/app/info-page";
import { SplitBar, SplitSwatch, type SplitTone } from "~/components/token/split-bar";
import { formatFee, formatPercent } from "~/lib/format";
import { buyFeeAfter, FIRST_BUY_FEE, LAUNCH_FEE, MAX_PHOSMO_FEE } from "~/lib/launch-rules";
import { PHOSMO_FEE, SNIPER_FEE_BLOCKS, TRADING_FEE } from "~/lib/token";

// What a trade and a launch cost, and who gets the money
// (docs/design/launch-rules.md and contracts.md). Instant launches only:
// what an auction costs joins once they open.

/** What Phosmo's part leaves of a trade, which the founders share out. */
const SHARED_OUT = TRADING_FEE - PHOSMO_FEE;

/**
 * The default split of the trading fee, as parts of a trade and in the order of
 * its rows: half of what Phosmo's part leaves for the founders, half for the pool.
 */
const split: { fee: number; name: string; text: string; tone: SplitTone }[] = [
  {
    fee: SHARED_OUT / 2,
    name: "founders",
    tone: "founders",
    text: "To the wallets the founders named at launch.",
  },
  {
    fee: SHARED_OUT / 2,
    name: "locked pool",
    tone: "pool",
    text: "Added to the pool in small parts over time, and locked there for good.",
  },
  {
    fee: PHOSMO_FEE,
    name: "Phosmo",
    tone: "rest",
    text: "To us, for building and running Phosmo.",
  },
];

/** The sniper fee at a few moments, evenly apart, from the launch block to its end. */
const moments = [0, 10, 20, 30, 40, SNIPER_FEE_BLOCKS].map((blocks) => ({
  name: blocks === 0 ? "Launch block" : `${blocks} blocks later`,
  fee: buyFeeAfter(blocks),
}));

export default function FeesPage() {
  return (
    <main class="mx-auto flex w-full max-w-2xl flex-col gap-10 px-4 pt-8 pb-16 md:px-6 md:pt-12">
      <Title>Fees - Phosmo</Title>
      <Meta
        name="description"
        content="What it costs to trade and to launch on Phosmo, and where the money goes: the trading fee, the sniper fee and the launch fee."
      />
      <header class="flex flex-col gap-3">
        <h1 class="text-3xl font-semibold">Fees</h1>
        <p class="text-lg text-text-muted">
          What it costs to trade and to launch on Phosmo, and where the money goes.
        </p>
      </header>

      <section aria-label="All fees">
        <Facts>
          <Fact name="Trading">
            <Figure>{formatPercent(TRADING_FEE)}</Figure> of every trade
          </Fact>
          <Fact name="Buying right after launch">
            <Figure>{formatPercent(FIRST_BUY_FEE)}</Figure> at first, down to{" "}
            {formatPercent(TRADING_FEE)} after {SNIPER_FEE_BLOCKS} blocks
          </Fact>
          <Fact name="Launching">
            <Figure>${LAUNCH_FEE}</Figure>, paid in MON
          </Fact>
        </Facts>
      </section>

      <section class="flex flex-col gap-4">
        <h2 class="text-xl font-semibold">Trading fee</h2>
        <p class="text-text-muted">
          You pay {formatPercent(TRADING_FEE)} of what you spend when you buy, or of what you get
          when you sell. It's always taken in MON or USDC, whichever the token trades against. By
          default it's split like this:
        </p>
        <div class="flex flex-col gap-1">
          <SplitBar parts={split.map(({ fee, tone }) => ({ share: fee / TRADING_FEE, tone }))} />
          <dl class="flex flex-col divide-y divide-border border-b border-border">
            <For each={split}>
              {(part) => (
                <div class="flex flex-col gap-1 py-3 sm:flex-row sm:gap-6">
                  <dt class="flex items-center gap-2.5 self-start font-medium sm:w-40 sm:shrink-0">
                    <SplitSwatch tone={part.tone} />
                    {formatFee(part.fee)} {part.name}
                  </dt>
                  <dd class="text-text-muted">{part.text}</dd>
                </div>
              )}
            </For>
          </dl>
        </div>
        <p class="text-text-muted">
          Founders can share out their and the pool's {formatFee(SHARED_OUT)} differently before
          launch, from nothing to all of it for the pool. After launch the split can't change, and
          each token's page shows it. We can change our part only for tokens that launch later, and
          the contract caps it at {formatFee(MAX_PHOSMO_FEE)}.
        </p>
        <p class="text-text-muted">
          For example, if you buy for 100 MON, 0.5 MON is the fee: 0.2 for the founders, 0.2 for the
          pool and 0.1 for Phosmo. The other 99.5 MON buys tokens.
        </p>
      </section>

      <section class="flex flex-col gap-4">
        <h2 class="text-xl font-semibold">Sniper fee</h2>
        <p class="text-text-muted">
          In the first {SNIPER_FEE_BLOCKS} blocks after launch, about 15 seconds, buying costs more.
          This is the whole fee, with the {formatPercent(TRADING_FEE)} included:
        </p>
        <dl class="flex flex-col gap-3 tabular-nums">
          <For each={moments}>
            {(moment) => (
              <div class="flex items-center gap-4">
                <dt class="w-32 shrink-0 text-text-muted">{moment.name}</dt>
                <dd class="flex flex-1 items-center gap-4 font-medium">
                  {/* The pool's colour: all but the usual fee goes there. */}
                  <span aria-hidden="true" class="h-2 flex-1 rounded-full bg-track">
                    <span
                      class="block h-full rounded-full bg-split-pool"
                      style={{ width: `${moment.fee * 100}%` }}
                    />
                  </span>
                  <span class="w-12 shrink-0 text-right">{formatPercent(moment.fee)}</span>
                </dd>
              </div>
            )}
          </For>
        </dl>
        <p class="text-text-muted">
          Everything above the {formatPercent(TRADING_FEE)} goes into the locked pool, none of it to
          the founders or Phosmo. Selling never costs extra.
        </p>
        <p class="text-text-muted">
          The tokens founders buy as part of the launch skip the sniper fee and pay only the{" "}
          {formatPercent(TRADING_FEE)}. If a founder buys more afterwards, they pay what everyone
          pays.
        </p>
      </section>

      <section class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold">Launch fee</h2>
        <p class="text-text-muted">
          Launching a token costs a flat ${LAUNCH_FEE}, paid in MON, even if the token trades
          against USDC. It goes to Phosmo. The contract holds it as an amount in MON, so it can be
          slightly more or less than ${LAUNCH_FEE} when MON's price moves. If a launch fails, you
          don't pay it. This and our {formatFee(PHOSMO_FEE)} of every trade are the only fees we
          take.
        </p>
        <p class="text-text-muted">Founders also pay for the tokens they buy at launch.</p>
      </section>

      <section class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold">Other costs</h2>
        <p class="text-text-muted">
          The network charges gas for every transaction. A large trade also moves the price against
          you, more so in a small pool. Neither goes to Phosmo. The pools run on Uniswap, which
          could add a fee of its own; today it charges none.
        </p>
      </section>
    </main>
  );
}

/** A fee's figure, which stands out from the words around it. */
function Figure(props: { children: JSX.Element }) {
  return <span class="font-medium text-text tabular-nums">{props.children}</span>;
}
