import Compass from "@lucide/solid/icons/compass";
import Rocket from "@lucide/solid/icons/rocket";
import UserRound from "@lucide/solid/icons/user-round";
import Wallet from "@lucide/solid/icons/wallet";
import type { JSX } from "@solidjs/web";
import { For } from "solid-js";

import { BottomTabBar, BottomTabBarItem } from "~/components/ui/bottom-tab-bar";
import { paths } from "~/router";

// The app's four areas in the BottomTabBar on a phone. The header has no
// page links: its logo leads to Discover, its Launch to Create, and Portfolio
// and Profile join the wallet's menu once a wallet can connect. Create,
// Portfolio and Profile have no route yet, so they land on the 404 page until
// they exist; switch them to `paths` then. Profile becomes the signed-in
// account's /@handle.

const pages: { href: string; label: string; icon: () => JSX.Element }[] = [
  { href: paths(), label: "Discover", icon: () => <Compass /> },
  { href: "/create", label: "Create", icon: () => <Rocket /> },
  { href: "/portfolio", label: "Portfolio", icon: () => <Wallet /> },
  { href: "/profile", label: "Profile", icon: () => <UserRound /> },
];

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
