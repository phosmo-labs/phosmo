import X from "@lucide/solid/icons/x";
import type { JSX } from "@solidjs/web";
import {
  DialogBackdrop as SdkDialogBackdrop,
  DialogClose as SdkDialogClose,
  DialogContent as SdkDialogContent,
  DialogTrigger as SdkDialogTrigger,
  Dialog as SdkDialog,
} from "@ui-sdk/solid/dialog";

import { cn } from "~/lib/cn";

import { IconButton } from "./icon-button";
import { backdrop } from "./popup";

// A small picture that opens large over the blurred page, in the middle, with
// a dialog's fade and slight zoom. The X, a press beside it or Escape closes
// it. Never a sheet: a picture is looked at, not worked with.

export type LightboxProps = {
  src: string;
  /** What it shows, like "Fernling's picture". */
  label: string;
  /** For the small picture's button: its size, corners and place. */
  class?: string;
  /** The small picture. */
  children: JSX.Element;
};

// As fast as a dialog. On the way out `ease-out` would spend most of the fade in
// its first moments and look rushed on a picture this large, so that one is even.
const motion = "duration-normal ease-out data-closed:ease-in-out in-data-closed:ease-in-out";

// The locked page keeps its scrollbar's room free, and `fixed` stops short of
// it. The page is blurred away here, so that room looks like a wider margin on
// the right: the picture and the X are placed in the whole window instead.
// ui-sdk's `--scrollbar-width` is wrong on phones, which have no such room.
const wholeWindow =
  "[--gutter:0px] supports-[scrollbar-gutter:stable]:pointer-fine:[--gutter:clamp(0px,var(--scrollbar-width,0px),20px)]";

export function Lightbox(props: LightboxProps) {
  return (
    <SdkDialog presentation="dialog">
      <SdkDialogTrigger
        aria-label={`Enlarge ${props.label}`}
        // Grows by 2px a side whatever its size. It goes back as soon as it is
        // pressed and stays there while the large one is open, so it is still
        // before the blur sets in.
        // `cqw` is a hundredth of the button, and `tan(atan2(a, b))` divides
        // lengths, which `calc` can't everywhere yet.
        class={cn(
          "@container flex cursor-zoom-in *:transition-[scale] *:duration-fast *:ease-out not-active:not-data-open:hover:*:scale-[tan(atan2(100cqw+4px,100cqw))]",
          props.class,
        )}
      >
        {props.children}
      </SdkDialogTrigger>
      <SdkDialogBackdrop
        class={cn(
          backdrop,
          motion,
          "bg-overlay-picture transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0",
        )}
      />
      <SdkDialogContent
        aria-label={props.label}
        // Not the X: opened with a mouse it would show a focus ring in Safari.
        initialFocus="content"
        class={cn(
          motion,
          wholeWindow,
          "fixed inset-0 right-[calc(var(--gutter)*-1)] m-auto size-[min(30rem,100vw-2rem,100dvh-9rem)] transition-opacity outline-none data-ending-style:opacity-0 data-starting-style:opacity-0",
        )}
      >
        {/* The zoom is on the picture alone: a scaled dialog would take the X out of its corner. */}
        <span
          class={cn(
            motion,
            "relative flex size-full overflow-hidden rounded-2xl shadow-xl transition-[scale] after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:shadow-[inset_0_0_0_1px_var(--color-icon-edge)] in-data-ending-style:scale-95 in-data-starting-style:scale-95",
          )}
        >
          <img src={props.src} alt={props.label} class="size-full object-cover" />
        </span>
        <SdkDialogClose
          // As far from the window's top as from its side; on a narrow screen
          // that is the picture's own margin, so their right edges line up.
          class="fixed top-[calc(--spacing(4)+var(--gutter)/2)] right-[calc(--spacing(4)-var(--gutter)/2)] rounded-xl md:top-6 md:right-[calc(--spacing(6)-var(--gutter))]"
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
