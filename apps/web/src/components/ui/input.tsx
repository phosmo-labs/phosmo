import X from "@lucide/solid/icons/x";
import type { ComponentProps } from "@solidjs/web";
import {
  InputClear as SdkInputClear,
  InputGroup as SdkInputGroup,
  Input as SdkInput,
} from "@ui-sdk/solid/input";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

import { focusHalo, focusHaloWithin } from "./focus";

export type ControlSize = "sm" | "md" | "lg";

// The box every text-like control shares: Input, InputGroup, Textarea and the
// Select trigger. Inputs keep border-strong: their edge is the only cue to
// where to type, so it needs 3:1. Touch screens get 16px text, below which
// iOS zooms into the page on focus.
export const controlBase = cn(
  focusHalo,
  "w-full min-w-0 rounded-lg border border-border-strong bg-surface text-text transition-colors duration-fast ease-out placeholder:text-text-muted aria-invalid:border-danger data-disabled:cursor-not-allowed data-disabled:opacity-50 data-readonly:bg-surface-2 pointer-coarse:text-[1rem]",
);

export const controlSizes = {
  sm: "h-8 px-2.5 text-sm",
  md: "h-10 px-3 text-base",
  lg: "h-12 px-4 text-lg",
} satisfies Record<ControlSize, string>;

// type="search" gets a clear button from WebKit and Blink; InputClear is ours,
// styled and also cleared by Escape, so the native one stays hidden.
const noNativeClear =
  "[&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none";

// Inside an InputGroup the group draws the box and the focus ring.
const inGroup =
  "in-data-[slot=input-group]:h-full in-data-[slot=input-group]:rounded-none in-data-[slot=input-group]:border-0 in-data-[slot=input-group]:bg-transparent in-data-[slot=input-group]:px-0 in-data-[slot=input-group]:[font-size:inherit] in-data-[slot=input-group]:outline-none in-data-[slot=input-group]:focus-visible:outline-none";

export type InputProps = Omit<ComponentProps<typeof SdkInput>, "class" | "size"> & {
  /** Ignored inside an InputGroup, which sets the size. */
  size?: ControlSize;
  class?: string;
};

export function Input(props: InputProps) {
  const rest = omit(props, "class", "size");
  return (
    <SdkInput
      {...rest}
      data-size={props.size ?? "md"}
      class={cn(controlBase, controlSizes[props.size ?? "md"], noNativeClear, inGroup, props.class)}
    />
  );
}

export type InputGroupProps = Omit<ComponentProps<typeof SdkInputGroup>, "class"> & {
  size?: ControlSize;
  class?: string;
};

/** An Input with text, icons or buttons around it; pressing the text focuses it. */
export function InputGroup(props: InputGroupProps) {
  const rest = omit(props, "class", "size");
  return (
    <SdkInputGroup
      {...rest}
      data-size={props.size ?? "md"}
      class={cn(
        controlBase,
        controlSizes[props.size ?? "md"],
        focusHaloWithin,
        "flex cursor-text items-center gap-2 has-aria-invalid:border-danger",
        props.class,
      )}
    />
  );
}

/** Text or an icon in an InputGroup, like "@" or a search icon. */
export function InputGroupText(props: ComponentProps<"span">) {
  const rest = omit(props, "class");
  return (
    <span
      data-slot="input-group-text"
      {...rest}
      class={cn(
        "inline-flex shrink-0 items-center gap-1.5 text-text-muted select-none [&>svg]:size-4",
        props.class,
      )}
    />
  );
}

export type InputClearProps = Omit<ComponentProps<typeof SdkInputClear>, "class" | "children"> & {
  /** What screen readers hear, like "Clear search". */
  label?: string;
  class?: string;
};

/** Empties the input in its group; shows only while there is text. */
export function InputClear(props: InputClearProps) {
  const rest = omit(props, "class", "label");
  return (
    <SdkInputClear
      {...rest}
      aria-label={props.label ?? "Clear"}
      class={cn(
        "-mr-1 inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-muted transition-colors duration-fast hover:bg-surface-hover hover:text-text [&>svg]:size-4",
        props.class,
      )}
    >
      <X aria-hidden="true" />
    </SdkInputClear>
  );
}
