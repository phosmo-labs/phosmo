// Chain, wallet, token and exchange logos from @web3icons/core (MIT), as
// Solid components used like Lucide icons: <NetworkMonad class="size-5" />.
//
// web3icons ships each logo as an SVG string, one module per logo and variant
// (svgs/<networks|wallets|tokens|exchanges>/<branded|mono|background>/<name>.svg.js).
// To add a logo: import its variant modules one by one (the package root is a
// barrel over every logo), then export it through /* @__PURE__ */ web3Icon(…)
// so builds drop it wherever it goes unused. Pass only the variants that exist
// on disk: not every logo has mono or background, and `variant` is typed to
// what was passed. Branded and background render as an <img>; mono paints
// currentColor through a CSS mask. None needs innerHTML.

import type { JSX } from "@solidjs/web";
import monadBackground from "@web3icons/core/svgs/networks/background/monad.svg.js";
import monadBranded from "@web3icons/core/svgs/networks/branded/monad.svg.js";
import monadMono from "@web3icons/core/svgs/networks/mono/monad.svg.js";
import usdcBranded from "@web3icons/core/svgs/tokens/branded/USDC.svg.js";
import metamaskBackground from "@web3icons/core/svgs/wallets/background/metamask.svg.js";
import rabbyBackground from "@web3icons/core/svgs/wallets/background/rabby.svg.js";
import metamaskBranded from "@web3icons/core/svgs/wallets/branded/metamask.svg.js";
import rabbyBranded from "@web3icons/core/svgs/wallets/branded/rabby.svg.js";

import { cn } from "./cn";

export type Web3IconVariant = "branded" | "mono" | "background";

export type Web3IconProps<V extends Web3IconVariant = "branded"> = {
  /** Brand colours (default), one colour from `currentColor`, or on a tile. */
  variant?: V;
  /** What screen readers hear; without it the logo is decorative. */
  label?: string;
  class?: string;
};

// A logo component, typed to the variants it ships.
export type Web3Icon<V extends Web3IconVariant = "branded"> = (
  props: Web3IconProps<V | "branded">,
) => JSX.Element;

const dataUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

function web3Icon<S extends { branded: string } & Partial<Record<Web3IconVariant, string>>>(
  name: string,
  svg: S,
): Web3Icon<keyof S & Web3IconVariant> {
  const mono = svg.mono && `url("${dataUrl(svg.mono)}")`;
  return (props) => {
    const classes = () => cn("inline-block size-5 shrink-0", props.class);
    return (
      <>
        {props.variant === "mono" && mono ? (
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
            src={dataUrl(svg[props.variant ?? "branded"] ?? svg.branded)}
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
  background: monadBackground,
});

/** A coin's logo without the empty margin web3icons draws around its disc, which leaves it a quarter smaller than its box. */
const wholeDisc = (svg: string) => svg.replace('viewBox="0 0 24 24"', 'viewBox="3 3 18 18"');

/** MON has Monad's own logo, `NetworkMonad`. */
export const TokenUsdc = /* @__PURE__ */ web3Icon("token-usdc", {
  branded: /* @__PURE__ */ wholeDisc(usdcBranded),
});

// Wallets: only those the connect dialog suggests installing. Any other
// installed wallet brings its own icon (components/app/connect-dialog.tsx).
export const WalletMetaMask = /* @__PURE__ */ web3Icon("wallet-metamask", {
  branded: metamaskBranded,
  background: metamaskBackground,
});

export const WalletRabby = /* @__PURE__ */ web3Icon("wallet-rabby", {
  branded: rabbyBranded,
  background: rabbyBackground,
});
