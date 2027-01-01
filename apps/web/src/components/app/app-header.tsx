import Rocket from "@lucide/solid/icons/rocket";
import Search from "@lucide/solid/icons/search";
import { useLocation, useSearchParams } from "@solidjs/router";
import { createSignal, onSettled, Show } from "solid-js";

import { Button } from "~/components/ui/button";
import { IconButton } from "~/components/ui/icon-button";
import { cn } from "~/lib/cn";
import { allTokensHref, launchHref } from "~/lib/token";
import { firstPage, queryFor, searchText } from "~/lib/tokens";

import { barKeyAccent } from "./bar-key";
import { useOriginRef } from "./link-origin";
import { Logo } from "./logo";
import { SearchField } from "./search-field";
import { WalletButton } from "./wallet-button";

// The bar on top of every page: the logo, which leads to Discover, search in
// the middle and the actions on the right: Launch a token and the wallet.
// It is the app's only nav, on a phone too: the wallet's menu holds
// Portfolio, and Profile once it exists. From 896px the search field sits
// in the bar, narrowing with the window; below that a search button turns
// the bar into the field, with Cancel beside it. It sticks while the page
// scrolls under it, blurred; the blur sits on a layer behind the content
// (`before:`), so Safari tints its own bars from the bar's colour.
//
// The bar is the page's colour, not a surface's: the window's scrollbar runs
// down beside it, and its see-through track shows the page colour
// (base.css), so a lighter bar would end in a dark notch above the track.
// At the top of the page bar and page are one surface; once the page scrolls
// under the bar, its bottom border fades in (scroll-edge-b, utilities.css)
// and sets it off.
//
// Launch is tinted, not primary: the bar is always in view, so it mustn't
// compete with a page's own primary action, and the wallet is neutral. Both
// stand out from the bar a little more than usual (bar-key.ts). On
// Discover the hero's Launch is the primary: the header's shows only once
// that one has scrolled under the bar (the hero-launch variants in
// tokens.css), and never on the Create page itself.
//
// The actions are one word each, Launch and Connect, so the right side
// weighs about as much as the logo on the left; their accessible names stay
// full. On a phone (below 480px) Launch is the hero's rocket alone, which
// the hero's own "Launch a token" teaches, so the logo keeps room to breathe;
// Connect keeps its word, as a wallet icon alone reads as the wallet rather
// than connecting it; once connected, the account is its avatar alone. Below 360px the logo is the fin alone, so all of it
// fits down to 320px.
//
// "/" focuses search (the field shows the key while empty) and Escape in an
// empty field leaves it; mod+k stays free for the command palette
// (ui-component-inventory.md). The theme is picked in the footer.

export function AppHeader() {
  const location = useLocation();
  const [, setParams] = useSearchParams();
  const origin = useOriginRef();
  const searchActive = () =>
    location.pathname === allTokensHref && Boolean(searchText(location.search));
  // Open while a search is in the URL, so a phone shows what it is filtered by.
  const [searching, setSearching] = createSignal(() => searchActive());
  const closeSearch = () => {
    if (searchActive())
      setParams({ ...queryFor("q", ""), ...firstPage }, { replace: true, scroll: false });
    setSearching(false);
  };
  let bar: HTMLElement | undefined;

  // "/" anywhere but in a text field or a dialog goes to search: the field
  // from 896px, the search bar below that.
  onSettled(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.defaultPrevented || event.isComposing) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest("input, textarea, select, [contenteditable], [role=dialog]")) return;
      event.preventDefault();
      const field = bar?.querySelector<HTMLInputElement>('form[role="search"] input');
      if (field?.checkVisibility()) field.focus();
      else setSearching(true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  return (
    <header
      ref={(el) => (bar = el)}
      class="sticky top-0 isolate z-header scroll-edge-b border-b bg-bg/80 before:absolute before:inset-0 before:-z-10 before:backdrop-blur-(--bar-blur) transparency-reduce:bg-bg transparency-reduce:before:hidden"
    >
      <div class="mx-auto flex h-14 max-w-[83rem] items-center gap-3 px-4 md:h-16 md:px-6">
        {/* Three columns from 896px, the outer two equal, so the search stays
            centred however wide the actions get, as Launch comes and goes. */}
        <div
          class={cn(
            "grid min-w-0 flex-1 grid-cols-[1fr_auto] items-center gap-4 min-[56rem]:grid-cols-[1fr_minmax(0,24rem)_1fr] min-[56rem]:gap-6",
            searching() && "max-[56rem]:hidden",
          )}
        >
          <Logo finWhenNarrow class="justify-self-start" />
          <SearchField class="w-full max-[56rem]:hidden" />
          <div class="flex items-center justify-end gap-1">
            <IconButton
              label="Search"
              variant="ghost"
              size="sm"
              class="min-[56rem]:hidden"
              onClick={() => setSearching(true)}
            >
              <Search aria-hidden="true" />
            </IconButton>
            <Button
              href={launchHref}
              ref={origin}
              variant="tinted"
              size="sm"
              data-header-launch
              aria-label="Launch a token"
              class={cn(
                barKeyAccent,
                "ml-2 aria-[current=page]:hidden max-[30rem]:w-8 max-[30rem]:px-0 hero-launch-shown:hidden motion-safe:hero-launch-passed:animate-reveal",
              )}
            >
              <Rocket aria-hidden="true" class="size-4 min-[30rem]:hidden" />
              <span class="max-[30rem]:hidden">Launch</span>
            </Button>
            <WalletButton class="ml-2" />
          </div>
        </div>
        <Show when={searching()}>
          <div class="flex min-w-0 flex-1 items-center gap-2 min-[56rem]:hidden">
            <SearchField autofocus onEscape={closeSearch} class="min-w-0 flex-1" />
            <Button variant="ghost" size="sm" onClick={closeSearch}>
              Cancel
            </Button>
          </div>
        </Show>
      </div>
    </header>
  );
}
