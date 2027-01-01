import ChartPie from "@lucide/solid/icons/chart-pie";
import Signature from "@lucide/solid/icons/signature";
import { Meta, Title } from "@solidjs/meta";
import { For, Show } from "solid-js";

import { useAuctions } from "~/components/app/auctions";
import { Fact, Facts } from "~/components/app/info-page";
import type { SignKey, SignLook } from "~/components/app/sign";
import { scoreFills, scoreLevels, scoreWords } from "~/components/ui/score-bar";
import { scoreFactors } from "~/lib/score-factors";
import { LOCKED_FROM, type ScoreFactorKey } from "~/lib/token";

// How the score works: what a card's score links to. The four things it looks
// at and an auction's bonus, without their weights, which aren't settled yet
// (docs/open-tasks.md), the three levels, and what it doesn't say. Plain
// words, no formula.

/** The factors, two with their sign on a token's card. The others have an icon and a colour of their own, only here. */
const factors: { key: ScoreFactorKey; sign: SignKey | SignLook }[] = [
  { key: "locks", sign: "locks" },
  { key: "share", sign: { Icon: ChartPie, color: "text-signal-share" } },
  { key: "support", sign: "support" },
  { key: "declared", sign: { Icon: Signature, color: "text-signal-declared" } },
];

export default function ScorePage() {
  const auctions = useAuctions();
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
        <Facts>
          <For each={factors}>
            {({ key, sign }) => (
              <Fact name={scoreFactors[key].name} sign={sign}>
                {scoreFactors[key].text}
              </Fact>
            )}
          </For>
        </Facts>
        <p class="text-text-muted">
          If a founder's tokens aren't locked for at least {LOCKED_FROM} days, the score stays Weak,
          however good the rest is.
        </p>
      </section>

      <Show when={auctions()}>
        <section class="flex flex-col gap-3">
          <h2 class="text-xl font-semibold">Instant and auction launches</h2>
          <p class="text-text-muted">
            A token can start trading at once, or after an auction in which anyone can bid. Both are
            scored on the same four things, and both can reach 100. An auction adds a small bonus,
            since anyone can join before trading starts: some of it for having one, the rest for
            bids that are spread across many people.
          </p>
        </section>
      </Show>

      <section class="flex flex-col gap-4">
        <h2 class="text-xl font-semibold">Levels</h2>
        <ul class="flex flex-col gap-2">
          <For each={scoreLevels}>
            {({ level, range }) => (
              <li class="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  class={["size-2.5 shrink-0 rounded-full", scoreFills[level]]}
                />
                <span class="w-16 font-medium">{scoreWords[level]}</span>
                <span class="text-text-muted">{range}</span>
              </li>
            )}
          </For>
        </ul>
      </section>

      <Show
        when={auctions()}
        fallback={
          <section class="flex flex-col gap-3">
            <h2 class="text-xl font-semibold">After launch</h2>
            <p class="text-text-muted">
              The score can only go up: a founder can lengthen a lock, never shorten it.
            </p>
          </section>
        }
      >
        <section class="flex flex-col gap-3">
          <h2 class="text-xl font-semibold">During an auction</h2>
          <p class="text-text-muted">
            A token still in its auction shows its score so far, since the bids decide its bonus and
            how much the founders end up with. After launch it can only go up: a founder can
            lengthen a lock, never shorten it.
          </p>
        </section>
      </Show>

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
