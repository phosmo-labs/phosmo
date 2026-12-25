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

export function Lightbox(props: LightboxProps) {
  let trigger: HTMLButtonElement | undefined;
  const [from, setFrom] = createSignal<JSX.CSSProperties>({});
  // Where the small picture is, seen from the middle of the screen. Taken
  // again on the way out, since the window may have changed in between.
  const measure = () => {
    if (!trigger) return;
    const box = trigger.getBoundingClientRect();
    const { clientWidth, clientHeight } = document.documentElement;
    setFrom({
      "--from-x": `${box.x + box.width / 2 - clientWidth / 2}px`,
      "--from-y": `${box.y + box.height / 2 - clientHeight / 2}px`,
      "--from-size": `${box.width}px`,
    });
  };
  return (
    <SdkDialog presentation="dialog" onOpenChange={measure}>
      <SdkDialogTrigger
        ref={(el: HTMLButtonElement) => {
          trigger = el;
        }}
        aria-label={`Enlarge ${props.label}`}
        class={cn(
          "flex cursor-zoom-in transition-[filter] duration-fast hover:brightness-110",
          props.class,
        )}
      >
        {props.children}
      </SdkDialogTrigger>
      <SdkDialogBackdrop
        class={cn(
          backdrop,
          "bg-overlay-picture transition-opacity duration-slow ease-out [--overlay-blur:10px] data-ending-style:opacity-0 data-starting-style:opacity-0",
        )}
      />
      <SdkDialogContent
        aria-label={props.label}
        // Not the X: opened with a mouse it would show a focus ring in Safari.
        initialFocus="content"
        style={from()}
        class="group/lightbox fixed inset-0 m-auto size-(--size) outline-none [--size:min(30rem,100vw-2rem,100dvh-9rem)]"
      >
        {/* `tan(atan2(a, b))` divides one length by another, which `calc` can't everywhere yet. */}
        <img
          src={props.src}
          alt={props.label}
          class="size-full rounded-2xl object-cover shadow-xl transition-[translate,scale,opacity] duration-slow ease-out motion-safe:group-data-ending-style/lightbox:translate-[var(--from-x)_var(--from-y)] motion-safe:group-data-ending-style/lightbox:scale-[tan(atan2(var(--from-size),var(--size)))] motion-safe:group-data-starting-style/lightbox:translate-[var(--from-x)_var(--from-y)] motion-safe:group-data-starting-style/lightbox:scale-[tan(atan2(var(--from-size),var(--size)))] motion-reduce:group-data-ending-style/lightbox:opacity-0 motion-reduce:group-data-starting-style/lightbox:opacity-0"
        />
        <SdkDialogClose
          class="fixed top-4 right-4 rounded-full transition-opacity duration-normal group-data-ending-style/lightbox:opacity-0 group-data-starting-style/lightbox:opacity-0 md:top-6 md:right-6"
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
