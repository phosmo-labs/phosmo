/*
 * WORKAROUND for a ui-sdk bug: https://github.com/vercel-labs/ui/issues/2005
 * (seen in 0.1.0-beta.24). Remove this file once a ui-sdk release fixes it.
 *
 * With the scroll-snap driver (`auto` on a touch screen), a sheet released
 * early glides off the screen but stays open until its track stops, about
 * 300 ms later, so a swipe up in that time brings it back. This closes it,
 * through the documented controller, as soon as it has left the screen.
 *
 * To remove: delete this file, then undo every line marked
 * `swipe-close-fix` in dialog.tsx and drawer.tsx. Check first by swiping a
 * Drawer down gently on a phone and swiping up at once: it must stay closed.
 */

import type { JSX } from "@solidjs/web";
import { createContext, onSettled, useContext } from "solid-js";

type Closable = { close(options?: { reason?: "swipe" }): boolean };

type Fix = { close(): void; dismissible(): boolean };

const SwipeClose = createContext<Fix | null>(null);

/**
 * Makes a wrapper for a Dialog or Drawer root, from its controller factory:
 * the wrapper hands the root a controller (the caller's, or one of its own)
 * and lets the content close it.
 */
export function swipeCloseFix<C extends Closable>(create: () => C) {
  return function SwipeCloseFix(props: {
    controller: C | undefined;
    dismissible: boolean | undefined;
    children: (controller: () => C) => JSX.Element;
  }) {
    const own = create();
    const controller = () => props.controller ?? own;
    const fix: Fix = {
      close: () => controller().close({ reason: "swipe" }),
      dismissible: () => props.dismissible !== false,
    };
    return <SwipeClose value={fix}>{props.children(controller)}</SwipeClose>;
  };
}

/** A ref for the Dialog or Drawer content that closes it once swiped off the screen. */
export function swipeCloseRef(): (el: HTMLElement) => void {
  const fix = useContext(SwipeClose);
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
    if (el.matches('[data-open][data-driver="scroll-snap"]') && fix?.dismissible()) {
      fix.close();
    }
  }

  return (node) => {
    // jsdom, which the component tests run in, has no IntersectionObserver.
    if (!fix || typeof IntersectionObserver === "undefined") return;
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
