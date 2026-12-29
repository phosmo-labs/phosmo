import type { JSX } from "@solidjs/web";

import { useOriginState } from "~/components/app/link-origin";
import { type Token, tokenHref } from "~/lib/token";

/** The link to a token's page, from anywhere. Its Back leads to the page this link is on. */
export function TokenLink(props: {
  token: Pick<Token, "chain" | "address">;
  class?: string;
  children: JSX.Element;
}) {
  const origin = useOriginState();
  return (
    <a href={tokenHref(props.token)} state={origin()} class={props.class}>
      {props.children}
    </a>
  );
}
