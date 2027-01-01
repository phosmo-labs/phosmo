import ChevronLeft from "@lucide/solid/icons/chevron-left";
import ChevronRight from "@lucide/solid/icons/chevron-right";
import type { JSX } from "@solidjs/web";
import { children, createSignal, onSettled, Show } from "solid-js";

import { Button } from "~/components/ui/button";
import { IconButton } from "~/components/ui/icon-button";
import { cn } from "~/lib/cn";

// A lane: one row of cards above Discover's grid, under a heading, that
// scrolls sideways, with a link to the page that has all of them, if there is
// one. On a wide screen two arrow buttons at the heading's end
// page through it, each turned off at its end; on a phone it swipes, card by
// card, out to the screen's edges. Each end of the row fades while there is
// more beyond it (`cut-fade-x`). It shows Open auctions, or Top tokens
// while auctions are off. With a mouse the row also drags: past a few
// pixels it follows the pointer (snapping off, so it doesn't fight), the
// click that ends a drag opens nothing, and on release it glides to the
// nearest card. Touch keeps its own swipe.

type LaneProps = {
  title: string;
  /** Beside the title in muted text: the count, or what the lane is sorted by. */
  note?: JSX.Element;
  /** An info button after the note. */
  info?: JSX.Element;
  /** The page that has all of them, linked as "View all" at the heading's end. */
  all?: { href: string; /** What they are, for screen readers: "open auctions". */ of: string };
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
  // The distance in from the start: scrollLeft runs negative right to left.
  // A bounce past either end (iOS) counts as that end, so the fades hold.
  const measure = () => {
    if (!list) return;
    const rtl = getComputedStyle(list).direction === "rtl";
    const left = rtl ? -list.scrollLeft : list.scrollLeft;
    setAtStart(left < 1);
    setAtEnd(left + list.clientWidth >= list.scrollWidth - 1);
    setMeasured(true);
  };

  onSettled(() => {
    measure();
    const observer = new ResizeObserver(measure);
    if (list) observer.observe(list);
    return () => observer.disconnect();
  });

  // Mouse dragging. Under the threshold a press stays a click on the card.
  const DRAG_THRESHOLD = 5;
  let drag: { pointer: number; x: number; left: number; moved: boolean } | undefined;
  const [dragging, setDragging] = createSignal(false);

  const onPointerDown = (event: PointerEvent) => {
    if (!list || event.pointerType !== "mouse" || event.button !== 0) return;
    // A press during a glide catches the row where it is, as a touch does,
    // and counts as a drag: its release settles and opens no card.
    const gliding = Boolean(stopSettling);
    if (gliding) {
      stopSettling?.(true);
      list.scrollTo({ left: list.scrollLeft, behavior: "instant" });
      list.setPointerCapture(event.pointerId);
    }
    drag = { pointer: event.pointerId, x: event.clientX, left: list.scrollLeft, moved: gliding };
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!list || !drag || event.pointerId !== drag.pointer) return;
    const dx = event.clientX - drag.x;
    if (!drag.moved) {
      if (Math.abs(dx) < DRAG_THRESHOLD) return;
      drag.moved = true;
      list.setPointerCapture(event.pointerId);
      getSelection()?.removeAllRanges();
      setDragging(true);
    }
    // The same in right to left: scrollLeft falls toward the start there too.
    list.scrollLeft = drag.left - dx;
  };

  const onPointerEnd = (event: PointerEvent) => {
    if (!list || !drag || event.pointerId !== drag.pointer) return;
    const moved = drag.moved;
    drag = undefined;
    if (!moved) return;
    // The click this release fires would open the card under the pointer.
    list.addEventListener("click", (click) => click.preventDefault(), {
      capture: true,
      once: true,
    });
    settle();
  };

  // Glide to the nearest place a card lines up with the row's start. Cards
  // near the end can't reach it, so their place is the end itself: a drag
  // that ends there stays there instead of pulling back to a card. Snapping
  // stays off until the glide arrives: the drag's own scrolling ends with a
  // scrollend too, and snapping turned on mid-glide jumps. A new press stops
  // the glide where it is.
  let stopSettling: ((keepDragging?: boolean) => void) | undefined;
  const settle = () => {
    if (!list) return;
    const row = list;
    const style = getComputedStyle(row);
    const rtl = style.direction === "rtl";
    const box = row.getBoundingClientRect();
    const start = rtl
      ? box.right - parseFloat(style.scrollPaddingRight)
      : box.left + parseFloat(style.scrollPaddingLeft);
    const max = row.scrollWidth - row.clientWidth;
    const [low, high] = rtl ? [-max, 0] : [0, max];
    const current = row.scrollLeft;
    let nearest = Number.POSITIVE_INFINITY;
    for (const card of row.children) {
      const edge = card.getBoundingClientRect();
      const target = Math.min(
        high,
        Math.max(low, current + (rtl ? edge.right : edge.left) - start),
      );
      if (Math.abs(target - current) < Math.abs(nearest)) nearest = target - current;
    }
    if (!Number.isFinite(nearest) || Math.abs(nearest) < 1) {
      setDragging(false);
      return;
    }
    const target = current + nearest;
    const arrived = () => {
      if (Math.abs(row.scrollLeft - target) < 1) stopSettling?.();
    };
    const fallback = setTimeout(() => stopSettling?.(), 1000);
    stopSettling = (keepDragging) => {
      row.removeEventListener("scrollend", arrived);
      clearTimeout(fallback);
      stopSettling = undefined;
      if (!keepDragging) setDragging(false);
    };
    row.addEventListener("scrollend", arrived);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollTo({ left: target, behavior: still ? "instant" : "smooth" });
    if (still) stopSettling();
  };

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
        <div class="flex min-w-0 items-center gap-1.5">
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
        <div class="flex shrink-0 items-center gap-5">
          <Show when={props.all}>
            {(all) => (
              <Button href={all().href} variant="link" size="sm" class="gap-1">
                View all
                <span class="sr-only"> {all().of}</span>
                <ChevronRight aria-hidden="true" class="-mr-1 size-4 rtl:-scale-x-100" />
              </Button>
            )}
          </Show>
          <Show when={arrows()}>
            <div class="flex gap-2 max-md:hidden">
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
      </div>
      {/* The padding leaves room for a lifted card's shadow and focus ring; the
          negative margin keeps the cards in line with the page, and the snap
          padding lines the first card up with it. The gap is at least that
          1rem gutter, so a snapped card's neighbour sits wholly outside the
          row, not a sliver in the gutter. Each end fades while there is more
          beyond it, as wide as the gutter: at rest only a card cut at the
          row's edge fades, never one inside the page. */}
      <ul
        ref={(el) => (list = el)}
        onScroll={measure}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        // A card is a link: the browser would drag the link itself instead.
        onDragStart={(event) => event.preventDefault()}
        data-dragging={dragging() ? "" : undefined}
        data-cut-start={atStart() ? undefined : ""}
        data-cut-end={atEnd() ? undefined : ""}
        class={cn(
          "-mx-4 -my-4 flex snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-4 overflow-x-auto overscroll-x-contain px-4 py-4 cut-fade-x select-none data-dragging:cursor-grabbing data-dragging:snap-none data-dragging:select-none data-dragging:*:pointer-events-none md:gap-6",
          props.listClass,
        )}
      >
        {props.children}
      </ul>
    </section>
  );
}
