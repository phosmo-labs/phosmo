import { bindPersistentLayer } from "@ui-sdk/core";
import { onSettled } from "solid-js";
import { Toaster as SonnerToaster } from "solid-sonner";

// A short note after something happened, like a transaction confirming:
// `toast("Committed")`, `toast.success`, `.error`, `.loading`, or
// `toast.promise(tx, { loading, success, error })` from anywhere. The one
// <Toaster /> in App.tsx shows them. Built on solid-sonner; toast-sdk.tsx is
// ui-sdk's version, kept on /dev/ui for comparison.

export { toast } from "solid-sonner";

// Sonner styles itself with a stylesheet it adds at runtime, after ours, so
// these overrides are `!important`. Its colours come from the variables in `style`.
const classNames = {
  toast: "gap-3! font-sans! text-sm! shadow-lg select-none",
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
  onSettled(() => {
    if (!layer) return;
    layer.showPopover();
    const release = bindPersistentLayer(layer);
    return () => {
      release();
      layer?.hidePopover();
    };
  });
  return (
    <div
      ref={(el) => (layer = el)}
      popover="manual"
      class="inset-auto m-0 size-0 overflow-visible border-0 bg-transparent p-0"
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
