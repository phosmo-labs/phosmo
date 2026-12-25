import X from "@lucide/solid/icons/x";
import type { JSX } from "@solidjs/web";
import {
  DialogBackdrop as SdkDialogBackdrop,
  DialogClose as SdkDialogClose,
  DialogContent as SdkDialogContent,
  DialogTrigger as SdkDialogTrigger,
  Dialog as SdkDialog,
} from "@ui-sdk/solid/dialog";
import { createSignal } from "solid-js";

import { cn } from "~/lib/cn";

import { IconButton } from "./icon-button";
import { backdrop } from "./popup";

// A small picture that opens large over the blurred page: it grows out of the
// small one and goes back into it, so it is clear they are the same. The X, a
// press beside it or Escape closes it. Never a sheet: a picture is looked at,
// not worked with.

export type LightboxProps = {
  src: string;
  /** What it shows, like "Fernling's picture". */
  label: string;
  /** For the small picture's button: its size, corners and place. */
  class?: string;
  /** The small picture. */
  children: JSX.Element;
};

// `tan(atan2(a, b))` divides one length by another, which `calc` can't
// everywhere yet: the size and the corners, as the small picture has them.
// The way back takes an even pace, since `ease-out` crawls at the end.
const picture = [
  "size-full rounded-2xl object-cover shadow-xl",
  "duration-slow ease-out motion-safe:transition-[translate,scale,border-radius,box-shadow]",
  "motion-safe:in-data-starting-style:translate-x-(--from-x) motion-safe:in-data-starting-style:translate-y-(--from-y) motion-safe:in-data-starting-style:scale-[tan(atan2(var(--from-size),var(--size)))] motion-safe:in-data-starting-style:rounded-[calc(var(--from-radius)*tan(atan2(var(--size),var(--from-size))))] motion-safe:in-data-starting-style:shadow-none",
  "motion-safe:in-data-ending-style:translate-x-(--from-x) motion-safe:in-data-ending-style:translate-y-(--from-y) motion-safe:in-data-ending-style:scale-[tan(atan2(var(--from-size),var(--size)))] motion-safe:in-data-ending-style:rounded-[calc(var(--from-radius)*tan(atan2(var(--size),var(--from-size))))] motion-safe:in-data-ending-style:shadow-none",
  "in-data-ending-style:duration-normal in-data-ending-style:ease-in-out",
  "motion-reduce:transition-opacity motion-reduce:duration-normal motion-reduce:in-data-ending-style:opacity-0 motion-reduce:in-data-starting-style:opacity-0",
];

export function Lightbox(props: LightboxProps) {
  let trigger: HTMLButtonElement | undefined;
  let content: HTMLElement | undefined;
  const [from, setFrom] = createSignal<JSX.CSSProperties>({});
  // The small picture hides until the large one has landed on it again, so
  // there is only ever one.
  const [out, setOut] = createSignal(false);
  // Where the small picture is, seen from the middle of the large one, and its
  // corners. Taken again on the way out, since the window may have changed. The
  // large one's own middle counts once it is there: while it is open the page's
  // width includes a scrollbar that the picture isn't centred over.
  const measure = () => {
    const small = trigger?.firstElementChild;
    if (!small) return;
    const box = small.getBoundingClientRect();
    const { clientWidth, clientHeight } = document.documentElement;
    const large = content?.isConnected
      ? content.getBoundingClientRect()
      : { x: 0, y: 0, width: clientWidth, height: clientHeight };
    setFrom({
      "--from-x": `${box.x + box.width / 2 - large.x - large.width / 2}px`,
      "--from-y": `${box.y + box.height / 2 - large.y - large.height / 2}px`,
      "--from-size": `${box.width}px`,
      "--from-radius": getComputedStyle(small).borderTopLeftRadius,
    });
  };
  return (
    <SdkDialog
      presentation="dialog"
      onOpenChange={(open) => {
        measure();
        if (open) setOut(true);
      }}
      onOpenChangeComplete={(open) => {
        if (!open) setOut(false);
      }}
    >
      <SdkDialogTrigger
        ref={(el: HTMLButtonElement) => {
          trigger = el;
        }}
        aria-label={`Enlarge ${props.label}`}
        // The picture grows by 2px a side whatever its size: `cqw` is a hundredth of the button.
        class={cn(
          "@container flex cursor-zoom-in",
          out()
            ? "motion-safe:*:invisible"
            : "*:transition-[scale] *:duration-fast *:ease-out not-active:hover:*:scale-[tan(atan2(100cqw+4px,100cqw))]",
          props.class,
        )}
      >
        {props.children}
      </SdkDialogTrigger>
      <SdkDialogBackdrop
        class={cn(
          backdrop,
          "bg-overlay-picture transition-opacity duration-slow ease-out [--overlay-blur:10px] data-closed:duration-normal data-starting-style:opacity-0",
        )}
      />
      <SdkDialogContent
        ref={(el: HTMLElement) => {
          content = el;
        }}
        aria-label={props.label}
        // Not the X: opened with a mouse it would show a focus ring in Safari.
        initialFocus="content"
        style={from()}
        class="fixed inset-0 m-auto size-(--size) outline-none [--size:min(30rem,100vw-2rem,100dvh-9rem)]"
      >
        <img src={props.src} alt={props.label} decoding="sync" class={picture} />
        <SdkDialogClose
          class="fixed top-4 right-4 rounded-full transition-opacity duration-normal in-data-ending-style:opacity-0 in-data-starting-style:opacity-0 md:top-6 md:right-6"
          render={(part) => (
            <IconButton {...part} label="Close" variant="secondary">
              <X aria-hidden="true" />
            </IconButton>
          )}
        />
      </SdkDialogContent>
    </SdkDialog>
  );
}
