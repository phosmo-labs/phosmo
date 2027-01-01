import { For, Show } from "solid-js";

import { lockupFin, lockupViewBox, lockupWordmark } from "~/brand/marks";
import { cn } from "~/lib/cn";
import { paths } from "~/router";

// The lockup in the header and footer, linking home: the fin, then the
// wordmark, in the text colour of either theme. The marks are brand files
// (~/brand).
//
// The shapes are about 11 KB, so a page carries them once: the header draws
// them, inline so they paint with it, and the footer reuses them by id. A
// separate file would be smaller still, but it arrives after the first paint
// and the logo pops in.
//
// Drawn 18px tall, one unit of the mark is one pixel, but its flat edges sit
// between pixel rows (cap tops at 1.65, baselines at 17.07), so Chromium
// gives each a half-grey row and the logo looks soft on a 1x screen. The
// hint below scales it so the cap tops land on 2 and the baselines on 17,
// whole pixels at 1x and 2x alike. Only for this size: a new size needs its
// own numbers.
const capTop = 1.647;
const baseline = 17.07;
const scale = (17 - 2) / (baseline - capTop);
const hint = { scale, shift: 17 - baseline * scale };
/** The hinted lockup's width, rounded up to a whole pixel. */
const hintedWidth = Math.ceil(Number(lockupViewBox.split(" ")[2]) * hint.scale);

/** Names the header's shapes, for the footer's `<use>`. */
const shapesId = "phosmo-lockup";

type LogoProps = {
  /** Reuse the shapes the header's logo draws instead of drawing them again.
   *  Only for a logo on a page that has the header; without it, it's blank. */
  reuse?: boolean;
  /** Only the fin below 360px, where the header's actions need the room:
   *  the box narrows to the fin (which ends at 22.3px; the wordmark starts at
   *  27.3px) and `slice` crops the wordmark off. */
  finWhenNarrow?: boolean;
  class?: string;
};

export function Logo(props: LogoProps) {
  return (
    <a
      href={paths()}
      aria-label="Phosmo"
      class={cn("inline-flex shrink-0 items-center rounded-sm text-text", props.class)}
    >
      <svg
        viewBox={`0 0 ${hintedWidth} 18`}
        preserveAspectRatio="xMinYMid slice"
        aria-hidden="true"
        class={cn("h-4.5 w-auto fill-current", props.finWhenNarrow && "max-[22.5rem]:w-6")}
        xmlns="http://www.w3.org/2000/svg"
      >
        <g transform={`translate(0 ${hint.shift}) scale(${hint.scale})`}>
          <Show when={!props.reuse} fallback={<use href={`#${shapesId}`} />}>
            <g id={shapesId}>
              <path d={lockupFin} />
              <For each={lockupWordmark}>{(d) => <path d={d} />}</For>
            </g>
          </Show>
        </g>
      </svg>
    </a>
  );
}
