import type { JSX } from "@solidjs/web";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

import { Button, type ButtonProps, type ButtonSize } from "./button";

export type IconButtonProps = Omit<ButtonProps, "children" | "aria-label"> & {
  /** The accessible name: an icon-only button has no text to read. */
  label: string;
  /** One icon from `./icons`. */
  children: JSX.Element;
};

export const iconButtonSizes = {
  sm: "size-8 px-0 [&_svg]:size-4",
  md: "size-10 px-0 [&_svg]:size-5",
  lg: "size-12 px-0 [&_svg]:size-6",
} satisfies Record<ButtonSize, string>;

export function IconButton(props: IconButtonProps) {
  const rest = omit(props, "label", "class", "children");
  return (
    <Button
      {...rest}
      aria-label={props.label}
      class={cn(iconButtonSizes[props.size ?? "md"], props.class)}
    >
      {props.children}
    </Button>
  );
}
