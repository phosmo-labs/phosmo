import { Meta, Title } from "@solidjs/meta";
import type { JSX } from "@solidjs/web";
import { createSignal } from "solid-js";

import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "~/components/ui/accordion";
import { Card, CardContent } from "~/components/ui/card";
import { formatCount, formatPercent } from "~/lib/format";
import { type TokenDetails, TRADING_FEE } from "~/lib/token";

import { AboutText, editsText } from "./about-text";
import {
  ActivityFilterControl,
  type ActivityFilter,
  ActivityList,
  LatestActivity,
} from "./activity-list";
import { ContractsList, contractsOf } from "./contracts-list";
import { FeeNote, FeeSplit } from "./fee-split";
import { FoundersList } from "./founders-list";
import { HoldersList } from "./holders-list";
import { lockedSummary } from "./locks";
import { PositionCard } from "./position-card";
import { PriceChart } from "./price-chart";
import { ScoreSection } from "./score-section";
import { SectionCard } from "./section-card";
import { TokenHeader } from "./token-header";
import { TokenStats } from "./token-stats";
import { TradeBar } from "./trade-bar";
import { TradeForm } from "./trade-form";

// A launched token. From 1024px two columns: the sections as cards on the
// left, the trade box beside them, which stays in view as they scroll. Below
// that one column: the chart and the score, then the other sections closed
// behind one line each, and Buy and Sell in a bar at the bottom.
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
      <TokenStats token={props.token} />
      <div class={columns}>
        <div class={column}>
          <PriceChart token={props.token} />
          <ScoreSection token={props.token} />
          <SectionCards token={props.token} />
          <SectionAccordion token={props.token} />
        </div>
        <aside aria-label="Trade" class={tradeColumn}>
          <Card class="rounded-2xl">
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

const ruled = "border-t border-border";

function SectionCards(props: { token: TokenDetails }) {
  const [filter, setFilter] = createSignal<ActivityFilter>("all");
  return (
    <div class="flex flex-col gap-6 max-lg:hidden">
      <SectionCard title="Founders" note={formatCount(props.token.founders.length)}>
        <FoundersList token={props.token} />
      </SectionCard>
      <SectionCard
        title="Activity"
        note={<ActivityFilterControl value={filter()} onChange={setFilter} />}
      >
        <ActivityList token={props.token} filter={filter()} class={ruled} />
      </SectionCard>
      <SectionCard title="Holders" note={formatCount(props.token.holders)}>
        <HoldersList token={props.token} class={ruled} />
      </SectionCard>
      <SectionCard title="Where the trading fee goes" note={<FeeNote token={props.token} />}>
        <FeeSplit token={props.token} class={ruled} />
      </SectionCard>
      <SectionCard title="About" note={editsText(props.token.edits)}>
        <AboutText token={props.token} />
      </SectionCard>
      <SectionCard title="Contracts">
        <ContractsList token={props.token} class={ruled} />
      </SectionCard>
    </div>
  );
}

function SectionAccordion(props: { token: TokenDetails }) {
  const [filter, setFilter] = createSignal<ActivityFilter>("all");
  return (
    <Accordion multiple defaultValue={["founders"]} class="mt-2 border-t border-border lg:hidden">
      <Section value="founders" title="Founders" note={lockedSummary(props.token.founders)}>
        <FoundersList token={props.token} compact />
      </Section>
      <Section value="activity" title="Activity" note={<LatestActivity token={props.token} />}>
        <ActivityFilterControl value={filter()} onChange={setFilter} />
        <ActivityList token={props.token} filter={filter()} />
      </Section>
      <Section value="holders" title="Holders" note={formatCount(props.token.holders)}>
        <HoldersList token={props.token} />
      </Section>
      <Section
        value="fees"
        title="Where the trading fee goes"
        note={`${formatPercent(TRADING_FEE)} per trade`}
      >
        <p class="text-text-muted">
          <FeeNote token={props.token} />
        </p>
        <FeeSplit token={props.token} />
      </Section>
      <Section value="about" title="About" note={editsText(props.token.edits)}>
        <AboutText token={props.token} />
      </Section>
      <Section
        value="contracts"
        title="Contracts"
        note={formatCount(contractsOf(props.token).length)}
      >
        <ContractsList token={props.token} />
      </Section>
    </Accordion>
  );
}

/** One line that opens into a section; the note says the main thing while it is closed. */
function Section(props: {
  value: string;
  title: string;
  note: JSX.Element;
  children: JSX.Element;
}) {
  return (
    <AccordionItem value={props.value}>
      <AccordionHeader render={(part) => <h2 {...part} />}>
        <AccordionTrigger class="text-base font-semibold">
          <span class="shrink-0">{props.title}</span>{" "}
          <span class="flex min-w-0 flex-1 justify-end truncate text-sm font-normal text-text-muted">
            {props.note}
          </span>
        </AccordionTrigger>
      </AccordionHeader>
      <AccordionPanel class="flex flex-col gap-4 text-text">{props.children}</AccordionPanel>
    </AccordionItem>
  );
}
