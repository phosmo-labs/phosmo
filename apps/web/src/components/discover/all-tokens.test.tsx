// The page of every token, with the header's search over it, as the router
// opens them. What a list holds is the server's (server/tokens-mock.test.ts):
// here a made-up one answers, and the tests read what it was asked for.

import { cleanup, fireEvent, render, screen, waitFor, within } from "@solidjs/testing-library";
import { Loading } from "solid-js";
import { afterAll, afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import { SearchField } from "~/components/app/search-field";
import type { AllTokensFilter, AllTokensPage } from "~/lib/token";
import * as tokens from "~/lib/tokens";
import { Router } from "~/router";

import { testAuction, testToken } from "./test-token";

const getAllTokens = vi.spyOn(tokens, "getAllTokens");
afterAll(() => getAllTokens.mockRestore());

const three = ["Fernling", "Hoot", "Basalt"].map((name, index) =>
  testToken({ id: `monad-0x${index}`, address: `0x${String(index).repeat(40)}`, name }),
);

/** Five pages of three, two tokens hidden for their name; a search finds one token and one auction. */
function answer(filter: AllTokensFilter): AllTokensPage {
  if (filter.q === "nothing") {
    return { tokens: [], total: 0, page: 1, pages: 1, known: 0, auctions: [] };
  }
  if (filter.q) {
    const { q } = filter;
    return {
      tokens: [testToken({ name: `Found ${q}` })],
      total: 1,
      page: 1,
      pages: 1,
      known: 0,
      auctions: [testAuction()],
    };
  }
  return { tokens: three, total: 112, page: filter.page, pages: 5, known: 2, auctions: [] };
}

beforeEach(() => {
  // jsdom has none.
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  getAllTokens.mockReset().mockImplementation((filter) => Promise.resolve(answer(filter)));
});
afterEach(() => {
  cleanup();
  vi.mocked(window.scrollTo).mockRestore();
  history.replaceState(null, "", "/");
});

function open(url: string) {
  history.replaceState(null, "", url);
  render(() => (
    <Router>
      {(props) => (
        <Loading>
          <SearchField />
          {props.children}
        </Loading>
      )}
    </Router>
  ));
}
const asked = () => getAllTokens.mock.lastCall?.[0];
const at = () => location.pathname + location.search;
const link = (name: string | RegExp) => screen.findByRole("link", { name });
const heading = (name: RegExp) => screen.findByRole("heading", { level: 1, name });
const search = () => screen.findByRole("searchbox", { name: "Search tokens" });

test("opens as a table, with how many tokens there are and the page they are on", async () => {
  open("/tokens");
  expect(await screen.findByRole("table")).toBeInTheDocument();
  expect(await heading(/112 ?tokens/)).toBeInTheDocument();
  expect(screen.getByRole("radio", { name: /table|list/i })).toBeChecked();
  const status = screen.getAllByRole("status").map((element) => element.textContent);
  expect(status).toContain("112 tokens, page 1 of 5, sorted by new holders (24h), most first");
  await waitFor(() => expect(document.title).toBe("All tokens - Phosmo"));
});

test("the cards stay a switch away, and the URL remembers them", async () => {
  open("/tokens?sort=age&page=2");
  await screen.findByRole("table");
  fireEvent.click(screen.getByRole("radio", { name: /cards|grid/i }));
  await waitFor(() => expect(at()).toBe("/tokens?view=cards"));
  await waitFor(() => expect(screen.queryByRole("table")).toBeNull());
  expect(asked()).toMatchObject({ page: 1 });
});

test("a page link leads on with the same list, and the keyboard goes to its top", async () => {
  open("/tokens?show=new");
  fireEvent.click(await link("Page 2"));
  await waitFor(() => expect(at()).toBe("/tokens?show=new&page=2"));
  await waitFor(() => expect(asked()).toMatchObject({ chip: "new", page: 2 }));
  expect(await heading(/112/)).toHaveFocus();
  await waitFor(async () => expect(await link("Page 2")).toHaveAttribute("aria-current", "page"));
  expect(await link("Page 1")).toHaveAttribute("href", "/tokens?show=new");
});

test("another list starts at its first page", async () => {
  open("/tokens?page=3");
  await screen.findByRole("table");
  fireEvent.click(screen.getByRole("button", { name: /^Top/ }));
  await waitFor(() => expect(at()).toBe("/tokens?show=top"));
  await waitFor(() => expect(asked()).toMatchObject({ chip: "top", page: 1 }));
  // Its page links lead on in that list.
  await waitFor(async () =>
    expect(await link("Page 2")).toHaveAttribute("href", "/tokens?show=top&page=2"),
  );
});

test("says how many tokens are hidden for their name, and shows them on request, on the same page", async () => {
  open("/tokens?page=2");
  const show = await link("Show");
  expect(show.parentElement).toHaveTextContent("2 hidden · Show");
  const why = screen.getByRole("button", { name: "Why they are hidden" });
  fireEvent.click(why);
  expect(await screen.findByText(/None of them is that token/)).toBeVisible();
  fireEvent.click(show);
  await waitFor(() => expect(at()).toBe("/tokens?page=2&known=show"));
  expect((await link("Hide")).parentElement).toHaveTextContent("2 shown · Hide");
  expect(asked()).toMatchObject({ showKnown: true, page: 2 });
});

test("a search from another page opens here on Enter, not while typing", async () => {
  open("/score");
  await screen.findByRole("heading", { level: 1, name: "How the score works" });
  const field = await search();
  fireEvent.input(field, { target: { value: "moss" } });
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(at()).toBe("/score");
  field.closest("form")?.requestSubmit();
  await waitFor(() => expect(at()).toBe("/tokens?q=moss"));
  expect(await heading(/Results/)).toBeInTheDocument();
  await waitFor(() => expect(document.title).toBe("moss - Search - Phosmo"));
});

test("here a search filters as you type, from the first page", async () => {
  open("/tokens?show=new&page=3");
  await screen.findByRole("table");
  const entries = history.length;
  fireEvent.input(await search(), { target: { value: " moss" } });
  await waitFor(() => expect(at()).toBe("/tokens?show=new&q=moss"));
  await waitFor(() => expect(asked()).toMatchObject({ chip: "new", q: "moss", page: 1 }));
  // Back leaves the page rather than undoing letters.
  expect(history.length).toBe(entries);
});

test("open auctions come first in a search, and count as results", async () => {
  open("/tokens?q=tide");
  const auctions = (await screen.findByRole("heading", { name: "Open auctions" })).closest(
    "section",
  )!;
  expect(within(auctions).getByRole("link", { name: /^Tidepool/ })).toBeInTheDocument();
  expect(within(auctions).getByRole("link", { name: /^View all ?open auctions$/ })).toHaveAttribute(
    "href",
    "/auctions",
  );
  expect(screen.getByRole("heading", { name: "Launched" })).toBeInTheDocument();
  expect(await heading(/Results ?2 ?tokens/)).toBeInTheDocument();
  // A search finds well-known names by itself, and there is one page.
  expect(screen.queryByRole("button", { name: /^Why they/ })).toBeNull();
  expect(screen.queryByRole("navigation", { name: "Pages" })).toBeNull();
});

test("a search that finds nothing offers every token again", async () => {
  open("/tokens?q=nothing&show=new&known=show");
  expect(await screen.findByText("No tokens match")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
  await waitFor(() => expect(at()).toBe("/tokens?known=show"));
  expect(await search()).toHaveValue("");
  expect(await screen.findByRole("table")).toBeInTheDocument();
});
