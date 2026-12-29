import { Meta, Title } from "@solidjs/meta";
import { For } from "solid-js";

import { Fact, Facts, TextLink } from "~/components/app/info-page";
import { formatCount, formatPercent, formatPrice } from "~/lib/format";
import { FIRST_BUY_FEE, LOCK_DAYS, START_MARKET_CAP, START_PRICE } from "~/lib/launch-rules";
import { FOUNDERS_CAP, LOCKED_FROM, scoreHref, SNIPER_FEE_BLOCKS, TRADING_FEE } from "~/lib/token";
import { paths } from "~/router";

// How a launch works, in plain words: the two kinds, the locked pool, founder
// locks and the sniper fee (docs/design/launch-rules.md and contracts.md). The
// score has its own page, and what things cost is on Fees. Phosmo opens with
// instant launches only, so auctions are described as coming later: update
// both places once they open.

const steps = [
  {
    name: "The founders set the terms",
    text: "Who they are, how many tokens each of them buys, how long those stay locked and where the trading fee goes. They can also launch without buying any tokens. Every co-founder has to sign.",
  },
  {
    name: "One transaction launches the token",
    text: "It creates all 1 billion tokens, puts them in the pool and buys the founders' tokens from it. If a step fails, nothing happens.",
  },
  {
    name: "Anyone can trade",
    text: "Every buy and sell moves the price. No more tokens can ever be created.",
  },
];

export default function HowItWorksPage() {
  return (
    <main class="mx-auto flex w-full max-w-2xl flex-col gap-10 px-4 pt-8 pb-16 md:px-6 md:pt-12">
      <Title>How it works - Phosmo</Title>
      <Meta
        name="description"
        content="How a token launches on Phosmo: instant and auction launches, the locked pool, founder locks and the sniper fee."
      />
      <header class="flex flex-col gap-3">
        <h1 class="text-3xl font-semibold">How it works</h1>
        <p class="text-lg text-text-muted">
          Phosmo is a place to launch and trade community tokens. A launch's rules are set when it
          goes live, and nobody can loosen them afterwards, Phosmo included.
        </p>
      </header>

      <section class="flex flex-col gap-4">
        <h2 class="text-xl font-semibold">Two kinds of launch</h2>
        <p class="text-text-muted">Phosmo opens with instant launches only.</p>
        <Facts>
          <Fact name="Instant launch">
            The token trades from its first block, starting at about ${formatPrice(START_PRICE)}{" "}
            each. With 1 billion tokens, that makes a market cap of about $
            {formatCount(START_MARKET_CAP)}.
          </Fact>
          <Fact
            name={
              <>
                Auction launch{" "}
                <span class="text-sm font-normal text-text-muted sm:block">Coming later</span>
              </>
            }
          >
            Tokens are sold in an auction first. Trading starts after it has ended.
          </Fact>
        </Facts>
        <p class="text-text-muted">
          Market cap is the latest price times all tokens, not money in the pool. An instant
          launch's pool starts with tokens only, and the money comes from buyers.
        </p>
      </section>

      <section class="flex flex-col gap-4">
        <h2 class="text-xl font-semibold">Instant launch</h2>
        <ol class="flex flex-col gap-4">
          <For each={steps}>
            {(step, index) => (
              <li class="flex gap-4">
                <span aria-hidden="true" class="w-3 shrink-0 font-medium tabular-nums">
                  {index() + 1}
                </span>
                <div class="flex flex-col gap-1">
                  <h3 class="font-medium">{step.name}</h3>
                  <p class="text-text-muted">{step.text}</p>
                </div>
              </li>
            )}
          </For>
        </ol>
      </section>

      <section class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold">Auction launch</h2>
        <p class="text-text-muted">
          Auctions aren't open yet. This is how they will work: tokens are sold bit by bit over one
          hour, and the price follows demand. It can rise, but not fall. Your bid is a budget, spent
          evenly over the time left, and you can set the highest price you'll pay. Many people can
          get tokens, and an early bid usually pays less. A bid can't be withdrawn.
        </p>
        <p class="text-text-muted">
          After the auction, the money raised and matching tokens open the pool at the final price.
          If the auction misses the founders' minimum, every bidder can claim their whole bid back.
        </p>
      </section>

      <section class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold">The locked pool</h2>
        <p class="text-text-muted">
          Every token trades in a pool, with the token on one side and MON or USDC on the other. If
          someone could take that money out, holders would have nothing to sell into. On Phosmo the
          pool is locked for good: the contract that holds it has no function to take it out, for
          the founders or for us.
        </p>
        <p class="text-text-muted">
          The lock doesn't hold up the price. People can still sell, and a token can still lose all
          its value.
        </p>
      </section>

      <section class="flex flex-col gap-4">
        <h2 class="text-xl font-semibold">Founder locks</h2>
        <p class="text-text-muted">
          Founders buy their tokens as part of the launch, before anyone else can: at most{" "}
          {formatPercent(FOUNDERS_CAP)} of the supply between them. They can lock those tokens.
        </p>
        <Facts>
          <Fact name="Locked">
            Nothing is released for {LOCK_DAYS.min} to {LOCK_DAYS.max} days.
          </Fact>
          <Fact name="Released">
            Then the tokens are released all at once, or evenly over up to {LOCK_DAYS.maxRelease}{" "}
            days.
          </Fact>
          <Fact name="Changed later">A founder can make a lock longer, never shorter.</Fact>
          <Fact name="No lock">
            Allowed, and so is one under {LOCKED_FROM} days, but the{" "}
            <TextLink href={scoreHref}>token's score</TextLink> then stays Weak.
          </Fact>
        </Facts>
        <p class="text-text-muted">
          A lock covers only what was bought in the launch. Founders can buy more on the market like
          anyone else, and those tokens aren't locked.
        </p>
      </section>

      <section class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold">The sniper fee</h2>
        <p class="text-text-muted">
          Snipers are bots that buy in a launch's first moments, to sell to everyone who comes
          after. So buying costs far more at first: {formatPercent(FIRST_BUY_FEE)} in the launch
          block, falling evenly to the normal {formatPercent(TRADING_FEE)} over {SNIPER_FEE_BLOCKS}{" "}
          blocks, about 15 seconds. Wait those seconds and you don't pay it.
        </p>
        <p class="text-text-muted">
          The extra goes into the locked pool, not to the founders.{" "}
          <TextLink href={paths.fees()}>See all fees</TextLink>
        </p>
      </section>
    </main>
  );
}
