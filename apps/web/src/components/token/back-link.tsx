import ArrowLeft from "@lucide/solid/icons/arrow-left";
import { useLocation, useNavigate } from "@solidjs/router";
import { createMemo, createSignal, onSettled } from "solid-js";

import type { TokenLinkState } from "~/components/discover/token-link";
import { searchText } from "~/lib/tokens";
import { paths } from "~/router";

// The way back from a token to the list it was opened from, with its filters
// and search. It goes back in history rather than to the list's URL, so the
// list is where it was scrolled to and Back doesn't bounce between the two.
// Opened in a new tab there is nothing to go back to, but the browser still
// names the list. From anywhere else it leads to plain Discover.

export function BackLink() {
  const location = useLocation<TokenLinkState>();
  const navigate = useNavigate();
  // The server knows neither history nor this tab: it draws "Discover", and
  // so does the first client render, or they wouldn't match.
  const [settled, setSettled] = createSignal(false);
  onSettled(() => {
    setSettled(true);
  });
  const opened = createMemo(() => (settled() ? location.state?.list : undefined));
  const list = () => opened() ?? (settled() ? listFromReferrer(document.referrer) : undefined);
  const search = () => searchText(new URL(list() ?? "", "http://list").search);

  return (
    <a
      href={list() ?? paths()}
      onClick={(event) => {
        // A click meant for a new tab or window stays a link.
        if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
          return;
        }
        // A duplicated tab can keep the entry's state without its history.
        if (!opened() || history.length < 2) return;
        event.preventDefault();
        navigate(-1);
      }}
      class="-mx-2 -my-1.5 flex items-center gap-1.5 self-start rounded-md px-2 py-1.5 text-sm font-medium text-text-muted transition-colors duration-fast hover:text-text"
    >
      <ArrowLeft aria-hidden="true" class="size-4" />
      {search() ? "Search results" : "Discover"}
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
