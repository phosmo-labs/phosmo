// Logos of other companies' sites, drawn like Lucide icons, which has none:
// one path each from Simple Icons (simpleicons.org, CC0), in the text's
// colour. Copied, not a dependency: Phosmo needs only a few. The logos stay
// their owners' trademarks; use one only for a link to that site.
//
// To add one: copy the path from its SVG there, whose viewBox is 0 0 24 24.
// Chain, wallet, token and exchange logos are in web3-icons.tsx.

import { cn } from "./cn";

type BrandIconProps = { class?: string };

/** X, the social network. Lucide's `x` is the close icon. */
export function BrandX(props: BrandIconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      class={cn("size-5 shrink-0", props.class)}
    >
      <path d="M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z" />
    </svg>
  );
}
