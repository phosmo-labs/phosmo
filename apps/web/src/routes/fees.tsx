import { Meta, Title } from "@solidjs/meta";
import type { JSX } from "@solidjs/web";
import { For } from "solid-js";

import { Fact, Facts } from "~/components/app/info-page";
import { SplitBar, SplitSwatch } from "~/components/token/split-bar";
import { formatPercent } from "~/lib/format";
import { buyFeeAfter, FIRST_BUY_FEE, LAUNCH_FEE } from "~/lib/launch-rules";
import { SNIPER_FEE_BLOCKS, TRADING_FEE } from "~/lib/token";

// What a trade and a launch cost, and who gets the money
// (docs/design/launch-rules.md and contracts.md). Instant launches only:
// what an auction costs joins once they open.

/** The default split of the trading fee, in the order of its rows. */
const split = [
  {
    share: 0.5,
    name: "founders",
    text: "To the wallets the founders named at launch.",
  },
  {
    share: 0.5,
    name: "locked pool",
    text: "Added to the pool in small parts over time, and locked there for good.",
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
          default it's split in half:
        </p>
        <div class="flex flex-col gap-1">
          <SplitBar shares={split.map((part) => part.share)} />
          <dl class="flex flex-col divide-y divide-border border-b border-border">
            <For each={split}>
              {(part, index) => (
                <div class="flex flex-col gap-1 py-3 sm:flex-row sm:gap-6">
                  <dt class="flex items-center gap-2.5 self-start font-medium sm:w-40 sm:shrink-0">
                    <SplitSwatch index={index()} />
                    {formatPercent(part.share)} {part.name}
                  </dt>
                  <dd class="text-text-muted">{part.text}</dd>
                </div>
              )}
            </For>
          </dl>
        </div>
        <p class="text-text-muted">
          Founders can choose another split before launch, from nothing to everything for the pool.
          After launch it can't change, and each token's page shows it. Phosmo takes no part of it.
        </p>
        <p class="text-text-muted">
          For example, if you buy for 100 MON, 0.5 MON is the fee: 0.25 for the founders and 0.25
          for the pool. The other 99.5 MON buys tokens.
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
                  <span aria-hidden="true" class="h-2 flex-1 rounded-full bg-track">
                    <span
                      class="block h-full rounded-full bg-split-2"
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
          Everything above the {formatPercent(TRADING_FEE)} goes into the locked pool. Selling never
          costs extra.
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
          against USDC. It goes to Phosmo and is the only fee we take. The contract holds it as an
          amount in MON, so it can be slightly more or less than ${LAUNCH_FEE} when MON's price
          moves. If a launch fails, you don't pay it.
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
