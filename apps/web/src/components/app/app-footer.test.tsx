import { cleanup, fireEvent, render, screen, waitFor } from "@solidjs/testing-library";
import { Loading } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";

import { Router } from "~/router";

import { AppFooter } from "./app-footer";
import { ThemeProvider } from "./theme";

afterEach(() => {
  cleanup();
  history.replaceState(null, "", "/");
});

test("the footer leads to the risk and terms page, which holds every disclaimer", async () => {
  history.replaceState(null, "", "/score");
  render(() => (
    <Router>
      {(props) => (
        <ThemeProvider>
          <Loading>{props.children}</Loading>
          <AppFooter />
        </ThemeProvider>
      )}
    </Router>
  ));
  await screen.findByRole("heading", { level: 1, name: "How the score works" });

  fireEvent.click(screen.getByRole("link", { name: "Risk and terms" }));
  await screen.findByRole("heading", { level: 1, name: "Risk and terms" });

  await waitFor(() => expect(document.title).toBe("Risk and terms - Phosmo"));
  const text = screen.getByRole("main").textContent.replace(/\s+/g, " ");
  for (const disclaimer of [
    "It doesn't issue, own or vouch for any token listed here.",
    "Discover's lists are sorted automatically by their numbers and recommend no token",
    "a token's score describes how its launch is set up, not whether the token will hold any value.",
    "Prices are highly volatile and can fall to zero. Only commit what you can afford to lose.",
  ]) {
    expect(text).toContain(disclaimer);
  }
  expect(screen.getByRole("link", { name: "token's score" })).toHaveAttribute("href", "/score");
});
