import { useLocation } from "@solidjs/router";
import { For, Show } from "solid-js";

import { otherLaneSearch, showsAuctions } from "~/lib/features";
import { scoreHref } from "~/lib/token";
import { paths } from "~/router";

import { useAuctions } from "./auctions";
import { Logo } from "./logo";
import { ThemeSwitch } from "./theme";

// The end of every page: the logo and what Phosmo is, the site's links in
// three columns, then the copyright and the theme. In development a last row
// links the component workbench and switches Discover's lane.

type FooterLink = {
  href: string;
  label: string;
  external?: boolean;
  /** Only while the app shows auctions. */
  auctions?: boolean;
};

const columns: { title: string; links: FooterLink[] }[] = [
  {
    title: "Explore",
    links: [
      { href: paths(), label: "Discover" },
      { href: paths.tokens(), label: "All tokens" },
      { href: paths.auctions(), label: "Open auctions", auctions: true },
      { href: "/create", label: "Launch a token" },
      { href: paths.portfolio(), label: "Portfolio" },
    ],
  },
  {
    title: "Learn",
    links: [
      { href: paths["how-it-works"](), label: "How it works" },
      { href: scoreHref, label: "How the score works" },
      { href: paths.fees(), label: "Fees" },
    ],
  },
  {
    title: "Project",
    links: [
      { href: paths.terms(), label: "Risk and terms" },
      { href: "https://github.com/phosmo-labs/phosmo", label: "Source code", external: true },
    ],
  },
];

const link =
  "rounded-sm text-text-muted transition-colors duration-fast hover:text-text cursor-pointer";

export function AppFooter() {
  const auctions = useAuctions();
  return (
    <footer class="border-t border-border">
      <div class="mx-auto max-w-[83rem] px-4 pt-10 pb-6 text-sm md:px-6 md:pt-12">
        <div class="flex flex-col gap-10 md:flex-row md:justify-between">
          <div class="max-w-72">
            <Logo reuse />
            <p class="mt-3 text-text-muted">
              Transparent, non-custodial launches for community tokens on Monad.
            </p>
          </div>
          <div class="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 sm:gap-x-16">
            <For each={columns}>
              {(column) => (
                <nav aria-labelledby={`footer-${column.title.toLowerCase()}`}>
                  <h2 id={`footer-${column.title.toLowerCase()}`} class="font-medium text-text">
                    {column.title}
                  </h2>
                  <ul class="mt-3 flex flex-col gap-2.5">
                    <For each={column.links}>
                      {(page) => (
                        <Show when={!page.auctions || auctions()}>
                          <li>
                            <a
                              href={page.href}
                              class={link}
                              {...(page.external ? { target: "_blank", rel: "noreferrer" } : {})}
                            >
                              {page.label}
                            </a>
                          </li>
                        </Show>
                      )}
                    </For>
                  </ul>
                </nav>
              )}
            </For>
          </div>
        </div>
        <div class="mt-10 flex flex-col-reverse gap-4 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p class="text-text-muted">© {new Date().getUTCFullYear()} Phosmo</p>
          <ThemeSwitch />
        </div>
        <DevLinks />
      </div>
    </footer>
  );
}

/** Development only: the /dev/ui workbench, and Discover with its other lane. */
const DevLinks = import.meta.env.DEV
  ? () => {
      const location = useLocation();
      return (
        <div class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          <span class="rounded-sm border border-dashed border-border-strong px-1.5 font-medium text-text-muted">
            Dev
          </span>
          <ul aria-label="Development" class="flex flex-wrap items-center gap-x-4 gap-y-2">
            <li>
              <a href={paths.dev.ui()} class={link}>
                UI workbench
              </a>
            </li>
            <li>
              <a href={`${paths()}${otherLaneSearch(location.search)}`} class={link}>
                {showsAuctions(location.search) ? "Show Top tokens" : "Show Open auctions"}
              </a>
            </li>
          </ul>
        </div>
      );
    }
  : () => null;
