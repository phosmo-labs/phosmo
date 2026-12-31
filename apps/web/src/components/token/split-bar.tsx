import { For } from "solid-js";

import { cn } from "~/lib/cn";

// A whole split into parts, each as wide as its share. A part's colour says
// what it is: the pool is aqua and the founders together brass in every bar,
// as their signs are on the cards. People with a part each have a colour each.
// Muted, since the parts rank nothing and nothing here asks for action. The
// gap between two parts and the legend's order tell them apart without the
// colour too.

/** A number is one person among several, in the order of the bar, from 0. */
export type SplitTone = "pool" | "founders" | "wallets" | "rest" | number;

const fills = {
  /** The locked pool. */
  pool: "bg-split-pool",
  /** All of them as one part. */
  founders: "bg-split-person-1",
  /** Wallets that aren't a founder's, as one part. */
  wallets: "bg-split-person-3",
  /** What is left, or can't be chosen: everyone else, Phosmo's part. */
  rest: "bg-split-rest",
} satisfies Record<Exclude<SplitTone, number>, string>;

/** As many as a fee can be split between (`MAX_FEE_WALLETS`), so no two people share one. */
const people = [
  "bg-split-person-1",
  "bg-split-person-2",
  "bg-split-person-3",
  "bg-split-person-4",
  "bg-split-person-5",
  "bg-split-person-6",
  "bg-split-person-7",
  "bg-split-person-8",
  "bg-split-person-9",
  "bg-split-person-10",
];

const fillOf = (tone: SplitTone) => (typeof tone === "number" ? people[tone] : fills[tone]);

export type SplitPart = { share: number; tone: SplitTone };

/** Decorative: the legend has the names and figures. */
export function SplitBar(props: { parts: SplitPart[] }) {
  return (
    <div aria-hidden="true" class="flex h-2.5 gap-0.5 overflow-hidden rounded-xs">
      <For each={props.parts}>
        {(part) => (
          <span
            class={cn("h-full rounded-[2px]", fillOf(part.tone))}
            style={{ "flex-grow": part.share, "flex-basis": 0 }}
          />
        )}
      </For>
    </div>
  );
}

/** A part's colour, beside its name. */
export function SplitSwatch(props: { tone: SplitTone; class?: string }) {
  return (
    <span
      aria-hidden="true"
      class={cn("size-2.5 shrink-0 rounded-xs", fillOf(props.tone), props.class)}
    />
  );
}
