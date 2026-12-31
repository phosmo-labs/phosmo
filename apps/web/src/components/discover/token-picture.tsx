import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";

import { addressHue } from "~/components/ui/avatar";
import { cn } from "~/lib/cn";
import { colorFromHue, pictureInk } from "~/lib/picture-color";
import type { Token } from "~/lib/token";

// A token's picture on a card: square with rounded corners and a faint edge
// inside, so a dark picture on a dark card (or a light one on a light card)
// still has an outline. Without an upload it draws the ticker's first letter
// on brushed metal, in the token's colour (Figma "Fallback avatar").

type PictureToken = Pick<Token, "address" | "ticker" | "picture" | "color">;

/**
 * The token's colour: the one taken from its picture at upload, or one from
 * its address, so a token without a picture keeps a colour as stable as its
 * address.
 */
function pictureColor(token: Pick<Token, "address" | "color">): string {
  return token.color ?? colorFromHue(addressHue(token.address));
}

/** `--picture` for a card: its glow and its founders band read it. */
export function pictureStyle(token: Pick<Token, "address" | "color">): JSX.CSSProperties {
  return { "--picture": pictureColor(token) };
}

type TokenPictureSize = "coin" | "xs" | "sm" | "md" | "lg";

// The letter is 60 % of the picture, as Figma sets it for 80, slanted 10°.
const sizes = {
  coin: "size-5 rounded-full text-xs",
  xs: "size-9 text-[1.375rem]",
  sm: "size-10 text-2xl",
  md: "size-14 text-[2.125rem]",
  lg: "size-20 text-5xl",
} satisfies Record<TokenPictureSize, string>;

type TokenPictureProps = {
  token: PictureToken;
  /** coin 20 and round, as the pair tokens' logos are (an amount's unit), xs 36 (the table), sm 40 (the phone list), md 56 (Top tokens), lg 80 (the grid and Open auctions). */
  size?: TokenPictureSize;
  class?: string;
};

/** Decorative: the token's name always sits beside it, so its letter never selects. */
export function TokenPicture(props: TokenPictureProps) {
  const ink = () => pictureInk(pictureColor(props.token));
  return (
    <span
      aria-hidden="true"
      class={cn(
        "relative flex shrink-0 overflow-hidden rounded-md bg-surface-2 select-none after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:shadow-[inset_0_0_0_1px_var(--color-icon-edge)]",
        sizes[props.size ?? "lg"],
        props.class,
      )}
    >
      <Show
        when={props.token.picture}
        fallback={
          <span
            style={{ "--ink-light": ink().light, "--ink-dark": ink().dark }}
            class="flex size-full items-center justify-center fallback-metal leading-none font-extrabold tracking-[-0.02em] text-[light-dark(var(--ink-light),var(--ink-dark))]"
          >
            <span class="inline-block -skew-x-10">{props.token.ticker.slice(0, 1)}</span>
          </span>
        }
      >
        {(src) => (
          <img src={src()} alt="" loading="lazy" decoding="async" class="size-full object-cover" />
        )}
      </Show>
    </span>
  );
}
