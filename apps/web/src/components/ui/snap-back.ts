/*
 * WORKAROUND for a ui-sdk bug (0.1.0-beta.26, vercel-labs/ui#2408): the
 * scroll-snap driver (`auto` on a touch screen) leaves 24px of scroll past a
 * sheet's largest snap point, so a pull up stretches it. iOS Safari bounces
 * a pull past that room back to its end, not to the snap point, and the sheet
 * stays there, 24px too high.
 * Once a finger has let go and the scroll has ended, this scrolls it back,
 * so on an iPhone it settles in two steps: the bounce, then this.
 *
 * Chrome snaps back by itself, about 350 ms after the finger lifts: its touch
 * scroll lasts until then and undoes any scroll set earlier, which is why
 * this waits for `scrollend`.
 *
 * Retest on every ui-sdk upgrade: without this ref (each line marked
 * `snap-back` in dialog.tsx and drawer.tsx), pull an open Drawer up hard on
 * an iPhone and let go. If it settles where it opened, delete this file and
 * its test, and undo those lines.
 */

import { onSettled } from "solid-js";

const sheet = '[data-open][data-driver="scroll-snap"]';

/** A ref for the Dialog or Drawer content that brings it back to its largest snap point. */
export function snapBackRef(): (el: HTMLElement) => void {
  let el: HTMLElement | undefined;
  let track: HTMLElement | undefined;

  const stop = () => {
    track?.removeEventListener("scrollend", settle);
    track = undefined;
  };

  function settle() {
    const scroller = track;
    stop();
    if (!scroller || !el?.matches(sheet)) return;
    const top = Math.max(...snapPositions(scroller));
    if (!Number.isFinite(top) || scroller.scrollTop <= top + 1) return;
    scroller.scrollTo({ top, behavior: reducedMotion() ? "instant" : "smooth" });
  }

  onSettled(() => {
    const up = (event: TouchEvent) => {
      if (event.touches.length > 0 || !el?.matches(sheet)) return;
      stop();
      track = snapContainer(el);
      track?.addEventListener("scrollend", settle);
    };
    const options = { capture: true, passive: true };
    window.addEventListener("touchstart", stop, options);
    window.addEventListener("touchend", up, options);
    window.addEventListener("touchcancel", up, options);
    return () => {
      stop();
      window.removeEventListener("touchstart", stop, options);
      window.removeEventListener("touchend", up, options);
      window.removeEventListener("touchcancel", up, options);
    };
  });

  return (node) => {
    el = node;
  };
}

function snapContainer(el: HTMLElement) {
  for (let node = el.parentElement; node; node = node.parentElement) {
    if (getComputedStyle(node).scrollSnapType !== "none") return node;
  }
  return undefined;
}

// Where each child that snaps by its start edge brings the scroll.
function snapPositions(track: HTMLElement) {
  const origin = track.getBoundingClientRect().top - track.scrollTop;
  return [...track.children]
    .filter((child) => getComputedStyle(child).scrollSnapAlign.split(" ")[0] === "start")
    .map((child) => child.getBoundingClientRect().top - origin);
}

function reducedMotion() {
  return (
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.dataset.motion === "reduced"
  );
}
