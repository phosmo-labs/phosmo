// Navigation demos for /dev/ui. Imported only by the dev-only workbench page,
// so production builds drop it with the page.

import Compass from "@lucide/solid/icons/compass";
import Rocket from "@lucide/solid/icons/rocket";
import UserRound from "@lucide/solid/icons/user-round";
import Wallet from "@lucide/solid/icons/wallet";
import { createSignal, For, Show } from "solid-js";

import { BottomTabBar, BottomTabBarItem } from "~/components/ui/bottom-tab-bar";
import { Button } from "~/components/ui/button";
import { Label } from "~/components/ui/label";
import { NavLink } from "~/components/ui/nav-link";
import { Pagination } from "~/components/ui/pagination";
import { Switch } from "~/components/ui/switch";
import { Tabs, TabsList, TabsPanel, TabsTab } from "~/components/ui/tabs";
import { toast } from "~/components/ui/toast";

import { Demo } from "./demo";

const sections = ["Overview", "Score", "MON split", "Vesting", "Founders", "Contracts", "Activity"];

// Real routes, so the router marks them: /dev/ui is the page you're on.
const pages = [
  { href: "/", label: "Discover", icon: () => <Compass /> },
  { href: "/dev/ui", label: "Create", icon: () => <Rocket /> },
  { href: "/dev/portfolio", label: "Portfolio", icon: () => <Wallet /> },
  { href: "/dev/profile", label: "Profile", icon: () => <UserRound /> },
];

export function Navigation() {
  const [pinned, setPinned] = createSignal(false);
  const [solid, setSolid] = createSignal(false);
  return (
    <div class="flex flex-col gap-8">
      <Demo
        title="Tabs"
        hint="Sections of one page. Arrow keys move and select, Home and End jump; the indicator follows the selection. Underline for a page's sections, where a long list scrolls sideways; segmented, sm and md, for a page's main split."
      >
        <div class="flex max-w-xl flex-col gap-6">
          <For each={["md", "sm"] as const}>
            {(size) => (
              <Tabs defaultValue="presale">
                <TabsList aria-label={`Launch type (${size})`} variant="segmented" size={size}>
                  <TabsTab value="presale">Presale</TabsTab>
                  <TabsTab value="quick">Quick</TabsTab>
                </TabsList>
                <TabsPanel value="presale" class="text-sm text-text-muted">
                  Seeds raising toward a target, refunded if they miss it.
                </TabsPanel>
                <TabsPanel value="quick" class="text-sm text-text-muted">
                  Seeds that launch straight away.
                </TabsPanel>
              </Tabs>
            )}
          </For>
          <Tabs defaultValue="presale">
            <TabsList aria-label="Launch type">
              <TabsTab value="presale">Presale</TabsTab>
              <TabsTab value="quick">Quick</TabsTab>
              <TabsTab value="ended" disabled>
                Ended
              </TabsTab>
            </TabsList>
            <TabsPanel value="presale" class="text-sm text-text-muted">
              Seeds raising toward a target, refunded if they miss it.
            </TabsPanel>
            <TabsPanel value="quick" class="text-sm text-text-muted">
              Seeds that launch straight away.
            </TabsPanel>
          </Tabs>
          <Tabs defaultValue="Overview" class="max-w-80">
            <TabsList aria-label="Seed sections">
              <For each={sections}>{(section) => <TabsTab value={section}>{section}</TabsTab>}</For>
            </TabsList>
            <For each={sections}>
              {(section) => (
                <TabsPanel value={section} class="text-sm text-text-muted">
                  {section} of Fernweh.
                </TabsPanel>
              )}
            </For>
          </Tabs>
        </div>
      </Demo>

      <Demo
        title="Pagination"
        hint="The pages of a long list, as links. Seven places at most, so the row keeps its width; a phone shows only where you are, between two wide buttons. At either end the button stays, turned off. The router marks the current page's link, so none is marked here."
      >
        <div class="flex flex-col gap-4">
          <For each={[1, 6, 12]}>
            {(page) => (
              <Pagination page={page} pages={12} href={(number) => `/tokens?page=${number}`} />
            )}
          </For>
        </div>
      </Demo>

      <Demo
        title="NavLink"
        hint="The header nav on a wide screen. The router marks the link of the page you're on (Create, here): aria-current, and data-active for pages under it."
      >
        <nav aria-label="Main (demo)" class="flex w-fit gap-1 rounded-lg border border-border p-1">
          <For each={pages}>{(page) => <NavLink href={page.href}>{page.label}</NavLink>}</For>
        </nav>
      </Demo>

      <Demo
        title="BottomTabBar"
        hint="The main nav on a phone, here in place. Pin it to see it fixed below 768px (use the phone view): toasts then rise above it. On an iPhone, Safari fills the strip behind its toolbar with the bar's colour, always solid; a solid bar matches it."
      >
        <div class="flex flex-col gap-4">
          <div class="w-full max-w-[390px] overflow-hidden rounded-xl border border-border">
            <BottomTabBar
              aria-label="Main (demo)"
              pinned={false}
              solid={solid()}
              class="border-t-0"
            >
              <For each={pages}>
                {(page) => (
                  <BottomTabBarItem href={page.href} icon={page.icon()}>
                    {page.label}
                  </BottomTabBarItem>
                )}
              </For>
            </BottomTabBar>
          </div>
          <div class="flex flex-wrap items-center gap-4">
            <Label>
              <Switch checked={pinned()} onCheckedChange={setPinned} />
              Pin to the screen
            </Label>
            <Label>
              <Switch checked={solid()} onCheckedChange={setSolid} />
              Solid
            </Label>
            <Button variant="outline" size="sm" onClick={() => toast("Committed 100 MON")}>
              Show a toast
            </Button>
          </div>
          <Show when={pinned()}>
            <BottomTabBar aria-label="Main (pinned demo)" solid={solid()}>
              <For each={pages}>
                {(page) => (
                  <BottomTabBarItem href={page.href} icon={page.icon()}>
                    {page.label}
                  </BottomTabBarItem>
                )}
              </For>
            </BottomTabBar>
          </Show>
        </div>
      </Demo>
    </div>
  );
}
