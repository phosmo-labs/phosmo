// The page of every open auction on a desktop, with about thirty of them.

import { screen } from "@solidjs/testing-library";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser/context";

import { centre, poll, press, wheel } from "~/components/ui/browser-testing";

import { endsInPlace, fitsAt, items, loadsInPlace, openAuctions } from "./test-auctions";

vi.mock("~/lib/tokens", { spy: true });

afterEach(async () => {
  history.replaceState(null, "", "/");
  await page.viewport(1280, 800);
});

fitsAt([1280, 1024, 1023, 768], 800);
endsInPlace();
loadsInPlace();

test("another order, from a header or the keyboard, keeps the page where it is", async () => {
  await openAuctions("/auctions?view=table");
  await poll(() => items().length).toBe(30);
  await wheel({ x: 640, y: 500 }, 60);
  await poll(() => window.scrollY).toBe(60);
  await press(centre(screen.getByRole("button", { name: "Bids" })));
  await poll(() => items()[0]).toHaveTextContent("Mossback");
  expect(window.scrollY).toBe(60);
  const opened = screen.getByRole("button", { name: "Just opened" });
  // Focus alone would bring it into view.
  opened.focus({ preventScroll: true });
  await userEvent.keyboard("{Enter}");
  await poll(() => location.search).toContain("order=opened");
  expect(window.scrollY).toBe(60);
  expect(opened).toHaveFocus();
});
