import { For, Show } from "solid-js";

import { TokenCard } from "~/components/discover/token-card";
import { sideCard } from "~/components/token/section-card";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import { ScoreBar } from "~/components/ui/score-bar";
import { cn } from "~/lib/cn";
import { MAX_TOKENS } from "~/lib/launch-draft";
import { capAfter, dollars, foundersTokens, type ScoreTip } from "~/lib/launch-plan";
import { launchesAreLive } from "~/lib/launch-service";
import { scoreFactors } from "~/lib/score-factors";
import { TOTAL_SUPPLY, type Token } from "~/lib/token";

import { useLaunchForm } from "./create-state";
import { ScoreLevel } from "./score-level";
import { TermRow } from "./term-row";
import { aboutDollars, moneyText, nameFor, shareText } from "./words";

// What the launch comes to while it is filled in: how it will look on
// Discover, what it costs, and its score. Beside the form on a wide screen,
// in the bar's sheet on a narrow one.

/** Between a card's metal and its band, for a token without a picture yet: its address will give it a colour. */
const NO_COLOR = "#8a94a3";

/** The token's card as Discover will show it. A picture of it: nothing in it can be pressed. */
export function Preview(props: { class?: string }) {
  const form = useLaunchForm();
  const plan = () => form.plan();
  const tokens = () => foundersTokens(plan());
  const token = (): Token => ({
    id: "preview",
    chain: "monad",
    address: "",
    name: plan().name || "Name",
    ticker: plan().ticker || "TICKER",
    picture: form.picture()?.src,
    color: form.picture()?.color ?? NO_COLOR,
    pair: plan().pair,
    // Over the limit there is no such launch: it stops at the most one can sell the founders.
    marketCap: capAfter(Math.min(tokens(), MAX_TOKENS), form.terms().startCap[plan().pair]),
    change1h: 0,
    change24h: 0,
    volume24h: 0n,
    holders: plan().founders.filter((founder) => founder.tokens > 0).length,
    holders24h: 0,
    score: form.score().score,
    // Later than any clock, so it reads "now" however long the page stays open.
    launchedAt: "2100-01-01T00:00:00Z",
    launch: "instant",
    lpSupport: plan().pool > 0,
    founders: plan().founders.map((founder, i) => ({
      address: founder.address,
      name: i === 0 ? "You" : undefined,
      lockDays: founder.lockDays,
      share: founder.tokens / Number(TOTAL_SUPPLY),
    })),
  });
  return (
    <div
      inert
      aria-hidden="true"
      class={cn(
        // What isn't filled in yet stands in the card in grey.
        !plan().name && "[&_h3_span:first-child]:text-text-muted",
        !plan().ticker && "[&_.fallback-metal>span]:invisible",
        props.class,
      )}
    >
      <TokenCard token={token()} />
    </div>
  );
}

/** What the wallet pays: the founders' tokens, the launch fee, and both together. */
export function CostRows() {
  const form = useLaunchForm();
  const plan = () => form.plan();
  const cost = () => form.cost();
  const tokens = () => foundersTokens(plan());
  const total = () => {
    const { MON, USDC } = cost().total;
    return USDC > 0n
      ? `${moneyText(USDC, "USDC")} + ${moneyText(MON, "MON")}`
      : moneyText(MON, "MON");
  };
  return (
    <dl class="flex flex-col gap-2.5">
      <Show when={tokens() > 0}>
        <TermRow
          label={plan().founders.length > 1 ? "Founders' tokens" : "Your tokens"}
          sub={
            form.over()
              ? undefined
              : `${aboutDollars(dollars(cost().tokens, plan().pair, form.terms().monPrice))} for ${shareText(tokens())}`
          }
        >
          {form.over() ? "Over the limit" : moneyText(cost().tokens, plan().pair)}
        </TermRow>
        <TermRow
          label="Launch fee"
          sub={aboutDollars(dollars(cost().fee, "MON", form.terms().monPrice))}
        >
          {moneyText(cost().fee, "MON")}
        </TermRow>
        <div role="presentation" class="border-t border-border" />
      </Show>
      <TermRow
        label={<span class="font-medium text-text">You pay</span>}
        sub={
          form.over()
            ? undefined
            : `${aboutDollars(cost().worth)}${tokens() > 0 ? "" : " launch fee"}, plus the network fee`
        }
      >
        {form.over() ? "–" : total()}
      </TermRow>
    </dl>
  );
}

/** The one thing that has to be said about the button until launches are open. */
export function NotLiveNote(props: { class?: string }) {
  return (
    <Show when={!launchesAreLive}>
      <p class={cn("text-text-muted", props.class)}>
        Launching isn't live yet: nothing is sent or paid.
      </p>
    </Show>
  );
}

/** The score as it would be at launch, what makes it up, and the change that would lift it most. */
export function ScoreBox() {
  const form = useLaunchForm();
  const score = () => form.score().score;
  return (
    <div class="flex flex-col gap-4">
      <div class="flex items-center justify-between gap-3">
        <h2 class="text-base font-semibold">Score at launch</h2>
        <div class="flex items-center gap-2.5 text-text-muted">
          <ScoreLevel />
          {/* The bar under it says this to a screen reader. */}
          <span aria-hidden="true" class="tabular-nums">
            <span class="text-xl leading-none font-semibold text-text">{score()}</span> / 100
          </span>
        </div>
      </div>
      <ScoreBar
        value={score()}
        aria-label="Score at launch"
        class="*:data-[slot=meter-track]:h-1.5"
      />
      <dl class="flex flex-col gap-2">
        <For each={form.score().factors} keyed={(factor) => factor.key}>
          {(factor) => (
            <div class="flex items-center justify-between gap-3">
              <dt class="text-text-muted">{scoreFactors[factor().key].name}</dt>
              <dd class="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  class="h-1 w-14 overflow-hidden rounded-full bg-score-track"
                >
                  <span
                    class="block h-full rounded-full bg-text-muted"
                    style={{ width: `${(factor().points / factor().max) * 100}%` }}
                  />
                </span>
                <span class="w-14 text-right font-medium whitespace-nowrap tabular-nums">
                  {factor().points}
                  <span aria-hidden="true"> / </span>
                  <span class="sr-only"> of </span>
                  {factor().max}
                </span>
              </dd>
            </div>
          )}
        </For>
      </dl>
      <Tip />
    </div>
  );
}

/**
 * One press does what it says, so it is a button, lifted off the card: it is
 * the quickest way to a better score. Buying is a choice of its own, so that
 * one is only a line.
 */
function Tip() {
  const form = useLaunchForm();
  const text = () => {
    const tip = form.tip();
    if (!tip) return undefined;
    switch (tip.kind) {
      case "buy":
        return "Buy and lock some of the supply";
      case "pool":
        return "Give the pool 0.2% of trades";
      case "earnings":
        return "Give the pool all you'd earn";
      case "lock": {
        if (!tip.only) return `Lock for ${tip.days} days`;
        const name = nameFor(tip.only);
        const whose = name === "You" ? "your" : `${name}'s`;
        return `Lock ${whose} tokens for ${tip.days} days too`;
      }
    }
  };
  // How much to buy, and whether to give up earnings, is not a thing to set in passing.
  const onlyTold = (tip: ScoreTip) => tip.kind === "buy" || tip.kind === "earnings";
  const gain = () => {
    const tip = form.tip();
    return tip && `${tip.kind === "buy" ? "up to " : ""}+${tip.gain}`;
  };
  const points = () => (
    <span class="tabular-nums">
      {gain()}
      <span class="sr-only"> points</span>
    </span>
  );
  return (
    <Show when={form.tip()}>
      {(tip) => (
        <Show
          when={!onlyTold(tip())}
          fallback={
            <p class="flex items-center justify-between gap-3 rounded-lg bg-surface-2 px-3 py-2">
              {text()}
              <span class="font-medium whitespace-nowrap text-success">{points()}</span>
            </p>
          }
        >
          <Button
            variant="secondary"
            onClick={() => form.applyTip()}
            class="h-auto min-h-10 w-full gap-3 px-3 py-2 text-left text-sm whitespace-normal shadow-xs *:first:w-full *:first:justify-between max-md:min-h-11"
          >
            {text()}
            {/* On its own fill: the green is too faint on a button's grey in light. */}
            <Badge variant="success" class="px-2 text-sm">
              {points()}
            </Badge>
          </Button>
        </Show>
      )}
    </Show>
  );
}

/** The score in a card of the page's right column. */
export function ScoreCard() {
  return (
    <Card class={sideCard}>
      <div class="px-(--card-inset)">
        <ScoreBox />
      </div>
    </Card>
  );
}
