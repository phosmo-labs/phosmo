import { createMemo, createSignal, Show } from "solid-js";

import { PageMeta } from "~/components/app/page-meta";
import { Accordion } from "~/components/ui/accordion";
import { Card, CardContent } from "~/components/ui/card";
import { createPassed } from "~/lib/clock";
import { formatCount } from "~/lib/format";
import { tokenPicture } from "~/lib/link-preview";
import { type AuctionDetails, minimumReached, toMissed } from "~/lib/token";

import {
  type ActivityFilter,
  ActivityFilterControl,
  ActivityList,
  ActivityTable,
  LatestActivity,
} from "./activity-list";
import { AuctionSection } from "./auction-section";
import { BidBar } from "./bid-bar";
import { BidBox, BidPosition } from "./bid-box";
import { FoundersList } from "./founders-list";
import { lockedSummary } from "./locks";
import { RefundPage } from "./refund-page";
import { ReportButton } from "./report-button";
import { ScoreSection } from "./score-section";
import { FoldedSection, SectionCard, sideCard } from "./section-card";
import { TermsCards, TermsRows } from "./terms-sections";
import { TokenHeader } from "./token-header";
import { column, columns, tradeColumn } from "./token-page";

// A token in its auction, at the address it keeps once launched. The same
// frame as the launched page: the auction stands where the chart will, the
// bid box where the trade box will. Nobody holds the token yet, so there are
// no holders. Once the time is up below the minimum raise, the refund page
// takes over by itself.

export function AuctionPage(props: { token: AuctionDetails }) {
  const ended = createPassed(() => props.token.launchesAt);
  const missed = createMemo(() =>
    ended() && !minimumReached(props.token) ? toMissed(props.token) : undefined,
  );
  return (
    <Show when={missed()} fallback={<Running token={props.token} />}>
      {(token) => <RefundPage token={token()} />}
    </Show>
  );
}

function Running(props: { token: AuctionDetails }) {
  return (
    <>
      <PageMeta
        title={`${props.token.name} ($${props.token.ticker})`}
        description={`${props.token.name} ($${props.token.ticker}) is in the auction that sets its launch price. See its founders and their bids, what it has raised and its score so far, ${props.token.score} of 100.`}
        picture={tokenPicture(props.token)}
      />
      <TokenHeader token={props.token} />
      <div class={columns}>
        <div class={column}>
          <AuctionSection token={props.token} />
          <ScoreSection token={props.token} />
          <SectionCards token={props.token} />
          <SectionAccordion token={props.token} />
          <ReportButton class="self-center md:hidden">Report this token</ReportButton>
        </div>
        <aside aria-label="Bid" class={tradeColumn}>
          <Card class={sideCard}>
            <CardContent>
              <BidBox token={props.token} />
            </CardContent>
          </Card>
          <BidPosition token={props.token} />
        </aside>
      </div>
      <BidBar token={props.token} />
    </>
  );
}

function SectionCards(props: { token: AuctionDetails }) {
  const [filter, setFilter] = createSignal<ActivityFilter>("all");
  return (
    <div class="flex flex-col gap-6 max-lg:hidden">
      <SectionCard title="Founders" note={formatCount(props.token.founders.length)}>
        <FoundersList token={props.token} />
      </SectionCard>
      <SectionCard
        title="Activity"
        note={<ActivityFilterControl bids value={filter()} onChange={setFilter} />}
      >
        <ActivityTable token={props.token} filter={filter()} />
      </SectionCard>
      <TermsCards token={props.token} />
    </div>
  );
}

function SectionAccordion(props: { token: AuctionDetails }) {
  const [filter, setFilter] = createSignal<ActivityFilter>("all");
  return (
    <Accordion multiple defaultValue={["founders"]} class="mt-2 border-t border-border lg:hidden">
      <FoldedSection
        value="founders"
        title="Founders"
        note={lockedSummary(props.token.founders, false)}
      >
        <FoundersList token={props.token} compact />
      </FoldedSection>
      <FoldedSection
        value="activity"
        title="Activity"
        note={<LatestActivity token={props.token} />}
      >
        <ActivityFilterControl bids value={filter()} onChange={setFilter} class="-ml-0.5" />
        <ActivityList token={props.token} filter={filter()} />
      </FoldedSection>
      <TermsRows token={props.token} />
    </Accordion>
  );
}
