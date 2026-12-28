import { useMatch } from "@solidjs/router";
import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";

import { AppFooter } from "./app-footer";
import { AppHeader } from "./app-header";
import { ThemeProvider } from "./theme";

// The frame around every page: the header, the page and the footer. There is
// no bottom nav on a phone: the header carries Discover (its logo), Launch
// and the wallet, whose menu holds Portfolio, and later Profile. The dev-only
// pages under /dev bring their own toolbar, so they get none.

export function AppShell(props: { children: JSX.Element }) {
  const devPage = useMatch(() => "/dev/*");
  // Resolved once, so switching between the frames moves the page, not a copy.
  const page = children(() => props.children);
  return (
    <Show when={!devPage()} fallback={page()}>
      <ThemeProvider>
        <div class="flex min-h-dvh flex-col">
          <AppHeader />
          <div class="flex-1">{page()}</div>
          <AppFooter />
        </div>
      </ThemeProvider>
    </Show>
  );
}
