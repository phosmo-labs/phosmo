import type { ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";

import { cn } from "~/lib/cn";

export type Web3IconProps = Omit<ComponentProps<"img">, "src" | "alt" | "children"> & {
  /** An SVG string from `./icons` (web3icons). */
  svg: string;
  /** What screen readers hear; without it the icon is decorative. */
  label?: string;
};

/**
 * A chain, wallet or token logo. web3icons ships each logo as an SVG string;
 * an `<img>` renders it without innerHTML, and an SVG in an image runs no
 * scripts. It can't take `currentColor`, which the branded logos don't use.
 */
export function Web3Icon(props: Web3IconProps) {
  const rest = omit(props, "svg", "label", "class");
  return (
    <img
      {...rest}
      src={`data:image/svg+xml,${encodeURIComponent(props.svg)}`}
      alt={props.label ?? ""}
      data-slot="web3-icon"
      class={cn("inline-block size-5 shrink-0", props.class)}
    />
  );
}
