import { formatCount, formatPercent } from "~/lib/format";
import { type ScoredToken, TRADING_FEE } from "~/lib/token";

import { AboutText, editsText } from "./about-text";
import { ContractsList, contractsOf } from "./contracts-list";
import { FeeNote, FeeSplit } from "./fee-split";
import { FoldedSection, SectionCard } from "./section-card";

// The sections the token page ends with, before the launch and after it: where
// the trading fee goes, about and contracts. As cards from 1024px, and below that as rows of
// the page's accordion.

/** For a card's rows: a line above the first, where something else stands over them. */
const ruled = "border-t border-border";

export function TermsCards(props: { token: ScoredToken }) {
  return (
    <>
      <SectionCard title="Where the trading fee goes" note={<FeeNote token={props.token} />}>
        <FeeSplit token={props.token} class={ruled} />
      </SectionCard>
      <SectionCard title="About" note={editsText(props.token.edits)}>
        <AboutText token={props.token} />
      </SectionCard>
      <SectionCard title="Contracts">
        <ContractsList token={props.token} class={ruled} />
      </SectionCard>
    </>
  );
}

/** Inside the page's Accordion. */
export function TermsRows(props: { token: ScoredToken }) {
  return (
    <>
      <FoldedSection
        value="fees"
        title="Where the trading fee goes"
        note={formatPercent(TRADING_FEE)}
      >
        <p class="text-text-muted">
          <FeeNote token={props.token} />
        </p>
        <FeeSplit token={props.token} />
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
    </>
  );
}
