import CirclePlus from "@lucide/solid/icons/circle-plus";
import Compass from "@lucide/solid/icons/compass";
import UserRound from "@lucide/solid/icons/user-round";
import Wallet from "@lucide/solid/icons/wallet";
import type { JSX } from "@solidjs/web";
import { For } from "solid-js";

import { BottomTabBar, BottomTabBarItem } from "~/components/ui/bottom-tab-bar";
import { NavLink } from "~/components/ui/nav-link";
import { paths } from "~/router";

// The app's four areas, once for both navs: links in the header from 768px,
// the BottomTabBar on a phone. Create, Portfolio and Profile have no route
// yet, so they land on the 404 page until they exist; switch them to `paths`
// then. Profile becomes the signed-in account's /@handle.

const pages: { href: string; label: string; icon: () => JSX.Element }[] = [
  { href: paths(), label: "Discover", icon: () => <Compass /> },
  { href: "/create", label: "Create", icon: () => <CirclePlus /> },
  { href: "/portfolio", label: "Portfolio", icon: () => <Wallet /> },
  { href: "/profile", label: "Profile", icon: () => <UserRound /> },
];

export function MainTopNav(props: { class?: string }) {
  return (
    <nav aria-label="Main" class={props.class}>
      <ul class="flex items-center gap-1">
        <For each={pages}>
          {(page) => (
            <li>
              <NavLink href={page.href}>{page.label}</NavLink>
            </li>
          )}
        </For>
      </ul>
    </nav>
  );
}

export function MainBottomNav() {
  return (
    <BottomTabBar aria-label="Main">
      <For each={pages}>
        {(page) => (
          <BottomTabBarItem href={page.href} icon={page.icon()}>
            {page.label}
          </BottomTabBarItem>
        )}
      </For>
    </BottomTabBar>
  );
}
