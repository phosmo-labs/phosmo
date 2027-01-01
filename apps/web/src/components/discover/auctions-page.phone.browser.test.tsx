// The page of every open auction on a phone, with about thirty of them: where
// the card and the two-line row have the least room for the longest figures.

import { screen } from "@solidjs/testing-library";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser/context";

import { centre, poll, tap } from "~/components/ui/browser-testing";

import { endsInPlace, fitsAt, items, loadsInPlace, openAuctions } from "./test-auctions";

vi.mock("~/lib/tokens", { spy: true });

afterEach(async () => {
  history.replaceState(null, "", "/");
  await page.viewport(390, 844);
});

fitsAt([390, 375, 372, 368, 360, 320], 800);
endsInPlace();
loadsInPlace();

test("the orders fit beside each other down to 360px, without scrolling", async () => {
  await openAuctions("/auctions");
  for (const width of [390, 375, 360]) {
    await page.viewport(width, 800);
    const last = screen.getByRole("button", { name: "Most bids" });
    await poll(() => last.getBoundingClientRect().right).toBeLessThanOrEqual(width - 16);
  }
});

test("a tap on an order sorts the rows, and on the switch brings the cards back", async () => {
  await openAuctions("/auctions?view=table");
  await poll(() => items().length).toBe(30);
  await tap(centre(screen.getByRole("button", { name: "Most bids" })));
  await poll(() => items()[0]).toHaveTextContent("Mossback");
  await tap(centre(screen.getByRole("radio", { name: "Cards" })));
  await poll(() => items()[0]?.querySelector("article")).toBeVisible();
  expect(items()[0]).toHaveTextContent("Mossback");
  expect(location.search).toBe("?order=bids");
});
