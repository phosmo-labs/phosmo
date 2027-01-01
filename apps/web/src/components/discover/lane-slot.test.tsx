import { cleanup, render, screen, within } from "@solidjs/testing-library";
import { Loading } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import * as tokens from "~/lib/tokens";
import { Router } from "~/router";

import { LaneSlot } from "./lane-slot";
import { testAuction, testToken } from "./test-token";

const auctions = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    testAuction({ id: `monad-0x${index}`, name: `Auction ${index + 1}` }),
  );

let mocked: { mockRestore: () => void }[] = [];
beforeEach(() => {
  mocked = [
    vi.spyOn(tokens, "getOpenAuctions").mockResolvedValue(auctions(8)),
    vi.spyOn(tokens, "getTopTokens").mockResolvedValue([testToken({ name: "Basalt" })]),
  ];
});
afterEach(() => {
  cleanup();
  for (const mock of mocked) mock.mockRestore();
});

/** The lane inside a router, which its links need. */
async function lane(shown: boolean, card: RegExp) {
  render(() => (
    <Router>
      {() => (
        <Loading>
          <LaneSlot auctions={shown} />
        </Loading>
      )}
    </Router>
  ));
  const link = await screen.findByRole("link", { name: card });
  return within(link.closest("section")!);
}

test("shows the first six auctions, counts them all and links to the rest", async () => {
  const section = await lane(true, /^Auction 1\$/);
  const cards = section.getAllByRole("listitem");
  expect(cards).toHaveLength(6);
  expect(cards[5]).toHaveTextContent("Auction 6");
  expect(section.getByRole("heading", { level: 2 }).textContent).toMatch(
    /^Open auctions\s?8 tokens$/,
  );
  expect(section.getByRole("link", { name: /^View all ?open auctions$/ })).toHaveAttribute(
    "href",
    "/auctions",
  );
});

test("links to the page with a few too: it has the table and the orders", async () => {
  vi.mocked(tokens.getOpenAuctions).mockResolvedValue(auctions(2));
  const section = await lane(true, /^Auction 1\$/);
  expect(section.getAllByRole("listitem")).toHaveLength(2);
  expect(section.getByRole("link", { name: /^View all ?open auctions$/ })).toBeInTheDocument();
});

test("Top tokens take its place while none is open, or auctions are off, without the link", async () => {
  vi.mocked(tokens.getOpenAuctions).mockResolvedValue([]);
  const none = await lane(true, /^Basalt/);
  expect(none.getByRole("heading", { level: 2 }).textContent).toMatch(/^Top tokens/);
  expect(screen.queryByRole("link", { name: /^View all/ })).toBeNull();
  cleanup();

  const off = await lane(false, /^Basalt/);
  expect(off.getByRole("heading", { level: 2 }).textContent).toMatch(/^Top tokens/);
  expect(screen.queryByRole("link", { name: /^View all/ })).toBeNull();
});
