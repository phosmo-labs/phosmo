import TriangleAlert from "@lucide/solid/icons/triangle-exclamation-point";
import { Show } from "solid-js";

import { TokenLink } from "~/components/discover/token-link";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Tooltip, TooltipContent, TooltipTrigger } from "~/components/ui/tooltip";
import { cn } from "~/lib/cn";
import { formatDuration } from "~/lib/format";
import type { OlderToken } from "~/lib/same-name";

// The hint on a token whose name or ticker was taken before (docs/design/
// same-names.md): an icon by the name in a search, and a box at the button
// that buys. The older token gets neither. It is a fact, not a warning that
// someone poses as another, so it is grey.

const shared = { name: "name", ticker: "ticker", both: "name and ticker" };

const says = (older: OlderToken) => `An older token has this ${shared[older.shares]}`;

/**
 * The icon after a name. Its tip says it for a pointer that hovers; with one it
 * sits above the card's link, as the score does, and on touch a tap opens the
 * token, whose page has the box.
 */
export function OlderTokenIcon(props: { older: OlderToken | undefined; class?: string }) {
  return (
    <Show when={props.older}>
      {(older) => (
        <Tooltip>
          <TooltipTrigger
            render={(part) => (
              <button
                {...part}
                type="button"
                aria-label={says(older())}
                class={cn(
                  "flex shrink-0 rounded-xs text-text-muted pointer-fine:relative pointer-fine:z-10 pointer-fine:cursor-help",
                  props.class,
                )}
              >
                <TriangleAlert aria-hidden="true" class="size-3.5" />
              </button>
            )}
          />
          <TooltipContent>{says(older())}</TooltipContent>
        </Tooltip>
      )}
    </Show>
  );
}

/** The box, with a link to the older token. */
export function OlderTokenHint(props: { older: OlderToken | undefined }) {
  return (
    <Show when={props.older}>
      {(older) => (
        <Alert>
          <TriangleAlert aria-hidden="true" />
          <AlertTitle>{says(older())}</AlertTitle>
          <AlertDescription>
            Did you mean{" "}
            <TokenLink
              token={older()}
              class="rounded-xs font-medium wrap-anywhere text-accent-text underline decoration-accent-text/40 decoration-[0.1em] underline-offset-[0.2em] hover:decoration-accent-text"
            >
              {older().name}
            </TokenLink>
            ? It's {formatDuration(older().by, true, 1)} older.
          </AlertDescription>
        </Alert>
      )}
    </Show>
  );
}
