import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";

import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { ScoreBar, scoreFills, scoreLevel, scoreWords } from "~/components/ui/score-bar";
import { InfoTip } from "~/components/ui/tooltip";
import { cn } from "~/lib/cn";
import { formatCount, formatPercent } from "~/lib/format";
import { isPlainClick } from "~/lib/plain-click";
import { auctionBonus, scoreFactors } from "~/lib/score-factors";
import {
  asAuction,
  type AuctionDetails,
  foundersLocked,
  LOCKED_FROM,
  type ScoredToken,
  type ScoreFactorKey,
  scoreHref,
  type TokenDetails,
} from "~/lib/token";

import { locksSentence } from "./locks";
import { rows, SectionCard, smallPrint } from "./section-card";

// The score with what makes it up: each factor in a sentence about this
// token, and its points, then the bonus when it had an auction. An instant
// launch has no such line, since it isn't missing anything. During the
// auction it is the score so far: the bids still decide the founders' share
// and the bonus, and both say that they settle at launch.

const anchor = "score";

/**
 * Spread on a link to this section. It is a real `#score`, so it works before
 * any script runs and can be copied, but a click scrolls here and leaves the
 * address alone: a new address is a new step in history, and Back would lead
 * to the top of the token instead of the list it was opened from.
 */
export const scoreLink = {
  href: `#${anchor}`,
  onClick(event: MouseEvent) {
    const section = document.getElementById(anchor);
    if (!section || !isPlainClick(event)) return;
    event.preventDefault();
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    section.scrollIntoView({ behavior: still ? "instant" : "smooth" });
    // Tab goes on from here, as after a jump to an anchor.
    section.focus({ preventScroll: true });
  },
};

export function ScoreSection(props: { token: ScoredToken }) {
  const level = () => scoreLevel(props.token.score);
  const soFar = () => Boolean(asAuction(props.token));
  const points = () =>
    props.token.factors.reduce((sum, factor) => sum + factor.points, props.token.bonus ?? 0);
  return (
    <SectionCard
      title={soFar() ? "Score so far" : "Score"}
      anchor={anchor}
      note={
        // The bar under it says all of this to a screen reader.
        <span aria-hidden="true" class="flex items-center gap-2.5">
          <Badge variant={level() === "strong" ? "success" : "neutral"} class="gap-1.5">
            <span class={cn("size-1.5 rounded-full", scoreFills[level()])} />
            {scoreWords[level()]}
          </Badge>
          {/* On the title's baseline; the badge, a shape, is centred on the figure. */}
          <span class="self-baseline tabular-nums">
            <span class="text-xl leading-none font-semibold text-text md:text-2xl md:leading-none">
              {props.token.score}
            </span>{" "}
            / 100
          </span>
        </span>
      }
    >
      <ScoreBar value={props.token.score} class="*:data-[slot=meter-track]:h-1.5" />
      <div class="flex flex-col">
        <ul class={cn(rows, "border-t border-border")}>
          <For each={props.token.factors}>
            {(factor) => (
              <ScoreRow
                name={scoreFactors[factor.key].name}
                tip={scoreFactors[factor.key].text}
                text={factorText(factor.key, props.token)}
                open={soFar() && factor.key === "share"}
              >
                <div class="flex shrink-0 flex-col-reverse items-end gap-1.5 md:flex-row md:items-center md:gap-4">
                  <span
                    aria-hidden="true"
                    class="h-1 w-12 overflow-hidden rounded-full bg-score-track md:w-18"
                  >
                    <span
                      class="block h-full rounded-full bg-text-muted"
                      style={{ width: `${(factor.points / factor.max) * 100}%` }}
                    />
                  </span>
                  <span class="text-right font-medium tabular-nums md:w-13">
                    {factor.points}
                    <span aria-hidden="true"> / </span>
                    <span class="sr-only"> of </span>
                    {factor.max}
                  </span>
                </div>
              </ScoreRow>
            )}
          </For>
          <Show when={props.token.bonus}>
            {(bonus) => (
              <ScoreRow
                name={auctionBonus.name}
                tip={`On top of the factors, which reach 100 on their own: ${auctionBonus.used} points for the auction, and up to ${auctionBonus.spread} for bids spread across many people.`}
                text={spreadText(props.token)}
                open={soFar()}
              >
                <span class="shrink-0 text-right font-medium tabular-nums">+{bonus()}</span>
              </ScoreRow>
            )}
          </Show>
        </ul>
        <Show when={points() > props.token.score}>
          <p class="mt-3 rounded-lg bg-surface-2 px-3.5 py-2.5">
            The points add up to {points()}, but{" "}
            {foundersLocked(props.token)
              ? `a score stops at ${props.token.score}.`
              : `a score stops at ${props.token.score} unless every founder's tokens are locked for ${LOCKED_FROM} days or more.`}
          </p>
        </Show>
        <p class={cn(smallPrint, "pt-4")}>
          {soFar()
            ? "What is marked “Final at launch” settles when the auction ends. After launch the score"
            : "The score rates how this token was launched. After launch it"}{" "}
          can only go up: a founder can lengthen a lock, never shorten it. It is not advice, and it
          can't rule out a rug.
        </p>
      </div>
      <Button href={scoreHref} variant="link" size="sm" class="self-start">
        How the score works
      </Button>
    </SectionCard>
  );
}

/** A line of the score: what it is, how this token does in it, and its points. */
function ScoreRow(props: {
  name: string;
  tip: string;
  text: string;
  /** The bids can still change it; the rest is set before the auction starts. */
  open: boolean;
  children: JSX.Element;
}) {
  return (
    <li class="flex items-center justify-between gap-4 py-3 last:pb-0">
      <div class="min-w-0">
        <h3 class="flex items-center gap-1 font-medium">
          {props.name}
          <InfoTip label={`About ${props.name}`} class="-my-0.5">
            {props.tip}
          </InfoTip>
          <Show when={props.open}>
            <Badge variant="accent" class="ml-1 h-5 rounded-sm px-1.5">
              Final at launch
            </Badge>
          </Show>
        </h3>
        <p class="text-text-muted">{props.text}</p>
      </div>
      {props.children}
    </li>
  );
}

/** Each factor as it stands for a token. */
const factorText = (key: ScoreFactorKey, token: ScoredToken) =>
  token.state === "auction" ? soFarText[key](token) : launchedText[key](token);

/** How an auction's bids were spread, or are so far. */
function spreadText(token: ScoredToken): string {
  const bids = token.state === "auction" ? token : token.auction;
  if (!bids) return "";
  const { bidders, largest } = bids;
  const text = `${formatCount(bidders)} ${bidders === 1 ? "bidder" : "bidders"}; the largest put in ${formatPercent(largest)} of the total`;
  return token.state === "auction" ? `So far: ${text}` : text;
}

type FactorTexts<T> = Record<ScoreFactorKey, (token: T) => string>;

/** Those that read the same before the launch and after it. */
const setTerms = {
  locks: (token) => locksSentence(token.founders),
  declared: (token) =>
    token.founders.length === 1
      ? "1 founder, confirmed by signature"
      : `${formatCount(token.founders.length)} founders, each confirmed by signature`,
  support: (token) => {
    const pool = token.feeSplit.find((part) => part.kind === "pool");
    return pool
      ? `${formatPercent(pool.share)} of the trading fee goes back into the pool`
      : "None of the trading fee goes back into the pool";
  },
} satisfies Partial<FactorTexts<ScoredToken>>;

const sharedOut = (token: ScoredToken) =>
  token.founders.reduce((sum, founder) => sum + founder.share, 0);

const launchedText = {
  ...setTerms,
  share: (token) =>
    token.founders.length === 1
      ? `The founder holds ${formatPercent(sharedOut(token))} of the supply`
      : `The founders hold ${formatPercent(sharedOut(token))} of the supply together`,
} satisfies FactorTexts<TokenDetails>;

const soFarText = {
  ...setTerms,
  share: (token) =>
    `The ${token.founders.length === 1 ? "founder's" : "founders'"} bids have bought ${formatPercent(sharedOut(token))} of the supply so far`,
} satisfies FactorTexts<AuctionDetails>;
