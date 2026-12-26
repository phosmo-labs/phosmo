import { For } from "solid-js";

import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { ScoreBar, scoreFills, scoreLevel, scoreWords } from "~/components/ui/score-bar";
import { InfoTip } from "~/components/ui/tooltip";
import { cn } from "~/lib/cn";
import { formatCount, formatPercent } from "~/lib/format";
import { isPlainClick } from "~/lib/plain-click";
import { scoreFactors } from "~/lib/score-factors";
import { type ScoreFactorKey, scoreHref, type TokenDetails } from "~/lib/token";

import { locksSentence } from "./locks";
import { rows, SectionCard, smallPrint } from "./section-card";

// The score with what makes it up: each factor in a sentence about this
// token, and its points.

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

export function ScoreSection(props: { token: TokenDetails }) {
  const level = () => scoreLevel(props.token.score);
  return (
    <SectionCard
      title="Score"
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
              <li class="flex items-center justify-between gap-4 py-3 last:pb-0">
                <div class="min-w-0">
                  <h3 class="flex items-center gap-1 font-medium">
                    {scoreFactors[factor.key].name}
                    <InfoTip label={`About ${scoreFactors[factor.key].name}`} class="-my-0.5">
                      {scoreFactors[factor.key].text}
                    </InfoTip>
                  </h3>
                  <p class="text-text-muted">{factorText[factor.key](props.token)}</p>
                </div>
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
              </li>
            )}
          </For>
        </ul>
        <p class={cn(smallPrint, "pt-4")}>
          The score rates how this token was launched. After launch it can only go up: a founder can
          lengthen a lock, never shorten it. It is not advice, and it can't rule out a rug.
        </p>
      </div>
      <Button href={scoreHref} variant="link" size="sm" class="self-start">
        How the score works
      </Button>
    </SectionCard>
  );
}

/** Each factor as it stands for a token. */
const factorText = {
  share: (token) => {
    const share = token.founders.reduce((sum, founder) => sum + founder.share, 0);
    return token.founders.length === 1
      ? `The founder holds ${formatPercent(share)} of the supply`
      : `The founders hold ${formatPercent(share)} of the supply together`;
  },
  locks: (token) => locksSentence(token.founders),
  declared: (token) =>
    token.founders.length === 1
      ? "1 founder, confirmed by signature"
      : `${formatCount(token.founders.length)} founders, each confirmed by signature`,
  countdown: (token) =>
    token.auction
      ? `A ${token.auction.minutes}-minute countdown: an auction that set the launch price`
      : "Launched at once, without a countdown",
  spread: (token) =>
    token.auction
      ? `${formatCount(token.auction.bidders)} bidders; the largest put in ${formatPercent(token.auction.largest)} of the total`
      : "No countdown, so there were no bids",
  support: (token) => {
    const pool = token.feeSplit.find((part) => part.kind === "pool");
    return pool
      ? `${formatPercent(pool.share)} of the trading fee goes back into the pool`
      : "None of the trading fee goes back into the pool";
  },
} satisfies Record<ScoreFactorKey, (token: TokenDetails) => string>;
