/*
 * Phosmo's swipe-to-close for Dialog and Drawer sheets: a choice, not a
 * ui-sdk bug fix.
 *
 * With the scroll-snap driver (`auto` on a touch screen), a sheet released
 * early glides off the screen but stays open until its track stops, about
 * 300 ms later, so a swipe up in that time brings it back. ui-sdk means it
 * that way (https://github.com/vercel-labs/ui/issues/2005): iOS Safari draws
 * the page under its bottom toolbar, and the sheet only closes once it has
 * slid past that strip too. Out of sight, though, a sheet that comes back
 * reads as one opening by itself, so this closes it, through the documented
 * controller, as soon as it has left the screen.
 *
 * Retest on every ui-sdk upgrade while ui-sdk is in beta, since the
 * behaviour may change: swipe a Drawer down gently on an iPhone and swipe up
 * at once; it must stay closed. Then try it without this file (each line
 * marked `swipe-close` in dialog.tsx and drawer.tsx says what it replaces).
 * If the sheet stays closed anyway, ui-sdk has changed: delete this file and
 * its test, and undo those lines. If ui-sdk's first stable release (a
 * version without `-beta`) still behaves as described above, stop retesting.
 */

import type { JSX } from "@solidjs/web";
import { createContext, onSettled, useContext } from "solid-js";

type Closable = { close(options?: { reason?: "swipe" }): boolean };

type Closer = { close(): void; dismissible(): boolean };

const SwipeCloseContext = createContext<Closer | null>(null);

/**
 * Makes a wrapper for a Dialog or Drawer root, from its controller factory:
 * the wrapper hands the root a controller (the caller's, or one of its own)
 * and lets the content close it.
 */
export function swipeCloseRoot<C extends Closable>(create: () => C) {
  return function SwipeCloseRoot(props: {
    controller: C | undefined;
    dismissible: boolean | undefined;
    children: (controller: () => C) => JSX.Element;
  }) {
    const own = create();
    const controller = () => props.controller ?? own;
    const closer: Closer = {
      close: () => controller().close({ reason: "swipe" }),
      dismissible: () => props.dismissible !== false,
    };
    return <SwipeCloseContext value={closer}>{props.children(controller)}</SwipeCloseContext>;
  };
}

/** A ref for the Dialog or Drawer content that closes it once swiped off the screen. */
export function swipeCloseRef(): (el: HTMLElement) => void {
  const closer = useContext(SwipeCloseContext);
  let touching = false;
  let observer: IntersectionObserver | undefined;

  onSettled(() => {
    const down = () => (touching = true);
    const up = () => {
      touching = false;
      check();
    };
    const options = { capture: true, passive: true };
    window.addEventListener("touchstart", down, options);
    window.addEventListener("touchend", up, options);
    window.addEventListener("touchcancel", up, options);
    return () => {
      observer?.disconnect();
      window.removeEventListener("touchstart", down, options);
      window.removeEventListener("touchend", up, options);
      window.removeEventListener("touchcancel", up, options);
    };
  });

  // Only a sheet that was on the screen and was let go of counts: one rising
  // from below as it opens, or still under a finger, doesn't.
  let el: HTMLElement | undefined;
  let shown = false;
  let offScreen = false;
  function check() {
    if (!el || !shown || !offScreen || touching) return;
    shown = false;
    if (el.matches('[data-open][data-driver="scroll-snap"]') && closer?.dismissible()) {
      closer.close();
    }
  }

  return (node) => {
    // jsdom, which the component tests run in, has no IntersectionObserver.
    if (!closer || typeof IntersectionObserver === "undefined") return;
    observer?.disconnect();
    el = node;
    shown = false;
    offScreen = false;
    observer = new IntersectionObserver(([entry]) => {
      offScreen = !entry.isIntersecting;
      if (!offScreen) shown = true;
      check();
    });
    observer.observe(node);
  };
}
