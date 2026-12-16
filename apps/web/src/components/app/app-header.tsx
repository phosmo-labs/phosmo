import Search from "@lucide/solid/icons/search";
import { useLocation, useSearchParams } from "@solidjs/router";
import { createSignal, Show } from "solid-js";

import { Button } from "~/components/ui/button";
import { IconButton } from "~/components/ui/icon-button";
import { cn } from "~/lib/cn";
import { queryFor, searchText } from "~/lib/tokens";
import { paths } from "~/router";

import { Logo } from "./logo";
import { MainTopNav } from "./main-nav";
import { SearchField } from "./search-field";
import { ThemeMenuButton } from "./theme";
import { WalletButton } from "./wallet-button";

// The bar on top of every page (wireframe "Top nav / desktop" and "Top bar /
// mobile"): the name, the main nav from 768px, search, the theme and the
// wallet. From 1024px the search field sits in the bar; below that a search
// button turns the bar into the field, with Cancel beside it. It sticks while
// the page scrolls under it, blurred like the BottomTabBar; the blur sits on a
// layer behind the content, as there, so Safari tints its own bars from the
// bar's colour.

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

  return (
    <header class="sticky top-0 isolate z-sticky border-b border-border bg-surface/80 before:absolute before:inset-0 before:-z-10 before:backdrop-blur-(--bar-blur) transparency-reduce:bg-surface transparency-reduce:before:hidden">
      <div class="mx-auto flex h-14 max-w-[83rem] items-center gap-3 px-4 md:h-16 md:px-6">
        <div class={cn("flex min-w-0 flex-1 items-center gap-6", searching() && "max-lg:hidden")}>
          <Logo />
          <MainTopNav class="max-md:hidden" />
          <SearchField class="ml-auto w-full max-w-sm max-lg:hidden" />
          <div class="ml-auto flex items-center gap-1 lg:ml-0">
            <IconButton
              label="Search"
              variant="ghost"
              size="sm"
              class="lg:hidden"
              onClick={() => setSearching(true)}
            >
              <Search aria-hidden="true" />
            </IconButton>
            <ThemeMenuButton />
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
