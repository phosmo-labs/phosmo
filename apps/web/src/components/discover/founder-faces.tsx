import { For, Show } from "solid-js";

import { Address } from "~/components/ui/address";
import { Avatar } from "~/components/ui/avatar";
import { cn } from "~/lib/cn";
import { formatCount } from "~/lib/format";
import { type Founder, foundersForCard } from "~/lib/token";

// A token's founders on a card: their pictures overlapping, each later one
// on top, every picture on a thin cut ring in the paint behind it, with a
// faint edge inside where a picture is close to that paint. Without an
// upload a founder shows the address's avatar squares.

export type FounderFacesSize = "sm" | "md";

// The ring is the paint behind the faces: the band's (`--band`, set by
// `picture-band`) or the card's surface.
const sizes = {
  sm: { list: "-space-x-1.125", face: "size-4 shadow-[0_0_0_1.5px_var(--color-surface)]" },
  md: { list: "-space-x-1.5", face: "size-5 shadow-[0_0_0_1.5px_var(--band)]" },
} satisfies Record<FounderFacesSize, { list: string; face: string }>;

/** How many faces a card shows; the name line counts the rest. */
const MAX_FACES = 3;

export type FounderFacesProps = {
  founders: Founder[];
  /** sm 16 on the card's surface (Top tokens), md 20 in the founders band. */
  size?: FounderFacesSize;
  class?: string;
};

/** Decorative: a FounderName beside it, or a count for screen readers, says who they are. */
export function FounderFaces(props: FounderFacesProps) {
  const size = () => sizes[props.size ?? "md"];
  return (
    <span aria-hidden="true" class={cn("flex shrink-0", size().list, props.class)}>
      <For each={foundersForCard(props.founders).slice(0, MAX_FACES)}>
        {(founder) => (
          <Avatar
            src={founder.picture}
            name={founder.name}
            address={founder.address}
            decorative
            class={cn(
              "after:absolute after:inset-0 after:rounded-full after:shadow-[inset_0_0_0_1px_var(--color-avatar-edge)]",
              size().face,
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
              <Address
                value={founder().address}
                copyable={false}
                size="xs"
                class="shrink-0 text-text-muted"
              />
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
