import type { ComponentProps, JSX } from "@solidjs/web";
import {
  FileInputDropzone as SdkFileInputDropzone,
  FileInputTrigger as SdkFileInputTrigger,
  FileInput as SdkFileInput,
} from "@ui-sdk/solid/file-input";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

import { focusHalo } from "./focus";

// Choosing a file: with the system's picker, by dropping it, or by pasting
// it. FileInput > FileInputDropzone > FileInputTrigger, which is the button
// for the picker and what a FieldLabel names. What becomes of the file is up
// to the page.

export type FileInputProps = Omit<ComponentProps<typeof SdkFileInput>, "class"> & {
  class?: string;
};

/**
 * `accept`, `maxSize`, `onValueChange` and `onReject`. It holds only the
 * box; a hint goes outside it, since an iPhone opens its menu (photos,
 * camera, files) under this element.
 */
export function FileInput(props: FileInputProps) {
  const rest = omit(props, "class");
  return (
    <SdkFileInput
      {...rest}
      class={cn(
        // WebKit opens that menu under the real input while that is on the
        // screen, and at the tap otherwise. ui-sdk's hidden input is 1px in
        // the corner of whatever is positioned around it, which was the page,
        // so the menu opened at the very top until the page had scrolled.
        // Still hidden, it now lies over the box; it takes no taps.
        "relative [&>input]:size-full!",
        props.class,
      )}
    />
  );
}

export type FileInputDropzoneProps = Omit<
  ComponentProps<typeof SdkFileInputDropzone>,
  "class" | "children"
> & {
  class?: string;
  children?: JSX.Element;
};

/** Takes files dropped on it; `pasteTarget="document"` also a picture pasted anywhere on the page. */
export function FileInputDropzone(props: FileInputDropzoneProps) {
  const rest = omit(props, "class");
  return (
    <SdkFileInputDropzone
      {...rest}
      class={cn(
        // While a file hovers over it, whatever is inside can react (group).
        "group/dropzone",
        props.class,
      )}
    />
  );
}

export type FileInputTriggerProps = Omit<ComponentProps<typeof SdkFileInputTrigger>, "class"> & {
  class?: string;
};

/** The dashed box that opens the picker. Give it a size; `render` puts it on another element. */
export function FileInputTrigger(props: FileInputTriggerProps) {
  const rest = omit(props, "class");
  return (
    <SdkFileInputTrigger
      {...rest}
      class={cn(
        focusHalo,
        "flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border-strong bg-surface p-2 text-center text-xs text-text-muted transition-colors duration-fast ease-out group-data-drag-accept/dropzone:border-accent group-data-drag-accept/dropzone:bg-accent-subtle group-data-drag-accept/dropzone:text-accent-text group-data-drag-reject/dropzone:border-danger not-data-disabled:hover:bg-surface-hover not-data-disabled:hover:text-text aria-invalid:border-danger data-disabled:cursor-not-allowed data-disabled:opacity-50 [&>svg]:size-6",
        props.class,
      )}
    />
  );
}
