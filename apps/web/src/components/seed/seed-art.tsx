import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";

import { cn } from "~/lib/cn";
import type { Seed } from "~/lib/seed";
import { seedInk } from "~/lib/seed-color";

import { FinMark } from "./fin-mark";

// A seed's pictures: the cover on a card and the token icon beside its name.
// Without an image, each draws a placeholder rather than stretching what
// there is (icons may be low-res): the ticker on brushed metal, in the
// seed's logo colour, with the fin top right. The art is generated, so it
// stays flat: no light or shadow on the letters. A failed seed's pictures
// wash out, photo or placeholder (Figma "Failed cards").

type ArtSeed = Pick<Seed, "ticker" | "color" | "cover" | "icon">;

/** The seed's colour for each theme, as custom properties for `text-seed-ink`. */
function inkStyle(color: string): JSX.CSSProperties {
  const ink = seedInk(color);
  return { "--seed-ink-dark": ink.dark, "--seed-ink-light": ink.light };
}

const ink = "text-[light-dark(var(--seed-ink-light),var(--seed-ink-dark))]";

// 45% over the media fill, 60% less saturation: what a failed cover shows.
const washedOut = "opacity-45 saturate-40";

export type SeedCoverProps = {
  seed: ArtSeed;
  /** Washed out: the seed failed. */
  faded?: boolean;
  /** Sits on the cover, top left: the time left or the status. */
  children?: JSX.Element;
  class?: string;
};

/**
 * A card's cover, 4:3, with a 1px hairline where it meets the card body. The
 * placeholder's ticker is as large as fits: up to 29% of the cover's width,
 * smaller from five letters on (container units, so it follows the card).
 */
export function SeedCover(props: SeedCoverProps) {
  return (
    <div
      class={cn(
        "@container relative aspect-[4/3] overflow-hidden bg-surface-2 after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-cover-edge",
        props.class,
      )}
    >
      <Show
        when={props.seed.cover}
        fallback={
          <div
            aria-hidden="true"
            style={inkStyle(props.seed.color)}
            class={cn("absolute inset-0 cover-metal", ink, props.faded && washedOut)}
          >
            <FinMark class="absolute top-[5.3cqw] right-[5.3cqw] w-[14cqw]" />
            <span
              style={{ "--letters": String(Math.max(4, props.seed.ticker.length)) }}
              class="absolute bottom-[5.3cqw] left-[7cqw] origin-bottom-left -skew-x-10 text-[calc(116cqw/var(--letters))] leading-none font-extrabold tracking-[-0.02em] whitespace-nowrap"
            >
              {props.seed.ticker}
            </span>
          </div>
        }
      >
        {(src) => (
          <img
            src={src()}
            alt=""
            loading="lazy"
            decoding="async"
            class={cn("absolute inset-0 size-full object-cover", props.faded && washedOut)}
          />
        )}
      </Show>
      {props.children}
    </div>
  );
}

export type SeedIconSize = "sm" | "lg";

const iconSizes = {
  sm: "size-5 rounded-[5px] text-xs",
  lg: "size-10 rounded-[10px] text-xl",
} satisfies Record<SeedIconSize, string>;

/**
 * The token icon, square with a 1px border: a light icon on a light card or a
 * dark one on a dark card needs an edge, and any icon can land on either.
 */
export function SeedIcon(props: {
  seed: ArtSeed;
  size?: SeedIconSize;
  faded?: boolean;
  class?: string;
}) {
  return (
    <span
      aria-hidden="true"
      class={cn(
        "relative inline-flex shrink-0 overflow-hidden bg-surface-2 after:absolute after:inset-0 after:rounded-[inherit] after:border after:border-border",
        iconSizes[props.size ?? "sm"],
        props.class,
      )}
    >
      <Show
        when={props.seed.icon}
        fallback={
          <span
            style={inkStyle(props.seed.color)}
            class={cn(
              "flex size-full items-center justify-center cover-metal font-extrabold",
              ink,
              props.faded && washedOut,
            )}
          >
            <span class="-skew-x-10">{props.seed.ticker.slice(0, 1)}</span>
          </span>
        }
      >
        {(src) => (
          <img
            src={src()}
            alt=""
            loading="lazy"
            decoding="async"
            class={cn("size-full object-cover", props.faded && washedOut)}
          />
        )}
      </Show>
    </span>
  );
}
