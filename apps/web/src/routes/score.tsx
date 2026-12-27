import { Meta, Title } from "@solidjs/meta";
import { For } from "solid-js";

import { FAIR_FROM, STRONG_FROM } from "~/components/ui/score-bar";
import { scoreFactors } from "~/lib/score-factors";

// How the score works: what a card's score links to. The four things it looks
// at and a countdown's bonus, without their weights, which aren't settled yet
// (docs/open-tasks.md), the three levels, and what it doesn't say. Plain
// words, no formula.

const levels = [
  { name: "Strong", range: `${STRONG_FROM}–100`, dot: "bg-score-strong" },
  { name: "Fair", range: `${FAIR_FROM}–${STRONG_FROM - 1}`, dot: "bg-score-fair" },
  { name: "Weak", range: `0–${FAIR_FROM - 1}`, dot: "bg-score-weak" },
];

export default function ScorePage() {
  return (
    <main class="mx-auto flex w-full max-w-2xl flex-col gap-10 px-4 pt-8 pb-16 md:px-6 md:pt-12">
      <Title>How the score works - Phosmo</Title>
      <Meta
        name="description"
        content="Every token on Phosmo gets a score from 0 to 100 for how safely its launch is set up. See what it looks at, and what it doesn't say."
      />
      <header class="flex flex-col gap-3">
        <h1 class="text-3xl font-semibold">How the score works</h1>
        <p class="text-lg text-text-muted">
          Every token gets a score from 0 to 100 for how safely its launch is set up. It reads the
          settings the founders fixed when the launch went live.
        </p>
      </header>

      <section class="flex flex-col gap-4">
        <h2 class="text-xl font-semibold">What it looks at</h2>
        <dl class="flex flex-col divide-y divide-border border-y border-border">
          <For each={Object.values(scoreFactors)}>
            {(factor) => (
              <div class="flex flex-col gap-1 py-3 sm:flex-row sm:gap-6">
                <dt class="font-medium sm:w-40 sm:shrink-0">{factor.name}</dt>
                <dd class="text-text-muted">{factor.text}</dd>
              </div>
            )}
          </For>
        </dl>
        <p class="text-text-muted">
          If a founder's tokens aren't locked, the score stays Weak, however good the rest is.
        </p>
      </section>

      <section class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold">Instant launches and countdowns</h2>
        <p class="text-text-muted">
          A token can start trading at once, or after a countdown in which anyone can bid. Both are
          scored on the same four things, and both can reach 100. A countdown adds a small bonus,
          since anyone can join before trading starts: some of it for having one, the rest for bids
          that are spread across many people.
        </p>
      </section>

      <section class="flex flex-col gap-4">
        <h2 class="text-xl font-semibold">Levels</h2>
        <ul class="flex flex-col gap-2">
          <For each={levels}>
            {(level) => (
              <li class="flex items-center gap-2">
                <span aria-hidden="true" class={["size-2.5 shrink-0 rounded-full", level.dot]} />
                <span class="w-16 font-medium">{level.name}</span>
                <span class="text-text-muted">{level.range}</span>
              </li>
            )}
          </For>
        </ul>
      </section>

      <section class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold">During a countdown</h2>
        <p class="text-text-muted">
          A token still in its countdown shows its score so far, since the bids decide its bonus and
          how much the founders end up with. After launch it can only go up: a founder can lengthen
          a lock, never shorten it.
        </p>
      </section>

      <section class="flex flex-col gap-3">
        <h2 class="text-xl font-semibold">What it doesn't say</h2>
        <p class="text-text-muted">
          The score is about how a launch is set up, not about the token itself. It says nothing
          about its price or whether it will do well.
        </p>
      </section>
    </main>
  );
}
