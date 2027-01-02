import { cleanup, fireEvent, render, screen, waitFor, within } from "@solidjs/testing-library";
import { Loading } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";

import { Router } from "~/router";

import { AppFooter } from "./app-footer";
import { AuctionsShown } from "./auctions";
import { ThemeProvider } from "./theme";

afterEach(() => {
  cleanup();
  history.replaceState(null, "", "/");
});

/** The footer under a page, as the app has it. */
function renderAt(path: string, auctions = true) {
  history.replaceState(null, "", path);
  render(() => (
    <Router>
      {(props) => (
        <ThemeProvider>
          <Loading>{props.children}</Loading>
          <AuctionsShown value={() => auctions}>
            <AppFooter />
          </AuctionsShown>
        </ThemeProvider>
      )}
    </Router>
  ));
}

test("every link within Phosmo leads to a page that exists", async () => {
  renderAt("/score");
  await screen.findByRole("heading", { level: 1, name: "How the score works" });
  const files = Object.keys(import.meta.glob("/src/routes/**/*.tsx"));
  const links = within(screen.getByRole("contentinfo"))
    .getAllByRole("link")
    .map((link) => new URL(link.getAttribute("href")!, location.href))
    .filter(({ origin }) => origin === location.origin);
  expect(links.length).toBeGreaterThan(7);
  for (const { pathname } of links) {
    const page = `/src/routes${pathname.replace(/\/$/, "")}`;
    expect(files.includes(`${page}.tsx`) || files.includes(`${page}/index.tsx`), pathname).toBe(
      true,
    );
  }
});

test("it links the open auctions only while the app shows auctions", async () => {
  renderAt("/score");
  await screen.findByRole("heading", { level: 1, name: "How the score works" });
  expect(screen.getByRole("link", { name: "Open auctions" })).toHaveAttribute("href", "/auctions");
  cleanup();

  renderAt("/score", false);
  await screen.findByRole("heading", { level: 1, name: "How the score works" });
  expect(screen.getByRole("link", { name: "All tokens" })).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Open auctions" })).toBeNull();
});

test("the footer leads to the risk and terms page, which holds every disclaimer", async () => {
  renderAt("/score");
  await screen.findByRole("heading", { level: 1, name: "How the score works" });

  fireEvent.click(screen.getByRole("link", { name: "Risk and terms" }));
  await screen.findByRole("heading", { level: 1, name: "Risk and terms" });

  await waitFor(() => expect(document.title).toBe("Risk and terms - Phosmo"));
  const text = screen.getByRole("main").textContent.replace(/\s+/g, " ");
  for (const disclaimer of [
    "It doesn't issue, own or vouch for any token listed here.",
    "Phosmo's lists are sorted automatically by their numbers and recommend no token",
    "a token's score describes how its launch is set up, not whether the token will hold any value.",
    "Prices are highly volatile and can fall to zero. Only commit what you can afford to lose.",
  ]) {
    expect(text).toContain(disclaimer);
  }
  expect(screen.getByRole("link", { name: "token's score" })).toHaveAttribute("href", "/score");
});
