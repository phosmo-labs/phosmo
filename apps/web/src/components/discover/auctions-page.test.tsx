// The auctions page, as the router opens it. The server's answer
// is made up here; the order is the page's own work (lib/auctions.test.ts has
// its rules), and so is what happens when an auction ends under the reader.

import { cleanup, fireEvent, render, screen, waitFor, within } from "@solidjs/testing-library";
import { flush, Loading } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

import { AuctionsShown } from "~/components/app/auctions";
import type { AuctionToken } from "~/lib/token";
import * as tokens from "~/lib/tokens";
import { Router } from "~/router";

import { NOW, spoken, testAuction, testLaunched, testMissed } from "./test-token";

const MINUTE = 60_000;
const at = (minutes: number) => new Date(NOW.getTime() + minutes * MINUTE).toISOString();

function auction(name: string, opened: number, ends: number, bids: bigint): AuctionToken {
  return testAuction({
    id: `monad-${name}`,
    name,
    ticker: name.toUpperCase(),
    startsAt: at(opened),
    launchesAt: at(ends),
    bids: bids * 10n ** 18n,
  });
}
// As the server sends them, soonest first.
const three = [
  auction("Soon", -50, 10, 200n),
  auction("Fresh", -5, 55, 900n),
  auction("Late", -20, 100, 400n),
];

let mocked: { mockRestore: () => void }[] = [];
const getOpenAuctions = () => vi.mocked(tokens.getOpenAuctions);
const getEndedAuctions = () => vi.mocked(tokens.getEndedAuctions);
beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date", "setInterval", "clearInterval"] });
  mocked = [
    vi.spyOn(window, "scrollTo").mockImplementation(() => {}),
    vi.spyOn(tokens, "getOpenAuctions").mockResolvedValue(three),
    vi
      .spyOn(tokens, "getEndedAuctions")
      .mockResolvedValue([
        testMissed({ id: "monad-short", name: "Short", endedAt: at(-6) }),
        testLaunched({ id: "monad-made", name: "Made" }),
      ]),
  ];
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  for (const mock of mocked) mock.mockRestore();
  history.replaceState(null, "", "/");
});

function open(url: string) {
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
}
const url = () => location.pathname + location.search;
const heading = (name: RegExp) => screen.findByRole("heading", { level: 1, name });
const names = () =>
  screen.getAllByRole("link", { name: /\$/ }).map((link) => link.textContent?.split("$")[0]);
/** The names down the table, whose rows for a phone are in jsdom too. */
const rows = () =>
  within(screen.getByRole("table"))
    .getAllByRole("link")
    .map((link) => /Soon|Fresh|Late/.exec(link.textContent ?? "")?.[0]);
const chip = (name: string) => screen.getByRole("button", { name });
const status = () => screen.getByRole("status");
/** Time passes, for the clocks that read it each second. */
function pass(minutes: number) {
  vi.setSystemTime(NOW.getTime() + minutes * MINUTE);
  vi.advanceTimersByTime(1_000);
  flush();
}

test("opens as cards, the soonest to end first, with how many there are", async () => {
  open("/auctions");
  expect(await heading(/^Open auctions ?3 ?auctions$/)).toBeInTheDocument();
  expect(names()).toEqual(["Soon", "Fresh", "Late"]);
  expect(chip("Ending soon")).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("radio", { name: "Cards" })).toBeChecked();
  expect(screen.queryByRole("table")).toBeNull();
  expect(status()).toHaveTextContent("3 auctions, ending soonest first");
  await waitFor(() => expect(document.title).toBe("Open auctions - Phosmo"));
});

test("another order goes into the URL, replaces the entry and asks the server nothing", async () => {
  open("/auctions");
  await heading(/3/);
  const entries = history.length;
  const asked = getOpenAuctions().mock.calls.length;
  fireEvent.click(chip("Just opened"));
  await waitFor(() => expect(url()).toBe("/auctions?order=opened"));
  await waitFor(() => expect(names()).toEqual(["Fresh", "Late", "Soon"]));
  expect(status()).toHaveTextContent("3 auctions, latest opened first");
  fireEvent.click(chip("Most bids"));
  await waitFor(() => expect(url()).toBe("/auctions?order=bids"));
  await waitFor(() => expect(names()).toEqual(["Fresh", "Late", "Soon"]));
  // Pressed again it stays.
  fireEvent.click(chip("Most bids"));
  flush();
  expect(url()).toBe("/auctions?order=bids");
  fireEvent.click(chip("Ending soon"));
  await waitFor(() => expect(url()).toBe("/auctions"));
  expect(history.length).toBe(entries);
  expect(getOpenAuctions()).toHaveBeenCalledTimes(asked);
});

test("the table keeps the order, and a link opens both", async () => {
  open("/auctions?order=bids");
  await heading(/3/);
  fireEvent.click(screen.getByRole("radio", { name: "Table" }));
  await waitFor(() => expect(url()).toBe("/auctions?order=bids&view=table"));
  await waitFor(() => expect(rows()).toEqual(["Fresh", "Late", "Soon"]));
  cleanup();

  open("/auctions?order=opened&view=table");
  expect(await screen.findByRole("table")).toBeInTheDocument();
  expect(rows()).toEqual(["Fresh", "Late", "Soon"]);
  expect(chip("Just opened")).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(screen.getByRole("radio", { name: "Cards" }));
  await waitFor(() => expect(url()).toBe("/auctions?order=opened"));
});

test("each order is a column: its header picks it and shows it", async () => {
  open("/auctions?view=table");
  const table = within(await screen.findByRole("table"));
  const column = (name: string) => table.getByRole("columnheader", { name });
  expect(table.getAllByRole("columnheader").map((head) => head.textContent)).toEqual([
    "Token",
    "Score",
    "Time left",
    "Bids",
    "Bidders",
    "Opened",
  ]);
  expect(column("Time left")).toHaveAttribute("aria-sort", "ascending");
  expect(rows()).toEqual(["Soon", "Fresh", "Late"]);
  fireEvent.click(within(column("Bids")).getByRole("button"));
  await waitFor(() => expect(url()).toBe("/auctions?view=table&order=bids"));
  await waitFor(() => expect(column("Bids")).toHaveAttribute("aria-sort", "descending"));
  expect(column("Time left")).not.toHaveAttribute("aria-sort", "ascending");
  expect(rows()).toEqual(["Fresh", "Late", "Soon"]);
  // It runs one way only.
  fireEvent.click(within(column("Bids")).getByRole("button"));
  flush();
  expect(url()).toBe("/auctions?view=table&order=bids");
});

test("a row says what the card says", async () => {
  open("/auctions?view=table");
  const row = within(await screen.findByRole("table")).getByRole("row", { name: /Soon/ });
  // The name is the row's header.
  const [score, left, bids, bidders, opened] = within(row)
    .getAllByRole("cell")
    .map((cell) => cell.textContent?.replace(/\s+/g, " "));
  expect(score).toContain("74");
  expect(left).toMatch(/^10:00/);
  expect(bids).toBe("200 MON");
  expect(bidders).toBe("38");
  expect(opened).toContain("50m");
});

test("an auction that ends keeps its place, and leaves with the next order", async () => {
  open("/auctions");
  await heading(/3/);
  pass(11);
  await waitFor(() => expect(screen.getByText("Launching")).toBeInTheDocument());
  expect(names()).toEqual(["Soon", "Fresh", "Late"]);
  expect(await heading(/^Open auctions ?2 ?auctions$/)).toBeInTheDocument();
  fireEvent.click(chip("Most bids"));
  await waitFor(() => expect(names()).toEqual(["Fresh", "Late"]));
  expect(status()).toHaveTextContent("2 auctions, most bid first");
});

test("it leaves with another view too, and on coming back to the tab", async () => {
  open("/auctions");
  await heading(/3/);
  pass(11);
  fireEvent.click(screen.getByRole("radio", { name: "Table" }));
  await waitFor(() => expect(rows()).toEqual(["Fresh", "Late"]));
  pass(56);
  expect(rows()).toEqual(["Fresh", "Late"]);
  document.dispatchEvent(new Event("visibilitychange"));
  flush();
  expect(rows()).toEqual(["Late"]);
  expect(await heading(/^Open auctions ?1 ?auction$/)).toBeInTheDocument();
});

test("its end leads on to all tokens, in either view", async () => {
  open("/auctions");
  await heading(/3/);
  const link = () => screen.getByRole("link", { name: "View all tokens" });
  expect(link()).toHaveAttribute("href", "/tokens");
  fireEvent.click(screen.getByRole("radio", { name: "Table" }));
  await waitFor(() => expect(rows()).toHaveLength(3));
  expect(link()).toHaveAttribute("href", "/tokens");
});

test("once the last one is over and gone, it says what an auction is and leads on", async () => {
  open("/auctions");
  await heading(/3/);
  pass(101);
  expect(names()).toHaveLength(3);
  fireEvent.click(chip("Just opened"));
  expect(await screen.findByText("No auction is open right now")).toBeInTheDocument();
  expect(await heading(/^Open auctions ?0 ?auctions$/)).toBeInTheDocument();
});

test("with none open from the start, the same", async () => {
  getOpenAuctions().mockResolvedValue([]);
  open("/auctions?view=table");
  expect(await screen.findByText("No auction is open right now")).toBeInTheDocument();
  expect(screen.getByText(/sold bit by bit before it starts trading/)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "View all tokens" })).toHaveAttribute("href", "/tokens");
  expect(screen.getByRole("link", { name: "How auctions work" })).toHaveAttribute(
    "href",
    "/how-it-works#auction",
  );
  expect(screen.queryByRole("table")).toBeNull();
});

test("the last chip lists those that just ended, launched or not, and asks for them only then", async () => {
  open("/auctions");
  await heading(/3/);
  expect(getEndedAuctions()).not.toHaveBeenCalled();
  fireEvent.click(chip("Just ended"));
  await waitFor(() => expect(url()).toBe("/auctions?order=ended"));
  expect(await heading(/^Ended auctions ?2 ?auctions ?in ?the last ?24h$/)).toBeInTheDocument();
  await waitFor(() => expect(names()).toEqual(["Short", "Made"]));
  expect(chip("Just ended")).toHaveAttribute("aria-pressed", "true");
  expect(status()).toHaveTextContent("2 auctions, latest ended first");
  await waitFor(() => expect(document.title).toBe("Ended auctions - Phosmo"));
  const [missed, launched] = screen.getAllByRole("article").map(spoken);
  expect(missed).toMatch(/Minimum missed.*Refunds open.*Raised 2,240 MON of 3,000 MON/);
  expect(missed).toMatch(/Bidders: 38.*Ended 6 minutes ago/);
  expect(missed).not.toContain("74");
  expect(launched).toMatch(/74.*Market cap 21.4K MON.*Since launch \+12.4%/);
  expect(launched).toMatch(/Raised 4,820 MON.*Launched 3 hours ago/);
  fireEvent.click(chip("Ending soon"));
  await waitFor(() => expect(url()).toBe("/auctions"));
  await waitFor(() => expect(names()).toEqual(["Soon", "Fresh", "Late"]));
});

test("their table has columns of its own, and none to sort by", async () => {
  open("/auctions?order=ended&view=table");
  const table = within(await screen.findByRole("table"));
  expect(getOpenAuctions()).not.toHaveBeenCalled();
  expect(table.getAllByRole("columnheader").map((head) => head.textContent)).toEqual([
    "Token",
    "Score",
    "Raised",
    "Bidders",
    "Market cap",
    "Since launch",
    "Ended",
  ]);
  for (const head of table.getAllByRole("columnheader")) {
    expect(within(head).queryByRole("button")).toBeNull();
  }
  const cells = (name: RegExp) =>
    within(table.getByRole("row", { name })).getAllByRole("cell").map(spoken);
  expect(cells(/Made/).slice(1, 5)).toEqual(["Raised 4.82K MON", "38", "21.4K MON", "+12.4%"]);
  expect(cells(/Short/).slice(0, 4)).toEqual([
    "None",
    "Raised 2.24K MON of 3K MON",
    "38",
    "Minimum missed",
  ]);
});

test("with none open it leads to those that just ended, and with none of them it says so", async () => {
  getOpenAuctions().mockResolvedValue([]);
  getEndedAuctions().mockResolvedValue([]);
  open("/auctions");
  fireEvent.click(await screen.findByRole("button", { name: "See what just ended" }));
  expect(await screen.findByText("No auction ended in the last 24 hours")).toBeInTheDocument();
  expect(url()).toBe("/auctions?order=ended");
  expect(screen.getByRole("link", { name: "View all tokens" })).toHaveAttribute("href", "/tokens");
});
