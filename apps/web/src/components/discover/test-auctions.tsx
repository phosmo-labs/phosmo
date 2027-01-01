// The page of open auctions in a real browser, for its two test files: about
// thirty of them, some as long as they get, where the mock data has five.

import { render, screen } from "@solidjs/testing-library";
import { Loading } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser/context";

import { AuctionsShown } from "~/components/app/auctions";
import { poll, settled } from "~/components/ui/browser-testing";
import type { AuctionToken } from "~/lib/token";
import * as tokens from "~/lib/tokens";
import { Router } from "~/router";

import { testAuction } from "./test-token";

const MINUTE = 60_000;

/** Auctions open now, soonest first. Every fifth has the longest clock, total and count it can have. */
function manyAuctions(count = 30): AuctionToken[] {
  const now = Date.now();
  return Array.from({ length: count }, (_, index) => {
    const long = index % 5 === 4;
    const ends = now + (long ? 200 + index : 20 + index) * MINUTE;
    return testAuction({
      id: `monad-${index}`,
      name: long ? "Mossback and the Extraordinarily Long Name" : `Auction ${index + 1}`,
      ticker: long ? "MOSSBACKS" : `A${index + 1}`,
      pair: long ? "USDC" : "MON",
      bids: long ? 888_888n * 10n ** 6n : BigInt(100 + index * 37) * 10n ** 18n,
      bidders: long ? 1_288 : index,
      startsAt: new Date(ends - 240 * MINUTE).toISOString(),
      launchesAt: new Date(ends).toISOString(),
    });
  }).sort((a, b) => a.launchesAt.localeCompare(b.launchesAt));
}

/** The page at a URL, once the auctions are on it. `answer` is what the server sends. */
export async function openAuctions(
  url: string,
  answer: AuctionToken[] | Promise<AuctionToken[]> = manyAuctions(),
) {
  vi.mocked(tokens.getOpenAuctions).mockReturnValue(Promise.resolve(answer));
  history.replaceState(null, "", url);
  render(() => (
    <Router>
      {(props) => (
        <AuctionsShown value={() => true}>
          <Loading>{props.children}</Loading>
        </AuctionsShown>
      )}
    </Router>
  ));
  await poll(() => screen.queryByRole("heading", { level: 1 })).toBeVisible();
}

const main = () => screen.getByRole("main");
/** The cards, or the rows of the table this screen shows. */
export const items = () =>
  [...main().querySelectorAll<HTMLElement>("ul > li, tbody > tr")].filter(
    (item) => item.offsetParent !== null,
  );
const box = (element: Element) => element.getBoundingClientRect();
const places = () => items().map((item) => [box(item).top, box(item).height]);

/** What sticks out of its card or row, by its text. */
function stickingOut() {
  return items().flatMap((item) =>
    [...item.querySelectorAll<HTMLElement>("h3, p, p *, time, th *, td *")]
      .filter((part) => box(part).width > 1 && box(part).right > box(item).right - 6)
      .map((part) => part.textContent),
  );
}

/** Nothing is wider than the screen or its card, as cards and as a table, at each width. */
export function fitsAt(widths: number[], height: number) {
  test.each(["cards", "table"])("as %s it fits every width", async (view) => {
    await openAuctions(`/auctions?view=${view}&order=opened`);
    await poll(() => items().length).toBe(30);
    for (const width of widths) {
      await page.viewport(width, height);
      await settled(main());
      expect(document.documentElement.scrollWidth, `the page at ${width}px`).toBe(width);
      expect(stickingOut(), `at ${width}px`).toEqual([]);
    }
  });
}

/** An auction ends while it is on screen, and everything stays where it was. */
export function endsInPlace() {
  test.each([
    ["cards", "ending"],
    ["table", "ending"],
    // Without its arrow, the header leaves "Launching" the least room.
    ["table", "bids"],
  ])("as %s, %s first, nothing moves when one ends", async (view, order) => {
    const [first, ...rest] = manyAuctions(4);
    const soon = { ...first!, launchesAt: new Date(Date.now() + 1_500).toISOString() };
    await openAuctions(`/auctions?view=${view}&order=${order}`, [soon, ...rest]);
    await poll(() => items().length).toBe(4);
    await settled(items()[0]!);
    const ending = items().find((item) => item.textContent?.includes("Auction 1$"))!;
    const columns = () => [...main().querySelectorAll("thead th")].map((head) => box(head).left);
    const before = [places(), columns()];
    expect(ending).not.toHaveTextContent("Launching");
    await expect.poll(() => ending, { timeout: 4_000 }).toHaveTextContent("Launching");
    expect([places(), columns()]).toEqual(before);
    await poll(() => screen.getByRole("heading", { level: 1 })).toHaveTextContent("3");
  });
}

/** What loads takes the place of its skeleton: the first one lands on the first. */
export function loadsInPlace() {
  test.each(["cards", "table"])("as %s it loads without a jump", async (view) => {
    let send!: (answer: AuctionToken[]) => void;
    await openAuctions(
      `/auctions?view=${view}`,
      new Promise((resolve) => {
        send = resolve;
      }),
    );
    const busy = () => main().querySelector("[aria-busy=true]");
    await poll(busy).toBeVisible();
    await settled(busy()!);
    // The table's skeleton has its header first, on a wide screen.
    const shapes = [...busy()!.children].filter((shape) => box(shape).height > 41);
    const [first, second] = shapes.map((shape) => [box(shape).top, box(shape).height]);
    send(manyAuctions());
    await poll(() => items().length).toBe(30);
    expect(places()[0]).toEqual(first);
    expect(places()[1]).toEqual(second);
  });
}
