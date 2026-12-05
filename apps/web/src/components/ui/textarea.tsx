import type { ComponentProps } from "@solidjs/web";
import { Textarea as SdkTextarea } from "@ui-sdk/solid/textarea";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

import { controlBase } from "./input";

export type TextareaProps = Omit<ComponentProps<typeof SdkTextarea>, "class"> & {
  class?: string;
};

/**
 * Multi-line text. `autoResize` grows it with the text between its min and
 * max height (set `max-h-*` in `class`); past that it scrolls.
 */
export function Textarea(props: TextareaProps) {
  const rest = omit(props, "class");
  return (
    <SdkTextarea
      {...rest}
      class={cn(
        controlBase,
        "min-h-20 px-3 py-2 text-base",
        props.autoResize ? "resize-none" : "resize-y",
        props.class,
      )}
    />
  );
}
