import { For } from "solid-js";

import { cn } from "~/lib/cn";

// A whole split into parts, each as wide as its share. A part's colour says
// what it is, not where it stands, so the pool is aqua and a founder brass in
// every bar, as their signs are on the cards. Muted, since the parts rank
// nothing and nothing here asks for action. The gap between two parts and the
// legend's order tell them apart without the colour too.

export type SplitTone = "pool" | "founder" | "founder-alt" | "wallet" | "rest";

const fills = {
  /** The locked pool. */
  pool: "bg-split-pool",
  founder: "bg-split-founder",
  "founder-alt": "bg-split-founder-alt",
  /** A wallet that isn't a founder's. */
  wallet: "bg-split-wallet",
  /** What is left, or can't be chosen: everyone else, Phosmo's part. */
  rest: "bg-split-rest",
} satisfies Record<SplitTone, string>;

/** Founders one after the other take turns in two shades, so neighbours differ. */
export const founderTone = (index: number): SplitTone =>
  index % 2 === 0 ? "founder" : "founder-alt";

export type SplitPart = { share: number; tone: SplitTone };

/** Decorative: the legend has the names and figures. */
export function SplitBar(props: { parts: SplitPart[] }) {
  return (
    <div aria-hidden="true" class="flex h-2.5 gap-0.5 overflow-hidden rounded-xs">
      <For each={props.parts}>
        {(part) => (
          <span
            class={cn("h-full rounded-[2px]", fills[part.tone])}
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
      class={cn("size-2.5 shrink-0 rounded-xs", fills[props.tone], props.class)}
    />
  );
}
