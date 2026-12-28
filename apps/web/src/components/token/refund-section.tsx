import Info from "@lucide/solid/icons/info";
import { Show } from "solid-js";

import { PairAmount } from "~/components/discover/token-card";
import { Progress, ProgressLabel, ProgressValue } from "~/components/ui/progress";
import { TimeAgo } from "~/components/ui/time-ago";
import { InfoTip } from "~/components/ui/tooltip";
import { formatCount } from "~/lib/format";
import type { MissedDetails } from "~/lib/token";

import { auctionLength, percentOf } from "./countdown-section";
import { SectionCard } from "./section-card";
import { Step, steps } from "./step";

// What became of the countdown, in its place: that every bid comes back, how
// many already did, and the same three steps with how they went. Refunds have
// no deadline, so the page may be read days later: times are ages, never a
// time of day alone.

export function RefundSection(props: { token: MissedDetails }) {
  const anyBids = () => props.token.bids > 0n;
  const allClaimed = () => props.token.claimed >= props.token.bids;
  const headline = () => {
    if (!anyBids()) return "Nobody bid, so there is nothing to claim back.";
    return allClaimed()
      ? "Every bid was claimed back in full."
      : "Every bid can be claimed back in full.";
  };
  return (
    <SectionCard
      title="Refunds"
      note={
        <>
          Opened <TimeAgo from={props.token.launchesAt} />
        </>
      }
    >
      <p class="text-xl font-semibold text-balance md:text-2xl">{headline()}</p>
      <Show when={anyBids()}>
        <Progress
          size="sm"
          value={percentOf(props.token.claimed, props.token.bids)}
          // Money that is back is green from the first claim on, not only once it is all back.
          class="gap-y-2 *:data-[slot=progress-track]:order-first [&_[data-slot=progress-indicator]]:bg-success"
        >
          <ProgressLabel class="font-normal text-text-muted">
            <PairAmount value={props.token.claimed} pair={props.token.pair} /> claimed back
          </ProgressLabel>
          <ProgressValue>
            of <PairAmount value={props.token.bids} pair={props.token.pair} />
            <span class="max-md:sr-only"> in bids</span>
          </ProgressValue>
        </Progress>
      </Show>
      <ol class={steps}>
        <Step number={1} title="Bid" outcome="done">
          <Show
            when={anyBids()}
            fallback={`Nobody bid in the ${auctionLength(props.token)} auction.`}
          >
            {formatCount(props.token.bidders)} {props.token.bidders === 1 ? "bidder" : "bidders"}{" "}
            put in <PairAmount value={props.token.bids} pair={props.token.pair} /> in a{" "}
            <span class="whitespace-nowrap">{auctionLength(props.token)}</span> auction.
          </Show>
        </Step>
        <Step
          number={2}
          title="Minimum missed"
          outcome="failed"
          tip={
            <InfoTip label="About the minimum raise" class="-my-0.5">
              The founders set it before the countdown. Below it no pool opens, so the token never
              launches.
            </InfoTip>
          }
        >
          The raise ended{" "}
          <PairAmount value={props.token.minimum - props.token.raised} pair={props.token.pair} />{" "}
          short, so {props.token.ticker} didn't launch and no pool opened.
        </Step>
        <Show when={anyBids()}>
          <Step
            number={3}
            title={`Claim your ${props.token.pair} back`}
            current={!allClaimed()}
            outcome={allClaimed() ? "done" : undefined}
          >
            Every bid in full, founders' too. Nothing is deducted.
          </Step>
        </Show>
      </ol>
      <Show when={anyBids()}>
        <p class="flex gap-2.5 rounded-lg bg-surface-2 p-3.5">
          <Info aria-hidden="true" class="mt-px size-4.5 shrink-0 text-text-muted" />A refund goes
          from the auction straight to the wallet that bid. Phosmo takes no fee.
        </p>
      </Show>
    </SectionCard>
  );
}
