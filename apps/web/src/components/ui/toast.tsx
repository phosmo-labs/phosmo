import { bindPersistentLayer } from "@ui-sdk/core";
import { onSettled } from "solid-js";
import { Toaster as SonnerToaster } from "solid-sonner";

// A short note after something happened, like a transaction confirming:
// `toast("Committed")`, `toast.success`, `.error`, `.loading`, or
// `toast.promise(tx, { loading, success, error })` from anywhere. The one
// <Toaster /> in App.tsx shows them. Built on solid-sonner, not ui-sdk's
// toast (docs/design/ui-component-inventory.md says why).

export { toast } from "solid-sonner";

// Sonner styles itself with a stylesheet it adds at runtime, after ours, so
// these overrides are `!important`. Its colours come from the variables in `style`.
const classNames = {
  // iOS 26 Safari fills the strip behind its toolbar with the colour of fixed
  // content that reaches below the page's bottom edge, until that content
  // leaves the page. Sonner slides a bottom toast in from below the edge and
  // out the same way when it times out, so here it rises 8px instead, inside
  // its 16px offset. A swipe down still crosses the edge, and the band goes
  // with the toast.
  toast: [
    "gap-3! font-sans! text-sm! shadow-lg select-none",
    "data-[y-position=bottom]:not-data-[mounted=true]:[--y:translateY(8px)]!",
    "data-[y-position=bottom]:data-[removed=true]:data-[front=true]:data-[swipe-out=false]:[--y:translateY(8px)]!",
  ].join(" "),
  title: "font-medium!",
  description: "text-text-muted!",
  actionButton:
    "h-7! rounded-md! border! border-border-button! bg-surface! px-2.5! text-sm! font-medium! text-text! hover:bg-surface-hover! focus-visible:outline-2! focus-visible:outline-offset-2! focus-visible:outline-focus-ring!",
  cancelButton:
    "h-7! rounded-md! bg-transparent! px-2! text-sm! font-medium! text-text-muted! hover:text-text! focus-visible:outline-2! focus-visible:outline-offset-2! focus-visible:outline-focus-ring!",
  success: "[&_[data-icon]]:text-success",
  error: "[&_[data-icon]]:text-danger-text",
  info: "[&_[data-icon]]:text-accent-text",
  loading: "[&_[data-icon]]:text-text-muted",
};

const colours = {
  "--normal-bg": "var(--color-surface)",
  "--normal-border": "var(--color-border)",
  "--normal-text": "var(--color-text)",
  "--border-radius": "var(--radius-xl)",
};

/** Shows the toasts, bottom right; across a phone's width. Once, in App.tsx. */
export function Toaster() {
  let layer: HTMLDivElement | undefined;
  // Sonner renders in the page, so an open modal dialog would cover it and
  // make it inert. A persistent top-layer wrapper keeps it above every modal
  // and its buttons pressable (ui-sdk core docs, "Overlays From Other Code").
  // While anything is in the top layer, iOS 26 Safari stops the page above
  // its tab bar and fills the rest with a solid band, so the wrapper joins it
  // only while Sonner shows a toast (its list exists only then) over another
  // popup in the top layer, which brings the band anyway. Otherwise it stays
  // in the page (`block` overrides a closed popover's display: none), where
  // Sonner's fixed list shows as on any page and screen readers keep its
  // live region.
  onSettled(() => {
    const el = layer;
    if (!el) return;
    const release = bindPersistentLayer(el);
    // A manual popover: only this code opens and closes it.
    let open = false;
    const covered = () =>
      [...document.querySelectorAll(":popover-open, :modal")].some((node) => node !== el);
    // After a popover leaves the top layer, iOS 26 Safari keeps the band
    // until that element leaves the page for at least one rendered frame. So
    // once no toast shows, the wrapper steps out for two frames (one isn't
    // rendered) and comes back. Doing it sooner would blink a showing toast.
    let stale = false;
    let place: Comment | undefined;
    let frame = 0;
    const restore = () => {
      cancelAnimationFrame(frame);
      place?.replaceWith(el);
      place = undefined;
    };
    const stepOut = () => {
      place = document.createComment("");
      el.replaceWith(place);
      frame = requestAnimationFrame(() => (frame = requestAnimationFrame(restore)));
    };
    // A popup that leaves the page closes without a toggle event, so while
    // the wrapper is up, removals anywhere count too.
    const removals = new MutationObserver(() => sync());
    const sync = () => {
      const showing = el.querySelector("[data-sonner-toaster]") !== null;
      const raise = showing && covered();
      if (raise !== open) {
        open = raise;
        if (open) {
          restore();
          el.showPopover();
          removals.observe(document.body, { childList: true, subtree: true });
        } else {
          el.hidePopover();
          removals.disconnect();
          stale = true;
        }
      }
      if (stale && !showing) {
        stale = false;
        stepOut();
      }
    };
    const toasts = new MutationObserver(sync);
    toasts.observe(el, { childList: true, subtree: true });
    // A popup opening or closing, in the top layer or out of it.
    document.addEventListener("toggle", sync, { capture: true });
    sync();
    // solid-sonner ends a swipe on pointerup only. iOS Safari cancels a swipe
    // that starts while a toast is still sliding in, which left the toast
    // stuck mid-swipe with its timer paused, on screen for good. A cancel
    // ends the swipe as a lift would.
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
    return () => {
      toasts.disconnect();
      removals.disconnect();
      document.removeEventListener("toggle", sync, { capture: true });
      el.removeEventListener("pointercancel", cancel);
      restore();
      release();
      if (open) el.hidePopover();
    };
  });
  return (
    <div
      ref={(el) => (layer = el)}
      popover="manual"
      class="inset-auto m-0 block size-0 overflow-visible border-0 bg-transparent p-0"
    >
      <SonnerToaster
        position="bottom-right"
        offset={16}
        mobileOffset={{
          // Above the BottomTabBar while it shows (base.css).
          bottom: "max(calc(var(--bottom-bar-offset, 0px) + 16px), env(safe-area-inset-bottom))",
          left: 16,
          right: 16,
        }}
        gap={8}
        style={colours}
        toastOptions={{ classNames }}
      />
    </div>
  );
}
