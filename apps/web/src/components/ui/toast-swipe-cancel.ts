/*
 * WORKAROUND for a solid-sonner bug (1.0.0, not reported yet): it ends a swipe
 * on `pointerup` only. iOS Safari cancels a swipe that starts while a toast is
 * still coming in, which left the toast stuck mid-swipe with its timer paused,
 * on screen for good. This ends a cancelled swipe as a lift would.
 *
 * Retest on every solid-sonner upgrade: without the lines marked
 * `swipe-cancel` in toast.tsx, show a toast on an iPhone and swipe it right at
 * once, while it is still coming in; try it a few times. If it always leaves,
 * by the swipe or by its timer, delete this file, its test and those lines.
 */

/** Ends swipes the browser cancels on toasts inside `el`; returns the cleanup. */
export function endCancelledSwipes(el: HTMLElement): () => void {
  const cancel = (event: PointerEvent) => {
    if (!(event.target instanceof Element)) return;
    event.target.closest("[data-sonner-toast]")?.dispatchEvent(
      new PointerEvent("pointerup", {
        bubbles: true,
        pointerId: event.pointerId,
        pointerType: event.pointerType,
        isPrimary: event.isPrimary,
      }),
    );
  };
  el.addEventListener("pointercancel", cancel);
  return () => el.removeEventListener("pointercancel", cancel);
}
