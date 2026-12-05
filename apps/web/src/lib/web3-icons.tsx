// Chain, wallet and token logos from @web3icons/core (MIT), as Solid
// components used like Lucide icons: <NetworkMonad class="size-5" />.
//
// web3icons ships each logo as an SVG string, one module per logo. Import
// those modules one by one (never the package root, a barrel over every
// logo), and wrap each with /* @__PURE__ */ so builds drop unused ones.
// Branded logos render as an <img>; mono ones paint currentColor through a
// CSS mask. Neither needs innerHTML.

import type { JSX } from "@solidjs/web";
import monadBranded from "@web3icons/core/svgs/networks/branded/monad.svg.js";
import monadMono from "@web3icons/core/svgs/networks/mono/monad.svg.js";

import { cn } from "./cn";

export type Web3IconProps = {
  /** Brand colours, or one colour from `currentColor`. */
  variant?: "branded" | "mono";
  /** What screen readers hear; without it the logo is decorative. */
  label?: string;
  class?: string;
};

export type Web3Icon = (props: Web3IconProps) => JSX.Element;

const dataUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

function web3Icon(name: string, svg: { branded: string; mono: string }): Web3Icon {
  const branded = dataUrl(svg.branded);
  const mono = `url("${dataUrl(svg.mono)}")`;
  return (props) => {
    const classes = () => cn("inline-block size-5 shrink-0", props.class);
    return (
      <>
        {props.variant === "mono" ? (
          <span
            role={props.label ? "img" : undefined}
            aria-label={props.label}
            aria-hidden={props.label ? undefined : "true"}
            data-slot="web3-icon"
            data-icon={name}
            class={cn("bg-current mask-contain mask-center mask-no-repeat", classes())}
            style={{ "mask-image": mono }}
          />
        ) : (
          <img
            src={branded}
            alt={props.label ?? ""}
            data-slot="web3-icon"
            data-icon={name}
            class={classes()}
          />
        )}
      </>
    );
  };
}

export const NetworkMonad = /* @__PURE__ */ web3Icon("network-monad", {
  branded: monadBranded,
  mono: monadMono,
});
