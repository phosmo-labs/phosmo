import ArrowLeft from "@lucide/solid/icons/arrow-left";
import { useLocation, useNavigate } from "@solidjs/router";
import { createMemo, createSignal, onSettled } from "solid-js";

import type { TokenLinkState } from "~/components/discover/token-link";
import { isPlainClick } from "~/lib/plain-click";
import { paths } from "~/router";

// The way back from a token to the list it was opened from, with its filters
// and search. It goes back in history rather than to the list's URL, so the
// list is where it was scrolled to and Back doesn't bounce between the two.
// Opened in a new tab there is nothing to go back to, but the browser still
// names the list; from anywhere else it leads to plain Discover. It says
// "Back" in every case: only the browser knows which one it is, so a word that
// told them apart would change under the reader once the page's script runs.

export function BackLink() {
  const location = useLocation<TokenLinkState>();
  const navigate = useNavigate();
  // The server knows neither history nor this tab, so the first client render
  // links to plain Discover as it does, or they wouldn't match.
  const [settled, setSettled] = createSignal(false);
  onSettled(() => {
    setSettled(true);
  });
  const opened = createMemo(() => (settled() ? location.state?.list : undefined));
  const list = () => opened() ?? (settled() ? listFromReferrer(document.referrer) : undefined);
  // A duplicated tab can keep the entry's state without its history.
  const goesBack = () => Boolean(opened()) && history.length > 1;

  return (
    <a
      href={list() ?? paths()}
      aria-label="Back to Discover"
      onClick={(event) => {
        if (!isPlainClick(event) || !goesBack()) return;
        event.preventDefault();
        navigate(-1);
      }}
      class="-mx-2 -my-1 flex items-center gap-1.5 self-start rounded-md px-2 py-1 text-base font-medium text-text-muted transition-colors duration-fast hover:text-text md:-mb-4.5"
    >
      <ArrowLeft aria-hidden="true" class="size-4.5" />
      Back
    </a>
  );
}

/** The list this tab was opened from, when that was Discover on this site. */
function listFromReferrer(referrer: string): string | undefined {
  if (!referrer) return;
  const from = new URL(referrer);
  if (from.origin !== location.origin || from.pathname !== paths().toString()) return;
  return from.pathname + from.search;
}
