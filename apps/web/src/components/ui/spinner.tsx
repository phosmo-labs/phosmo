// Icon path from Lucide's loader-circle (https://lucide.dev), ISC License,
// Copyright (c) Lucide Icons and Contributors.

import type { ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

export type SpinnerProps = Omit<ComponentProps<"svg">, "role"> & {
  /** What screen readers hear. Ignored when `aria-hidden` is set. */
  label?: string;
};

export function Spinner(props: SpinnerProps) {
  const rest = omit(props, "class", "label");
  const hidden = () => props["aria-hidden"] === "true";
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      role={hidden() ? undefined : "status"}
      aria-label={hidden() ? undefined : (props.label ?? "Loading")}
      data-slot="spinner"
      {...rest}
      class={cn("size-4 shrink-0 animate-spin", props.class)}
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}
