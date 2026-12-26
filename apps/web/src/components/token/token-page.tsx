import { Meta, Title } from "@solidjs/meta";
import { createSignal } from "solid-js";

import { Accordion } from "~/components/ui/accordion";
import { Card, CardContent } from "~/components/ui/card";
import { formatCount } from "~/lib/format";
import type { TokenDetails } from "~/lib/token";

import {
  ActivityFilterControl,
  type ActivityFilter,
  ActivityList,
  LatestActivity,
} from "./activity-list";
import { FoundersList } from "./founders-list";
import { HoldersList } from "./holders-list";
import { lockedSummary } from "./locks";
import { MarketCard } from "./market-card";
import { PositionCard } from "./position-card";
import { PriceChart } from "./price-chart";
import { ReportButton } from "./report-button";
import { ScoreSection } from "./score-section";
import { FoldedSection, SectionCard, sideCard } from "./section-card";
import { TermsCards, TermsRows } from "./terms-sections";
import { TokenHeader } from "./token-header";
import { TradeBar } from "./trade-bar";
import { TradeForm } from "./trade-form";

// A launched token; one in its countdown has a page of its own
// (countdown-page.tsx), on the same frame. From 1024px two columns: the
// sections as cards on the left, the trade box beside them, which stays in
// view as they scroll. Below that one column: the chart and the score, then
// the other sections closed behind one line each, and Buy and Sell in a bar at
// the bottom.
//
// The sections past the score are on the page twice, as cards and as an
// accordion, and CSS shows one: which one is known before any script runs,
// so the page streams in its final layout at any width.

/** The two columns, for the loading state too. */
export const columns =
  "flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6 xl:grid-cols-[minmax(0,1fr)_25.5rem] xl:gap-8";
export const column = "flex min-w-0 flex-col gap-4 lg:gap-6";
/** Under the header, and as tall as the screen allows: a short window scrolls it. */
export const tradeColumn =
  "sticky top-20 -m-1 flex max-h-[calc(100dvh-5rem)] flex-col gap-4 overflow-y-auto p-1 max-lg:hidden";

export function TokenPage(props: { token: TokenDetails }) {
  return (
    <>
      <Title>{`${props.token.name} ($${props.token.ticker}) - Phosmo`}</Title>
      <Meta
        name="description"
        content={`${props.token.name} ($${props.token.ticker}) scores ${props.token.score} of 100 for how it was launched. See its founders and their locks, its market cap, its holders and where the trading fee goes.`}
      />
      <TokenHeader token={props.token} />
      <div class={columns}>
        <div class={column}>
          <PriceChart token={props.token} />
          <ScoreSection token={props.token} />
          <SectionCards token={props.token} />
          <SectionAccordion token={props.token} />
          <ReportButton class="self-center md:hidden">Report this token</ReportButton>
        </div>
        <aside aria-label="Trade" class={tradeColumn}>
          <Card class={sideCard}>
            <CardContent>
              <TradeForm token={props.token} />
            </CardContent>
          </Card>
          <PositionCard token={props.token} />
        </aside>
      </div>
      <TradeBar token={props.token} />
    </>
  );
}

function SectionCards(props: { token: TokenDetails }) {
  return (
    <div class="flex flex-col gap-6 max-lg:hidden">
      <SectionCard title="Founders" note={formatCount(props.token.founders.length)}>
        <FoundersList token={props.token} />
      </SectionCard>
      <MarketCard token={props.token} />
      <TermsCards token={props.token} />
    </div>
  );
}

function SectionAccordion(props: { token: TokenDetails }) {
  const [filter, setFilter] = createSignal<ActivityFilter>("all");
  return (
    <Accordion multiple defaultValue={["founders"]} class="mt-2 border-t border-border lg:hidden">
      <FoldedSection value="founders" title="Founders" note={lockedSummary(props.token.founders)}>
        <FoundersList token={props.token} compact />
      </FoldedSection>
      <FoldedSection
        value="activity"
        title="Activity"
        note={<LatestActivity token={props.token} />}
      >
        {/* The checked item, not the faint frame around it, stands on the column. */}
        <ActivityFilterControl value={filter()} onChange={setFilter} class="-ml-0.5" />
        <ActivityList token={props.token} filter={filter()} />
      </FoldedSection>
      <FoldedSection value="holders" title="Holders" note={formatCount(props.token.holders)}>
        <HoldersList token={props.token} />
      </FoldedSection>
      <TermsRows token={props.token} />
    </Accordion>
  );
}
