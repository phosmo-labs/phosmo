// The time now, for what moves on its own: a countdown's bar, or a form that
// closes when its time is up. A time in words is a component of its own
// (components/ui: Countdown, TimeAgo, LocalTime).

import { createMemo, createSignal, onSettled } from "solid-js";

/** Unix ms, ticking each second in the browser. The server and the first render show when they ran. */
export function createNow(): () => number {
  const [now, setNow] = createSignal(Date.now());
  onSettled(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(timer);
  });
  return now;
}

/**
 * Whether a moment has passed. It changes once, not each second, and never
 * before the page has settled: when the moment passes while the page is on its
 * way, the browser would look for markup the server never sent.
 */
export function createPassed(moment: () => string): () => boolean {
  const now = createNow();
  const [settled, setSettled] = createSignal(false);
  onSettled(() => {
    setSettled(true);
  });
  return createMemo(() => settled() && now() >= Date.parse(moment()));
}
