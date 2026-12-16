import { useMatch } from "@solidjs/router";
import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";

import { AppFooter } from "./app-footer";
import { AppHeader } from "./app-header";
import { MainBottomNav } from "./main-nav";
import { ThemeProvider } from "./theme";

// The frame around every page: the header, the page, the footer and, on a
// phone, the main nav along the bottom, whose height the page's end clears.
// The dev-only pages under /dev bring their own toolbar, so they get none.

export function AppShell(props: { children: JSX.Element }) {
  const devPage = useMatch(() => "/dev/*");
  // Resolved once, so switching between the frames moves the page, not a copy.
  const page = children(() => props.children);
  return (
    <Show when={!devPage()} fallback={page()}>
      <ThemeProvider>
        <div class="flex min-h-dvh flex-col pb-(--bottom-bar-offset,0px)">
          <AppHeader />
          <div class="flex-1">{page()}</div>
          <AppFooter />
        </div>
        <MainBottomNav />
      </ThemeProvider>
    </Show>
  );
}
