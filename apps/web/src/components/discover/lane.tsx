import ChevronLeft from "@lucide/solid/icons/chevron-left";
import ChevronRight from "@lucide/solid/icons/chevron-right";
import type { JSX } from "@solidjs/web";
import { children, createSignal, onSettled, Show } from "solid-js";

import { IconButton } from "~/components/ui/icon-button";
import { cn } from "~/lib/cn";

// A lane: one row of cards above Discover's grid, under a heading, that
// scrolls sideways. On a wide screen two arrow buttons at the heading's end
// page through it, each turned off at its end; on a phone it swipes, card by
// card, out to the screen's edges. The row fades out at its end until it is
// scrolled all the way, and at its start only while it scrolls: at rest a
// card is snapped there (`cut-fade-x`). It shows Launching soon, or Top
// tokens while countdowns are off.

type LaneProps = {
  title: string;
  /** Beside the title in muted text: the count, or what the lane is sorted by. */
  note?: JSX.Element;
  /** An info button after the note. */
  info?: JSX.Element;
  /** How many cards fit across a 1280 page: before the browser measures, arrows show for more. */
  fit: number;
  count: number;
  /** The cards, each an `<li>` with its width and `snap-start`. */
  children: JSX.Element;
  /** The list's own classes, like a wider gap. */
  listClass?: string;
  class?: string;
};

export function Lane(props: LaneProps) {
  // Resolved once: Show's check and the slot would each build it again.
  const note = children(() => props.note);
  let list: HTMLUListElement | undefined;
  const [measured, setMeasured] = createSignal(false);
  const [atStart, setAtStart] = createSignal(true);
  const [atEnd, setAtEnd] = createSignal(false);
  const [scrolling, setScrolling] = createSignal(false);
  let settle: ReturnType<typeof setTimeout> | undefined;

  // scrollLeft runs negative right to left: its size is the distance in.
  const measure = () => {
    if (!list) return;
    const left = Math.abs(list.scrollLeft);
    setAtStart(left < 1);
    setAtEnd(left + list.clientWidth >= list.scrollWidth - 1);
    setMeasured(true);
  };

  // Scrolling until no scroll event has come for a moment, which also
  // covers the snap that ends it.
  const onScroll = () => {
    measure();
    setScrolling(true);
    clearTimeout(settle);
    settle = setTimeout(() => setScrolling(false), 150);
  };

  onSettled(() => {
    measure();
    const observer = new ResizeObserver(measure);
    if (list) observer.observe(list);
    return () => {
      observer.disconnect();
      clearTimeout(settle);
    };
  });

  const arrows = () => (measured() ? !(atStart() && atEnd()) : props.count > props.fit);

  // A page at a time; snapping lines the first card up with the start.
  const page = (forward: boolean) => {
    if (!list) return;
    const rtl = getComputedStyle(list).direction === "rtl";
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollBy({
      left: (forward !== rtl ? 1 : -1) * list.clientWidth,
      behavior: still ? "instant" : "smooth",
    });
  };

  return (
    <section class={cn("flex flex-col gap-5", props.class)}>
      <div class="flex h-8 items-center justify-between gap-4">
        <div class="flex min-w-0 items-center gap-2">
          <h2 class="flex min-w-0 items-baseline gap-2">
            <span class="truncate text-lg font-semibold md:text-xl">{props.title}</span>
            <Show when={note()}>
              <span class="shrink-0 text-[0.875rem] font-normal text-text-muted tabular-nums md:text-base">
                {note()}
              </span>
            </Show>
          </h2>
          {props.info}
        </div>
        <Show when={arrows()}>
          <div class="flex shrink-0 gap-2 max-md:hidden">
            {/* Focusable when off, so focus stays put at either end. */}
            <IconButton
              label="Previous"
              variant="outline"
              size="sm"
              disabled={atStart()}
              focusableWhenDisabled
              onClick={() => page(false)}
            >
              <ChevronLeft class="rtl:-scale-x-100" />
            </IconButton>
            <IconButton
              label="Next"
              variant="outline"
              size="sm"
              disabled={measured() && atEnd()}
              focusableWhenDisabled
              onClick={() => page(true)}
            >
              <ChevronRight class="rtl:-scale-x-100" />
            </IconButton>
          </div>
        </Show>
      </div>
      {/* The padding leaves room for a lifted card's shadow and focus ring; the
          negative margin keeps the cards in line with the page. The fade is
          wider than the gutter; the snap padding stays the gutter's, so the
          cards still line up with the page. */}
      <ul
        ref={(el) => (list = el)}
        onScroll={onScroll}
        data-cut-start={scrolling() && !atStart() ? "" : undefined}
        data-cut-end={atEnd() ? undefined : ""}
        class={cn(
          "-mx-4 -my-4 flex snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-3 overflow-x-auto overscroll-x-contain px-4 py-4 cut-fade-x md:gap-6",
          props.listClass,
        )}
      >
        {props.children}
      </ul>
    </section>
  );
}
