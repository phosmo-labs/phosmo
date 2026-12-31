import Check from "@lucide/solid/icons/check";
import { For, Show } from "solid-js";

import { TokenPicture } from "~/components/discover/token-picture";
import { formatCount, formatFee, formatPercent } from "~/lib/format";
import { foundersTokens, type LaunchPlan } from "~/lib/launch-plan";
import type { Picture } from "~/lib/picture";
import { PLACEHOLDER_COLOR } from "~/lib/picture-color";
import { PHOSMO_FEE, TRADING_FEE } from "~/lib/token";

import { TermRow } from "./term-row";
import { WalletName } from "./wallet-name";
import { lockText, partText, shareText } from "./words";

// A plan's terms in words, for whoever is about to agree to them: the last
// look before a launch, the page that waits for signatures, and the one a
// co-founder signs on.

/** The picture a plan launches with, or its first letter. */
export function PlanPicture(props: {
  plan: LaunchPlan;
  picture?: Picture;
  size?: "sm" | "md" | "lg";
  class?: string;
}) {
  return (
    <TokenPicture
      // Without a picture the token takes a colour from its address, which it doesn't have yet.
      token={{
        address: "",
        ticker: props.plan.ticker,
        picture: props.picture?.src,
        color: props.picture?.color ?? PLACEHOLDER_COLOR,
      }}
      size={props.size}
      class={props.class}
    />
  );
}

/** "You 5%, 0x2B5A…D6cF 2.5%": breaks between the wallets, never inside one. */
function Each<T extends { id: string; address: string }>(props: {
  of: readonly T[];
  text: (wallet: T) => string;
  /** Something comes after the last one. */
  more?: boolean;
}) {
  return (
    <For each={props.of} keyed={(wallet) => wallet.id}>
      {(wallet, index) => (
        <>
          <span class="inline-block">
            <WalletName wallet={wallet()} /> {props.text(wallet())}
            {props.more || index() < props.of.length - 1 ? "," : ""}
          </span>{" "}
        </>
      )}
    </For>
  );
}

/** Everything final in three lines: share, lock and fee. */
export function TermsInShort(props: { plan: LaunchPlan }) {
  const several = () => props.plan.founders.length > 1;
  const holders = () => props.plan.founders.filter((founder) => founder.tokens > 0);
  /** The lock they all share, in words; nothing when they differ. */
  const lock = () => {
    const [first, ...others] = holders().map(lockText);
    return others.every((text) => text === first) ? first : undefined;
  };
  return (
    <dl class="flex flex-col gap-2">
      <TermRow
        label={several() ? "Founders' share" : "Your share"}
        sub={
          several() && holders().length > 0 ? (
            <Each of={holders()} text={(one) => shareText(one.tokens)} />
          ) : undefined
        }
      >
        {holders().length > 0 ? `${shareText(foundersTokens(props.plan))} of the supply` : "None"}
      </TermRow>
      <Show when={holders().length > 0}>
        <TermRow label="Lock" sub={lock() ? undefined : <Each of={holders()} text={lockText} />}>
          {lock() ?? "One for each founder"}
        </TermRow>
      </Show>
      <TermRow
        label="Trading fee"
        sub={
          <>
            {props.plan.pool > 0 ? `Pool ${partText(props.plan.pool)}, ` : ""}
            <Each of={props.plan.parts} text={(part) => partText(part.points)} more />
            Phosmo {formatFee(PHOSMO_FEE)}
          </>
        }
      >
        {formatPercent(TRADING_FEE)} of every trade
      </TermRow>
    </dl>
  );
}

/** Each founder's part of the supply and its lock. */
export function FounderTerms(props: { plan: LaunchPlan }) {
  return (
    <dl class="flex flex-col gap-2.5">
      <For each={props.plan.founders} keyed={(founder) => founder.id}>
        {(founder) => (
          <TermRow
            label={<WalletName wallet={founder()} />}
            sub={
              founder().tokens > 0
                ? `${formatCount(founder().tokens)} ${props.plan.ticker}, ${
                    founder().lockDays > 0 ? `locked ${lockText(founder())}` : "not locked"
                  }`
                : undefined
            }
          >
            {founder().tokens > 0 ? shareText(founder().tokens) : "No tokens"}
          </TermRow>
        )}
      </For>
    </dl>
  );
}

/** Where the trading fee goes, as parts of a trade. */
export function FeeTerms(props: { plan: LaunchPlan }) {
  return (
    <dl class="flex flex-col gap-2">
      <TermRow label="Back into the pool">
        {props.plan.pool > 0 ? partText(props.plan.pool) : "None"}
      </TermRow>
      <For each={props.plan.parts} keyed={(part) => part.id}>
        {(part) => (
          <TermRow label={<WalletName wallet={part()} />}>{partText(part().points)}</TermRow>
        )}
      </For>
      <TermRow label="Phosmo">{formatFee(PHOSMO_FEE)}</TermRow>
    </dl>
  );
}

const always = [
  "1 billion tokens, minted once",
  "The whole supply starts in a pool that stays locked forever",
  "Buying costs an extra fee in the first 15 seconds, against snipers. It goes to the pool",
];

/** What nobody chooses, since it is the same for every token. */
export function FixedTerms() {
  return (
    <ul class="flex flex-col gap-1.5 text-text-muted">
      <For each={always}>
        {(text) => (
          <li class="flex gap-2">
            <Check aria-hidden="true" class="mt-0.75 size-3.5 shrink-0" />
            <span>{text}</span>
          </li>
        )}
      </For>
    </ul>
  );
}
