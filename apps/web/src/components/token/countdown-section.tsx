import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";

import { PairAmount } from "~/components/discover/token-card";
import { Countdown } from "~/components/ui/countdown";
import { LocalTime } from "~/components/ui/local-time";
import { Progress, ProgressLabel, ProgressValue } from "~/components/ui/progress";
import { InfoTip } from "~/components/ui/tooltip";
import { createNow, createPassed } from "~/lib/clock";
import { cn } from "~/lib/cn";
import {
  afterCountdown,
  type CountdownDetails,
  countdownMinutes,
  minimumReached,
  SNIPER_FEE_BLOCKS,
} from "~/lib/token";

import { AuctionChart } from "./auction-chart";
import { SectionCard } from "./section-card";

// The countdown itself, where a launched token has its chart: the time left,
// the price so far, what happens next, and what the auction must raise.

export function CountdownSection(props: { token: CountdownDetails }) {
  const now = createNow();
  const ended = createPassed(() => props.token.launchesAt);
  return (
    <SectionCard
      title="Countdown"
      note={
        <>
          <span class="max-md:hidden">
            A {auctionLength(props.token)} auction, {ended() ? "ended" : "live since"}{" "}
            <LocalTime at={ended() ? props.token.launchesAt : props.token.startsAt} />
          </span>
          <span class="md:hidden">
            Auction, {ended() ? "ended" : "launches"} <LocalTime at={props.token.launchesAt} />
          </span>
        </>
      }
    >
      <Countdown
        to={props.token.launchesAt}
        clock
        ended={<ClockOver token={props.token} />}
        suffix={
          <span class="ml-2.5 text-lg font-normal tracking-normal text-text-muted">
            left<span class="max-md:sr-only"> until launch</span>
          </span>
        }
        class="text-5xl leading-none font-semibold md:text-[3.5rem]"
      />
      <AuctionChart token={props.token} now={now()} ended={ended()} />
      <ol class="grid max-md:divide-y max-md:divide-border md:mt-1 md:grid-cols-3 md:gap-4">
        <Step number={1} title="Bid" current={!ended()}>
          Your {props.token.pair} buys {props.token.ticker} bit by bit until launch. Early bids
          usually pay less.
        </Step>
        <Step
          number={2}
          current={ended() && minimumReached(props.token)}
          title={
            <>
              Launch at <LocalTime at={props.token.launchesAt} />
            </>
          }
          tip={
            <InfoTip label="About the launch" class="-my-0.5">
              The pool is locked for good, so nobody can pull the liquidity out. In its first{" "}
              {SNIPER_FEE_BLOCKS} blocks buying costs an extra fee, which goes into the pool.
            </InfoTip>
          }
        >
          The raised {props.token.pair} and matching {props.token.ticker} open the locked pool, at
          the last price.
        </Step>
        <Step number={3} title="Claim and trade">
          Claim your {props.token.ticker} and any {props.token.pair} left over. Trading is open.
        </Step>
      </ol>
      <MinimumRaise token={props.token} ended={ended()} />
    </SectionCard>
  );
}

/** The auction's length before the word: "30-minute", "4-hour"; "90-minute" where the hours aren't whole. */
function auctionLength(token: CountdownDetails) {
  const minutes = countdownMinutes(token);
  return minutes % 60 === 0 ? `${minutes / 60}-hour` : `${minutes}-minute`;
}

/**
 * In the clock's place once it has run out. A word doesn't carry a clock's
 * size, so it takes the figures' and says what comes next, in the clock's
 * height: nothing under it moves.
 */
function ClockOver(props: { token: CountdownDetails }) {
  return (
    <span class="flex min-h-12 flex-col justify-center whitespace-normal md:min-h-14">
      <span class="text-2xl leading-7">{afterCountdown(props.token)}</span>
      <span class="text-sm leading-5 font-normal tracking-normal text-text-muted">
        {minimumReached(props.token)
          ? "Bidding has ended, and the pool opens next."
          : "It didn't reach its minimum raise."}
      </span>
    </span>
  );
}

/** One of the three stages; the current one carries the accent. */
function Step(props: {
  number: number;
  title: JSX.Element;
  tip?: JSX.Element;
  current?: boolean;
  children: JSX.Element;
}) {
  return (
    <li
      aria-current={props.current ? "step" : undefined}
      class={cn(
        "flex flex-col gap-1.5 max-md:py-3 max-md:first:pt-0 max-md:last:pb-0 md:border-t-2 md:pt-3.5",
        props.current ? "md:border-accent" : "md:border-border",
      )}
    >
      <div class="flex items-center gap-2 font-medium">
        <span
          aria-hidden="true"
          class={cn(
            "flex size-5 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
            props.current
              ? "bg-accent text-accent-fg"
              : "text-text-muted inset-ring inset-ring-border-strong",
          )}
        >
          {props.number}
        </span>
        <h3>{props.title}</h3>
        {props.tip}
      </div>
      <p class="text-text-muted max-md:pl-7">{props.children}</p>
    </li>
  );
}

/** Whether bids can come back: only a missed minimum refunds them (docs/design/launch-rules.md). */
function refundRule(token: CountdownDetails, ended: boolean): string {
  if (token.minimum === undefined)
    return "The token can launch whatever it raises. What a bid has spent isn't refunded.";
  if (minimumReached(token))
    return "The minimum is reached, so the token can launch. What a bid has spent isn't refunded.";
  return ended
    ? "The minimum wasn't reached, so every bid can be claimed back in full."
    : "If the minimum isn't reached, every bid can be claimed back in full.";
}

/** What it must raise to launch, how far it is, and what that means for the bids. */
function MinimumRaise(props: { token: CountdownDetails; ended: boolean }) {
  return (
    <div class="flex flex-col gap-2 rounded-lg bg-surface-2 p-3.5">
      <Show when={props.token.minimum} fallback={<p class="font-medium">No minimum raise</p>}>
        {(minimum) => (
          <Progress size="sm" value={percentOf(props.token.raised, minimum())}>
            <ProgressLabel>Minimum raise</ProgressLabel>
            <ProgressValue class="font-medium text-text">
              {/* The bar reads its own percentage; this is what it stands for. */}
              <PairAmount
                value={props.token.raised}
                pair={props.token.pair}
                unitClass="sr-only"
              />{" "}
              of <PairAmount value={minimum()} pair={props.token.pair} />
            </ProgressValue>
          </Progress>
        )}
      </Show>
      <p class="text-text-muted">{refundRule(props.token, props.ended)}</p>
    </div>
  );
}

/** A part of a whole in percent, 100 at most: the bar is full once it is reached. */
const percentOf = (value: bigint, of: bigint) => Math.min(100, Number((value * 1000n) / of) / 10);
