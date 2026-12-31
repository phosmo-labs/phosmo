import TriangleAlert from "@lucide/solid/icons/triangle-exclamation-point";
import { Match, Show, Switch } from "solid-js";

import { TokenLink } from "~/components/discover/token-link";
import { Address } from "~/components/ui/address";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";
import { addressOnExplorer } from "~/lib/chains";
import { cn } from "~/lib/cn";
import { namesHref, type Token } from "~/lib/token";

import { TextLink } from "./info-page";

// What a token's name may make someone believe (docs/design/name-checks.md):
// an icon by the name in a search, and a box at the button that buys. Two
// levels, and the first that fits shows alone:
//
// - It has a well-known token's name or ticker. Nothing launched here can be
//   that token, so this is a fact, in amber.
// - A larger token had its name first. Two honest tokens can share a name, so
//   this is grey and only says that they are similar.

type Named = Pick<Token, "chain" | "known" | "similar">;

const SIMILAR = "Another token has a similar name";

function says(token: Named): string | undefined {
  if (token.known) return `This isn't ${token.known.label}`;
  return token.similar && SIMILAR;
}

/**
 * The icon after a name. Its tip says it for a pointer that hovers; with one it
 * sits above the card's link, as the score does, and on touch a tap opens the
 * token, whose page has the box.
 */
export function NameHintIcon(props: { token: Named; class?: string }) {
  return (
    <Show when={says(props.token)}>
      {(text) => (
        <Tooltip>
          <TooltipTrigger
            render={(part) => (
              <button
                {...part}
                type="button"
                aria-label={text()}
                class={cn(
                  "flex shrink-0 rounded-xs pointer-fine:relative pointer-fine:z-10 pointer-fine:cursor-help",
                  props.token.known ? "text-warning-text" : "text-text-muted",
                  props.class,
                )}
              >
                <TriangleAlert aria-hidden="true" class="size-3.5" />
              </button>
            )}
          />
          <TooltipContent>{text()}</TooltipContent>
        </Tooltip>
      )}
    </Show>
  );
}

/**
 * To what the marks mean. In a new tab: it stands in forms, and what was typed
 * there stays. In the text's own colour, so the token that was meant stands out.
 */
export function LearnMore() {
  return (
    <TextLink
      href={namesHref}
      newTab
      class="text-[length:inherit] font-normal whitespace-nowrap text-inherit decoration-current/40 not-unavailable:hover:text-text not-unavailable:hover:decoration-current"
    >
      Learn more
    </TextLink>
  );
}

/** The box, with a way to the token that was meant. */
export function NameHint(props: { token: Named }) {
  return (
    <Switch>
      <Match when={props.token.known}>
        {(known) => (
          <Alert variant="warning">
            <TriangleAlert aria-hidden="true" />
            <AlertTitle>{says(props.token)}</AlertTitle>
            <AlertDescription>
              It only shares the {known().shares}.
              <Show when={known().address}>
                {(address) => (
                  <>
                    {" "}
                    The real one is{" "}
                    <Address
                      value={address()}
                      explorer={addressOnExplorer(props.token.chain, address())}
                      copyable={false}
                      size="inherit"
                    />
                    .
                  </>
                )}
              </Show>{" "}
              <LearnMore />
            </AlertDescription>
          </Alert>
        )}
      </Match>
      <Match when={props.token.similar}>
        {(similar) => (
          <Alert>
            <TriangleAlert aria-hidden="true" />
            <AlertTitle>{SIMILAR}</AlertTitle>
            <AlertDescription>
              Did you mean{" "}
              <TokenLink
                token={similar()}
                class="rounded-xs font-medium wrap-anywhere text-accent-text underline decoration-accent-text/40 decoration-[0.1em] underline-offset-[0.2em] hover:decoration-accent-text"
              >
                {similar().name}
              </TokenLink>
              ? <LearnMore />
            </AlertDescription>
          </Alert>
        )}
      </Match>
    </Switch>
  );
}
