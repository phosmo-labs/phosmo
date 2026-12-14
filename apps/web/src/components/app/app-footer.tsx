import { For } from "solid-js";

import { ThemeMenuLink } from "./theme";

// The end of every page: what Phosmo is and how it works, then settings and
// the theme. None of these pages exist yet, so their links land on the 404
// page until they do; switch them to `paths` then.

const about = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/score-method", label: "Score method" },
  { href: "/fees", label: "Fees" },
  { href: "/terms", label: "Risk and terms" },
];

const link =
  "rounded-sm text-text-muted transition-colors duration-fast hover:text-text cursor-pointer";

// A middle dot between items, drawn by CSS so screen readers don't read it.
const dotted =
  "flex flex-wrap items-center gap-x-2 gap-y-2 [&>li+li]:before:mr-2 [&>li+li]:before:text-text-muted [&>li+li]:before:content-['·']";

export function AppFooter() {
  return (
    <footer class="border-t border-border">
      <div class="mx-auto flex max-w-[83rem] flex-col gap-4 px-4 py-6 text-sm md:flex-row md:items-center md:justify-between md:px-6">
        <nav aria-label="About Phosmo">
          <ul class={dotted}>
            <For each={about}>
              {(page) => (
                <li>
                  <a href={page.href} class={link}>
                    {page.label}
                  </a>
                </li>
              )}
            </For>
          </ul>
        </nav>
        <ul class={dotted}>
          <li>
            <a href="/settings" class={link}>
              Settings
            </a>
          </li>
          <li>
            <ThemeMenuLink class={link} />
          </li>
        </ul>
      </div>
    </footer>
  );
}
