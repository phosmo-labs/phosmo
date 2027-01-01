import { createSignal } from "solid-js";

import { PageMeta } from "~/components/app/page-meta";
import { Accordion } from "~/components/ui/accordion";
import { Card, CardContent } from "~/components/ui/card";
import { formatCount } from "~/lib/format";
import { tokenPicture } from "~/lib/link-preview";
import type { MissedDetails } from "~/lib/token";

import { AboutText, editsText } from "./about-text";
import {
  type ActivityFilter,
  ActivityFilterControl,
  ActivityList,
  ActivityTable,
  LatestActivity,
} from "./activity-list";
import { ContractsList, contractsOf } from "./contracts-list";
import { FoundersList } from "./founders-list";
import { RefundBar } from "./refund-bar";
import { RefundBox } from "./refund-box";
import { RefundSection } from "./refund-section";
import { ReportButton } from "./report-button";
import { FoldedSection, SectionCard, sideCard } from "./section-card";
import { TokenHeader } from "./token-header";
import { column, columns, tradeColumn } from "./token-page";

// A token whose auction missed its minimum raise, at the address it had
// during it and on the same frame: the refunds stand where the auction was,
// the refund box where the bid box was. It never launched, so what only a
// launch settles is gone: the score, the locks and the trading fee.

export function RefundPage(props: { token: MissedDetails }) {
  return (
    <>
      <PageMeta
        title={`${props.token.name} ($${props.token.ticker})`}
        description={`${props.token.name} ($${props.token.ticker}) didn't reach its minimum raise, so it didn't launch. Every bid can be claimed back in full.`}
        picture={tokenPicture(props.token)}
      />
      <TokenHeader token={props.token} />
      <div class={columns}>
        <div class={column}>
          <RefundSection token={props.token} />
          <SectionCards token={props.token} />
          <SectionAccordion token={props.token} />
          <ReportButton class="self-center md:hidden">Report this token</ReportButton>
        </div>
        <aside aria-label="Refund" class={tradeColumn}>
          <Card class={sideCard}>
            <CardContent>
              <RefundBox token={props.token} />
            </CardContent>
          </Card>
        </aside>
      </div>
      <RefundBar token={props.token} />
    </>
  );
}

function SectionCards(props: { token: MissedDetails }) {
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
      <SectionCard title="About" note={editsText(props.token.edits)}>
        <AboutText token={props.token} />
      </SectionCard>
      <SectionCard title="Contracts">
        <ContractsList token={props.token} class="border-t border-border" />
      </SectionCard>
    </div>
  );
}

function SectionAccordion(props: { token: MissedDetails }) {
  const [filter, setFilter] = createSignal<ActivityFilter>("all");
  return (
    <Accordion multiple defaultValue={["founders"]} class="mt-2 border-t border-border lg:hidden">
      <FoldedSection value="founders" title="Founders" note={refundedSummary(props.token)}>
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
      <FoldedSection value="about" title="About" note={editsText(props.token.edits)}>
        <AboutText token={props.token} />
      </FoldedSection>
      <FoldedSection
        value="contracts"
        title="Contracts"
        note={formatCount(contractsOf(props.token).length)}
      >
        <ContractsList token={props.token} />
      </FoldedSection>
    </Accordion>
  );
}

/** How many of the founders who bid took it back: "1 of 2 claimed back". */
function refundedSummary(token: MissedDetails): string {
  const bid = token.founders.filter((founder) => founder.bid);
  if (bid.length === 0) return `${formatCount(token.founders.length)}, no bids`;
  const claimed = bid.filter((founder) => founder.refundedAt).length;
  return `${formatCount(claimed)} of ${formatCount(bid.length)} claimed back`;
}
