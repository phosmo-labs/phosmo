// The time now, for what moves on its own: a countdown's bar, or a form that
// closes when its time is up. A time in words is a component of its own
// (components/ui: Countdown, TimeAgo, LocalTime).

import { createMemo, createSignal, onSettled } from "solid-js";

/** Unix ms, ticking each second in the browser. The server and the first render show when they ran. */
export function createNow(): () => number {
  return ticking(Date.now());
}

/**
 * The same, but 0 until the page has settled: for what changes once a moment
 * has passed. When that happens while the page is on its way, the browser
 * would look for markup the server never sent.
 */
export function createSettledNow(): () => number {
  return ticking(0);
}

function ticking(first: number): () => number {
  const [now, setNow] = createSignal(first);
  onSettled(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(timer);
  });
  return now;
}

/** Whether a moment has passed. It changes once, not each second, and never before the page has settled. */
export function createPassed(moment: () => string): () => boolean {
  const now = createSettledNow();
  return createMemo(() => now() >= Date.parse(moment()));
}
