import ArrowLeft from "@lucide/solid/icons/arrow-left";
import { useLocation, useNavigate } from "@solidjs/router";
import { createMemo, createSignal, onSettled } from "solid-js";

import { isPlainClick } from "~/lib/plain-click";
import { paths } from "~/router";

import type { OriginState } from "./link-origin";

// The way back from a token or the Create page to the page it was opened from:
// Discover with its filters and search, the portfolio, or any other. The link
// that opened it says which (link-origin.tsx). It goes back in history
// rather than to that page's URL, so the page is where it was scrolled to and
// Back doesn't bounce between the two. Opened in a new tab there is nothing to
// go back to, but the browser still names the page; from another site or a
// pasted link it leads to Discover. It says "Back" in every case, to a screen
// reader too: only the browser knows which one it is, so a word that told them
// apart would change under the reader once the page's script runs.

export function BackLink() {
  const location = useLocation<OriginState>();
  const navigate = useNavigate();
  // The server knows neither history nor this tab, so the first client render
  // links to plain Discover as it does, or they wouldn't match.
  const [settled, setSettled] = createSignal(false);
  onSettled(() => {
    setSettled(true);
  });
  const opened = createMemo(() => (settled() ? location.state?.from : undefined));
  const page = () => opened() ?? (settled() ? pageFromReferrer(document.referrer) : undefined);
  // A duplicated tab can keep the entry's state without its history.
  const goesBack = () => Boolean(opened()) && history.length > 1;

  return (
    <a
      href={page() ?? paths()}
      onClick={(event) => {
        if (!isPlainClick(event) || !goesBack()) return;
        event.preventDefault();
        navigate(-1);
      }}
      class="-mx-2 -mt-1 flex items-center gap-1.5 self-start rounded-md px-2 py-1 text-base font-medium text-text-muted transition-colors duration-fast hover:text-text md:-mb-2.5"
    >
      <ArrowLeft aria-hidden="true" class="size-4.5" />
      Back
    </a>
  );
}

/** The page this tab was opened from, when that was another one on this site. */
function pageFromReferrer(referrer: string): string | undefined {
  if (!referrer) return;
  const from = new URL(referrer);
  if (from.origin !== location.origin || from.pathname === location.pathname) return;
  return from.pathname + from.search;
}
