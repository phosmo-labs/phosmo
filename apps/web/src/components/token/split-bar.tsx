import { For } from "solid-js";

import { cn } from "~/lib/cn";

// A whole split into parts, each as wide as its share. The parts are greys,
// not colours: they rank nothing, and each part's swatch and place in the
// legend beside it tie the two together.

const shades = ["bg-split-1", "bg-split-2", "bg-split-3", "bg-split-4"];
/** Past the fourth, parts keep the last shade; the gap still tells them apart. */
const shade = (index: number) => shades[Math.min(index, shades.length - 1)];

/** Decorative: the legend has the names and figures. */
export function SplitBar(props: { shares: number[] }) {
  return (
    <div aria-hidden="true" class="flex h-2.5 gap-0.5 overflow-hidden rounded-xs">
      <For each={props.shares}>
        {(share, index) => (
          <span
            class={cn("h-full rounded-[2px]", shade(index()))}
            style={{ "flex-grow": share, "flex-basis": 0 }}
          />
        )}
      </For>
    </div>
  );
}

/** A part's shade, beside its name. */
export function SplitSwatch(props: { index: number; class?: string }) {
  return (
    <span
      aria-hidden="true"
      class={cn("size-2.5 shrink-0 rounded-xs", shade(props.index), props.class)}
    />
  );
}
