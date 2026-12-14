import { For, Show } from "solid-js";

import { Address } from "~/components/ui/address";
import { Avatar } from "~/components/ui/avatar";
import { cn } from "~/lib/cn";
import { formatCount } from "~/lib/format";
import { type Founder, foundersForCard } from "~/lib/token";

// A token's founders on a card: their pictures overlapping, the lead first
// and on top with the others tucked behind it, dimmed (as in Figma,
// where the stack runs in reverse). Every picture sits on a thin cut ring in
// the paint behind it, with an edge inside it (`avatar-edge`): dark in light,
// light in dark, so a picture of any shade keeps its outline, a white one
// on a pale band or a black one on a dark band. Without an upload a founder
// shows the address's avatar squares.

type FounderFacesSize = "sm" | "md";

// The ring is the paint behind the faces: the band's (`--band`, set by
// `picture-band`) or the card's surface. A co-founder's face loses half its
// colour and takes a veil of the same paint, so it recedes into it.
const sizes = {
  sm: {
    list: "-space-x-1.125",
    face: "size-4 shadow-[0_0_0_1.5px_var(--color-surface)]",
    dim: "saturate-50 after:bg-surface/45",
  },
  md: {
    list: "-space-x-1.25",
    face: "size-4.5 shadow-[0_0_0_1.5px_var(--band)]",
    dim: "saturate-50 after:bg-(--band)/45",
  },
} satisfies Record<FounderFacesSize, { list: string; face: string; dim: string }>;

/** How many faces a card shows; the name line counts the rest. */
const MAX_FACES = 3;

/** Each face above the one after it: the lead on top. One per face shown. */
const stack = ["z-3", "z-2", "z-1"];

type FounderFacesProps = {
  founders: Founder[];
  /** sm 16 on the card's surface (Top tokens), md 18 in the founders band. */
  size?: FounderFacesSize;
  class?: string;
};

/**
 * Decorative: a FounderName beside it, or a count for screen readers, says
 * who they are. It lets the pointer through, so a click on a face reaches the
 * card's link under it (its stacking would otherwise put it on top).
 */
export function FounderFaces(props: FounderFacesProps) {
  const size = () => sizes[props.size ?? "md"];
  return (
    <span
      aria-hidden="true"
      class={cn("pointer-events-none isolate flex shrink-0", size().list, props.class)}
    >
      <For each={foundersForCard(props.founders).slice(0, MAX_FACES)}>
        {(founder, i) => (
          <Avatar
            src={founder.picture}
            name={founder.name}
            address={founder.address}
            decorative
            class={cn(
              "after:absolute after:inset-0 after:rounded-full after:shadow-[inset_0_0_0_1px_var(--color-avatar-edge)]",
              size().face,
              stack[i()],
              i() > 0 && size().dim,
            )}
          />
        )}
      </For>
    </span>
  );
}

/**
 * The lead founder by name, or by short address when unnamed, then "+N" for
 * the rest: "mossy.eth +1", "0x9c04…71ab".
 */
export function FounderName(props: { founders: Founder[]; class?: string }) {
  const lead = () => foundersForCard(props.founders)[0];
  const more = () => props.founders.length - 1;
  return (
    <Show when={lead()}>
      {(founder) => (
        <span class={cn("flex min-w-0 items-center text-xs text-text-muted", props.class)}>
          <span class="sr-only">Founders: </span>
          <Show
            when={founder().name}
            fallback={
              <Address value={founder().address} copyable={false} size="xs" class="shrink-0" />
            }
          >
            {(name) => <span class="min-w-0 truncate">{name()}</span>}
          </Show>
          <Show when={more() > 0}>
            <span class="shrink-0 whitespace-pre tabular-nums">
              <span aria-hidden="true"> +{formatCount(more())}</span>
              <span class="sr-only"> and {formatCount(more())} more</span>
            </span>
          </Show>
        </span>
      )}
    </Show>
  );
}
