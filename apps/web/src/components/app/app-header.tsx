import Search from "@lucide/solid/icons/search";
import { useLocation, useSearchParams } from "@solidjs/router";
import { createSignal, onSettled, Show } from "solid-js";

import { Button } from "~/components/ui/button";
import { IconButton } from "~/components/ui/icon-button";
import { cn } from "~/lib/cn";
import { launchHref } from "~/lib/token";
import { queryFor, searchText } from "~/lib/tokens";
import { paths } from "~/router";

import { Logo } from "./logo";
import { SearchField } from "./search-field";
import { ThemeMenuButton } from "./theme";
import { WalletButton } from "./wallet-button";

// The bar on top of every page: the logo, which leads to Discover, search in
// the middle and the actions on the right: Launch a token and the wallet.
// Portfolio and Profile join the wallet's menu once a wallet can connect; on
// a phone the BottomTabBar carries all four pages. From 1024px the search
// field sits in the bar; below that a search button turns the bar into the
// field, with Cancel beside it. It sticks while the page scrolls under it,
// blurred like the BottomTabBar; the blur sits on a layer behind the content,
// as there, so Safari tints its own bars from the bar's colour.
//
// Launch is tinted, not primary: the bar is always in view, so it mustn't
// compete with a page's own primary action, and the wallet is neutral. On
// Discover the hero's Launch is the primary: the header's shows only once
// that one has scrolled under the bar (the hero-launch variants in
// tokens.css), and never on the Create page itself or on a phone.
//
// "/" focuses search (the field shows the key while empty); mod+k stays
// free for the command palette (ui-component-inventory.md).
//
// The theme is picked in the footer; the header's theme button shows only in
// development, where switching often is handy.

/** Development only, decided here so production drops it. */
const DevThemeButton = import.meta.env.DEV ? ThemeMenuButton : () => null;

export function AppHeader() {
  const location = useLocation();
  const [, setParams] = useSearchParams();
  const searchActive = () => location.pathname === paths() && Boolean(searchText(location.search));
  // Open while a search is in the URL, so a phone shows what it is filtered by.
  const [searching, setSearching] = createSignal(() => searchActive());
  const closeSearch = () => {
    if (searchActive()) setParams(queryFor("q", ""), { replace: true, scroll: false });
    setSearching(false);
  };
  let bar: HTMLElement | undefined;

  // "/" anywhere but in a text field or a dialog goes to search: the field
  // from 1024px, the search bar below that.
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
    // While search has focus the bar turns solid, fading over the normal
    // duration, so the field reads on a calm bar rather than over the page.
    <header
      ref={(el) => (bar = el)}
      class="sticky top-0 isolate z-sticky border-b border-border bg-surface/80 transition-colors duration-normal ease-out before:absolute before:inset-0 before:-z-10 before:backdrop-blur-(--bar-blur) has-[form[role=search]:focus-within]:bg-surface transparency-reduce:bg-surface transparency-reduce:before:hidden"
    >
      <div class="mx-auto flex h-14 max-w-[83rem] items-center gap-3 px-4 md:h-16 md:px-6">
        {/* Three columns from 1024px, the outer two equal, so the search stays
            centred however wide the actions get, as Launch comes and goes. */}
        <div
          class={cn(
            "grid min-w-0 flex-1 grid-cols-[1fr_auto] items-center gap-6 lg:grid-cols-[1fr_minmax(0,24rem)_1fr]",
            searching() && "max-lg:hidden",
          )}
        >
          <Logo class="justify-self-start" />
          <SearchField class="w-full max-lg:hidden" />
          <div class="flex items-center justify-end gap-1">
            <IconButton
              label="Search"
              variant="ghost"
              size="sm"
              class="lg:hidden"
              onClick={() => setSearching(true)}
            >
              <Search aria-hidden="true" />
            </IconButton>
            <DevThemeButton />
            <Button
              href={launchHref}
              variant="tinted"
              size="sm"
              class="ml-2 aria-[current=page]:hidden max-md:hidden hero-launch-shown:hidden motion-safe:hero-launch-passed:animate-reveal"
            >
              Launch a token
            </Button>
            <WalletButton class="ml-2" />
          </div>
        </div>
        <Show when={searching()}>
          <div class="flex min-w-0 flex-1 items-center gap-2 lg:hidden">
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
