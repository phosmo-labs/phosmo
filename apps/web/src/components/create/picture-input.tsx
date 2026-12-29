import ImagePlus from "@lucide/solid/icons/image-plus";
import Pencil from "@lucide/solid/icons/pencil";
import X from "@lucide/solid/icons/x";
import { createSignal, Show } from "solid-js";

import { FileInput, FileInputDropzone, FileInputTrigger } from "~/components/ui/file-input";
import { IconButton } from "~/components/ui/icon-button";
import { Spinner } from "~/components/ui/spinner";
import { cn } from "~/lib/cn";
import {
  type Picture,
  PICTURE_MAX_BYTES,
  PICTURE_MIN,
  PICTURE_TYPES,
  type PictureProblem,
  readPicture,
} from "~/lib/picture";

// Choosing a token's picture: with the system's picker, by dropping it, or by
// pasting it anywhere on the page. The browser checks and crops it
// (lib/picture.ts); a file that won't do leaves the old picture in place, and
// `onProblem` says why, for the page to show where it has room.

/** Stays on one line. */
const sizeText = (width: number, height: number) => `${width}\u00a0×\u00a0${height}`;

const problemText = (found: PictureProblem) =>
  found.problem === "small"
    ? `That picture is ${sizeText(found.width, found.height)}. It needs at least ${sizeText(PICTURE_MIN, PICTURE_MIN)}.`
    : "That file can't be read as a picture. Try a PNG, JPG or WebP.";

const rejectText = (reasons: string[]) =>
  reasons.includes("file-too-large")
    ? `That picture is over ${PICTURE_MAX_BYTES / 1_000_000} MB.`
    : "Use a PNG, JPG or WebP picture.";

type PictureInputProps = {
  picture?: Picture;
  onChange: (picture: Picture | undefined) => void;
  /** What is wrong with the last file; nothing once one was fine. */
  onProblem: (text: string | undefined) => void;
  invalid?: boolean;
  /** Its size. */
  class?: string;
};

export function PictureInput(props: PictureInputProps) {
  const [reading, setReading] = createSignal(false);
  let box: HTMLDivElement | undefined;

  const take = async (file: File) => {
    setReading(true);
    props.onProblem(undefined);
    const read = await readPicture(file);
    setReading(false);
    if ("problem" in read) props.onProblem(problemText(read));
    else props.onChange(read);
  };

  return (
    <FileInput
      // Its box stands aside, so the picture sits in the page's own grid.
      class="contents"
      accept={PICTURE_TYPES}
      maxSize={PICTURE_MAX_BYTES}
      // What is chosen is read at once and kept as a picture, not as a file.
      value={[]}
      onValueChange={([file], details) => {
        details.cancel();
        if (file) void take(file);
      }}
      onReject={([rejected]) => props.onProblem(rejectText(rejected.reasons))}
    >
      <FileInputDropzone
        ref={(el: HTMLDivElement) => (box = el)}
        pasteTarget="document"
        class={cn("relative", props.class)}
      >
        <FileInputTrigger
          aria-label={props.picture ? "Change the picture" : undefined}
          aria-invalid={props.invalid ? "true" : undefined}
          aria-busy={reading() ? "true" : undefined}
          class={cn("size-full", props.picture && "border-0 bg-surface-2 p-0")}
        >
          <Show
            when={props.picture}
            fallback={
              <>
                <Show when={!reading()} fallback={<Spinner aria-hidden="true" />}>
                  <ImagePlus aria-hidden="true" />
                </Show>
                <span class="font-medium">Add picture</span>
                <span class="hidden md:block">Drop, paste or choose</span>
              </>
            }
          >
            {(picture) => (
              <span class="relative size-full overflow-hidden rounded-[inherit] after:absolute after:inset-0 after:rounded-[inherit] after:shadow-[inset_0_0_0_1px_var(--color-icon-edge)]">
                <img src={picture().src} alt="" class="size-full object-cover" />
                <span class="absolute right-1.5 bottom-1.5 flex size-7 items-center justify-center rounded-md bg-surface/90 text-text">
                  <Show when={!reading()} fallback={<Spinner aria-hidden="true" />}>
                    <Pencil aria-hidden="true" class="size-3.5" />
                  </Show>
                </span>
              </span>
            )}
          </Show>
        </FileInputTrigger>
        <Show when={props.picture}>
          <IconButton
            label="Remove the picture"
            variant="ghost-danger"
            size="sm"
            class="absolute top-1.5 right-1.5 size-7 rounded-md bg-surface/90 [&_svg]:size-3.5"
            onClick={() => {
              props.onChange(undefined);
              props.onProblem(undefined);
              // The button is gone with the picture.
              queueMicrotask(() => box?.querySelector("button")?.focus());
            }}
          >
            <X aria-hidden="true" />
          </IconButton>
        </Show>
      </FileInputDropzone>
    </FileInput>
  );
}
