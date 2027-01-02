import { cleanup, fireEvent, render, screen, within } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { NOW, spoken } from "~/components/discover/test-token";
import type { TokenDetails } from "~/lib/token";
import * as tokens from "~/lib/tokens";

import { testChart, testDetails } from "./test-details";
import { TokenNotFound } from "./token-not-found";
import { TokenPage } from "./token-page";

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  vi.spyOn(tokens, "getTokenChart").mockResolvedValue(testChart);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const page = (change: Partial<TokenDetails> = {}) =>
  render(() => <TokenPage token={testDetails(change)} />);
const section = (name: string) => screen.getByRole("region", { name });

describe("<TokenPage />", () => {
  test("names the token, who launched it and when", () => {
    page();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Fernling");
    const facts = spoken(screen.getByRole("banner"));
    expect(facts).toContain("$FERN");
    expect(facts).toContain("Founders: mossy.eth");
    expect(facts).toContain("Launched 6 days ago");
    expect(
      within(screen.getByRole("banner")).getByRole("button", { name: /^Copy token address/ }),
    ).toBeInTheDocument();
  });

  test("the header's score leads to the score's details, and the address stays", () => {
    page();
    const scroll = vi.fn<Element["scrollIntoView"]>();
    // jsdom has no layout to scroll.
    section("Score").scrollIntoView = scroll;
    // jsdom drops the spaces around the number.
    const link = within(screen.getByRole("banner")).getByRole("link", {
      name: /^Score ?84 ?of 100, Strong/,
    });
    expect(link).toHaveAttribute("href", "#score");
    fireEvent.click(link);
    expect(scroll).toHaveBeenCalledOnce();
    expect(section("Score")).toHaveFocus();
    expect(location.hash).toBe("");
  });

  test("a badge for each signal, but the auction, which the launch names in words", () => {
    page();
    const badges = within(screen.getAllByRole("list", { name: "Signals" })[0]);
    expect(badges.getAllByRole("button").map((badge) => badge.getAttribute("aria-label"))).toEqual([
      "Founders locked",
      "LP support",
    ]);
    expect(badges.getByRole("button", { name: "Founders locked" })).toHaveAccessibleDescription(
      "Founders locked for 90 days or more",
    );
    cleanup();
    page({ lpSupport: false, founders: [] });
    expect(screen.queryByRole("list", { name: "Signals" })).toBeNull();
  });

  test("a press on a badge shows its tip and stays where it is", async () => {
    page();
    const scroll = vi.fn<Element["scrollIntoView"]>();
    section("Score").scrollIntoView = scroll;
    const badges = within(screen.getAllByRole("list", { name: "Signals" })[0]);
    fireEvent.click(badges.getByRole("button", { name: "LP support" }));
    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "LP support: part of the fee goes back into the pool",
    );
    expect(scroll).not.toHaveBeenCalled();
  });

  test.each([
    ["Instant launch", undefined, "Instant launch", "Trades from its first block."],
    ["15m auction", 15, "Auction launch", "15 minutes of bids, then trading."],
    ["1h auction", 60, "Auction launch", "1 hour of bids, then trading."],
    ["1h 30m auction", 90, "Auction launch", "1 hour 30 minutes of bids, then trading."],
    ["4h auction", 240, "Auction launch", "4 hours of bids, then trading."],
  ])(
    "says how it was launched, and a press what that means: %s",
    async (label, minutes, type, line) => {
      page({ auction: minutes ? { minutes, bidders: 9, largest: 0.2 } : undefined });
      // A phone shows the first word alone; the name stays whole.
      fireEvent.click(within(screen.getByRole("banner")).getByRole("button", { name: label }));
      const card = await screen.findByRole("dialog", { name: type });
      expect(card).toHaveTextContent(line);
      expect(within(card).getAllByRole("listitem")).toHaveLength(3);
      const more = within(card).getByRole("link", {
        name: /^How it works ?\(opens in a new tab\)$/,
      });
      expect(more).toHaveAttribute("href", "/how-it-works");
      expect(more).toHaveAttribute("target", "_blank");
    },
  );

  test("its picture opens large, and the letter of a token without one doesn't", () => {
    page({ picture: "/moss.jpg" });
    fireEvent.click(screen.getByRole("button", { name: "Enlarge Fernling's picture" }));
    flush();
    expect(screen.getByRole("dialog", { name: "Fernling's picture" })).toBeInTheDocument();
    cleanup();
    page({ picture: undefined });
    expect(screen.queryByRole("button", { name: /^Enlarge/ })).toBeNull();
  });

  test("its figures leave the price to the trade box", () => {
    page();
    const labels = [...screen.getByRole("banner").querySelectorAll("dt")].map(spoken);
    expect(labels).toEqual(["Market cap", "Volume (24h)", "Liquidity", "Holders"]);
    expect(screen.getByRole("complementary", { name: "Trade" })).toHaveTextContent(
      "1 FERN = 0.0002314 MON",
    );
  });

  test("links out in a new tab, only where the founders gave a link", () => {
    page({ links: { website: "https://example.com/fernling" } });
    const website = screen.getByRole("link", { name: /Fernling's website/ });
    expect(website).toHaveAttribute("target", "_blank");
    expect(website).toHaveAttribute("rel", expect.stringContaining("noreferrer"));
    expect(screen.queryByRole("link", { name: /on X/ })).not.toBeInTheDocument();
  });

  test("the score with a sentence and the points for each factor", () => {
    page();
    const score = section("Score");
    expect(within(score).getByRole("meter")).toHaveAttribute("aria-valuetext", "84 of 100, Strong");
    const factors = within(score)
      .getAllByRole("listitem")
      .map((item) => spoken(item));
    expect(factors).toHaveLength(5);
    expect(factors[0]).toContain("Every founder: a 90-day cliff, then 60 days of release30 of 45");
    expect(factors[1]).toContain("The founders hold 6.5% of the supply together23 of 30");
    expect(factors[2]).toContain("40% of the trading fee goes back into the pool12 of 15");
    expect(factors[4]).toContain("Auction bonus");
    expect(factors[4]).toContain("212 bidders; the largest put in 4% of the total+9");
    expect(score).not.toHaveTextContent("The points add up to");
    expect(score).toHaveTextContent("After launch it can only go up");
  });

  test("an instant launch's score says nothing of an auction it never had", () => {
    page({ auction: undefined, launch: "instant", bonus: undefined });
    const score = section("Score");
    expect(within(score).getAllByRole("listitem")).toHaveLength(4);
    expect(score.textContent).not.toMatch(/auction|bid/i);
  });

  test("a capped score says why it is below its points", () => {
    const [first, second] = testDetails().founders;
    page({ score: 49, founders: [first, { ...second, lockDays: 0 }] });
    expect(section("Score")).toHaveTextContent(
      "The points add up to 84, but a score stops at 49 unless every founder's tokens are locked for 7 days or more.",
    );
  });

  test("the founders: role, record, share and lock", () => {
    page();
    const [issuer, other] = within(section("Founders")).getAllByRole("listitem");
    expect(issuer).toHaveTextContent("mossy.eth");
    expect(issuer).toHaveTextContent("Issuer. 2 past launches, both still trading.");
    expect(issuer).toHaveTextContent("4.0% of the supply");
    expect(issuer).toHaveTextContent("Cliff ends Mar 8, then 60 days of release");
    expect(other).toHaveTextContent("Co-founder.");
  });

  test("a founder without tokens has nothing to lock, in the list and in the score", () => {
    const [mossy, other] = testDetails().founders;
    const none = { lockDays: 0, releaseDays: 0, share: 0 };
    page({ founders: [mossy, { ...other, ...none }] });
    const [, second] = within(section("Founders")).getAllByRole("listitem");
    expect(second).toHaveTextContent("No tokens");
    expect(second.textContent).not.toMatch(/locked/i);
    expect(section("Score")).toHaveTextContent(
      "1 of 2 founders holds tokens: a 90-day cliff, then 60 days of release",
    );
    cleanup();
    page({ founders: [{ ...mossy, ...none }] });
    expect(section("Score")).toHaveTextContent(
      "The founder holds no tokens, so there is nothing to lock",
    );
    expect(section("Founders")).not.toHaveTextContent("Not locked");
    // A phone's closed row says it in short.
    expect(screen.getByRole("button", { name: /^Founders/ })).toHaveTextContent("1, no tokens");
  });

  test("holders: the supply as a whole, then the pool and each wallet, the founders marked", () => {
    page();
    const card = section("Activity and holders");
    fireEvent.click(within(card).getByRole("tab", { name: "Holders 2,310" }));
    flush();
    const holders = within(card).getByRole("tabpanel", { name: "Holders 2,310" });
    expect(within(holders).getAllByRole("listitem").map(spoken)).toEqual([
      "Locked pool 58.4%",
      "Founders 6.5%",
      "Next wallet 2.2%",
      "Everyone else 32.9%",
    ]);
    expect(
      within(holders)
        .getAllByRole("row")
        .map((row) => [...(row as HTMLTableRowElement).cells].map((cell) => cell.textContent)),
    ).toEqual([
      ["Wallet", "Share", "Tokens", "Value"],
      ["Locked pool", "58.4%", "584M", "135K MON"],
      ["mossy.ethFounder, locked until Mar 8", "4.0%", "40M", "9.25K MON"],
      ["0x2222…2222Founder, locked until Mar 8", "2.5%", "25M", "5.78K MON"],
      ["0xdddd…dddd", "2.2%", "22M", "5.09K MON"],
    ]);
    // Its filter goes with the activity.
    expect(within(card).queryByRole("radiogroup")).not.toBeInTheDocument();
  });

  test("where the fee goes: what was paid, and each part of it", () => {
    page();
    const fees = section("Where the trading fee goes");
    expect(fees).toHaveTextContent("0.5% of every trade, 2,600 MON so far");
    const parts = within(fees).getAllByRole("listitem");
    expect(parts[0]).toHaveTextContent("Back into the pool");
    expect(parts[1]).toHaveTextContent("Fee recipient, issuer650 MON25%");
    expect(parts[2]).toHaveTextContent("Team walletFee recipient, 0x5555…5555");
    expect(parts[3]).toHaveTextContent(
      "Phosmo0.1% of every trade, for building and running Phosmo520 MON20%",
    );
    // The same colours in the bar and beside the names.
    const tones = ["bg-split-pool", "bg-split-person-1", "bg-split-person-2", "bg-split-rest"];
    for (const [i, part] of parts.entries())
      expect(part.querySelector("[aria-hidden]")).toHaveClass(tones[i]);
    expect(fees.querySelectorAll(tones.map((tone) => `.${tone}`).join())).toHaveLength(8);
    expect(fees).toHaveTextContent("frozen at launch and can't change, Phosmo's part included");
    expect(fees).toHaveTextContent("In the first 50 blocks after launch");
  });

  test("no description says so", () => {
    page({ about: [], edits: 0 });
    expect(section("About")).toHaveTextContent("The founders didn't add a description.");
    expect(section("About")).toHaveTextContent("Not edited");
  });

  test("no founder locks, no contract for them", () => {
    page({ contracts: { pool: `0x${"c".repeat(64)}`, poolLock: `0x${"8".repeat(40)}` } });
    const contracts = section("Contracts");
    expect(within(contracts).queryByText("Founder locks")).not.toBeInTheDocument();
    expect(within(contracts).getByRole("button", { name: "Copy pool ID" })).toBeInTheDocument();
  });

  test("each contract opens on the explorer and copies; the pool's ID only copies", () => {
    page();
    const contracts = within(section("Contracts"));
    const { address, contracts: of } = testDetails();
    expect(contracts.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(
      [address, of.poolLock, of.founderLocks].map(
        (value) => `https://monadscan.com/address/${value}`,
      ),
    );
    expect(
      contracts.getAllByRole("button").map((button) => button.getAttribute("aria-label")),
    ).toEqual([
      "Copy token address",
      "Copy pool ID",
      "Copy pool lock address",
      "Copy founder locks address",
    ]);
  });

  test("every wallet leads to its own page, by its face and its name", () => {
    page();
    // The links a screen reader finds: a face beside a name is the same link again.
    const links = (element: HTMLElement) =>
      within(element)
        .getAllByRole("link")
        .map((link) => link.getAttribute("href"))
        .filter((href) => href?.startsWith("/wallet/"));
    const wallet = (digit: string) => `/wallet/0x${digit.repeat(40)}`;
    // Once for a phone and once from md up: jsdom shows both.
    expect(links(screen.getByRole("banner"))).toEqual([wallet("1"), wallet("1")]);
    expect(links(section("Founders"))).toEqual([wallet("1"), wallet("2")]);
    expect(links(section("Activity and holders"))).toContain(wallet("b"));
    expect(links(section("Where the trading fee goes"))).toEqual([wallet("1"), wallet("5")]);
    fireEvent.click(screen.getByRole("tab", { name: "Holders 2,310" }));
    flush();
    expect(links(section("Activity and holders"))).toEqual(
      expect.arrayContaining([wallet("1"), wallet("2"), wallet("d")]),
    );
    // Each face leads there too, for a pointer.
    const faces = [...section("Founders").querySelectorAll("a[aria-hidden=true]")];
    expect(faces.map((face) => face.getAttribute("href"))).toEqual([wallet("1"), wallet("2")]);
    for (const face of faces) expect(face).toHaveAttribute("tabindex", "-1");
  });

  test("a closed section's line holds no link: it is a button", () => {
    const { activity } = testDetails();
    page({ activity: activity.slice(1) });
    const line = screen.getByRole("button", { name: /^Activity/ });
    expect(line).toHaveTextContent("0xbbbb…bbbb sold");
    expect(within(line).queryByRole("link")).toBeNull();
  });

  test("the small screen's sections open one by one, Founders first", () => {
    page();
    const holders = screen.getByRole("button", { name: /^Holders/ });
    expect(screen.getByRole("button", { name: /^Founders 2, all locked/ })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(holders).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(holders);
    flush();
    expect(holders).toHaveAttribute("aria-expanded", "true");
  });

  test("its bar says what the token is worth and opens the trade form on the side pressed", async () => {
    const { container } = page();
    expect(container.querySelector("[data-slot=trade-bar]")).toHaveTextContent(
      "FernlingMarket cap 231K MON+21.7%",
    );
    fireEvent.click(screen.getByRole("button", { name: "Sell" }));
    const dialog = await screen.findByRole("dialog", { name: "Trade Fernling" });
    expect(within(dialog).getByRole("radio", { name: "Sell" })).toBeChecked();
    expect(within(dialog).getByRole("textbox", { name: "Sell FERN" })).toBeInTheDocument();
  });
});

describe("<TokenNotFound />", () => {
  test("names the address where nothing launched, and the way back", () => {
    render(() => <TokenNotFound address={`0x4f2a${"0".repeat(32)}9c1e`} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("No token at this address");
    expect(screen.getByText("0x4f2a…9c1e")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to Discover" })).toHaveAttribute("href", "/");
  });

  test("a link that can't be a token's says that instead", () => {
    render(() => <TokenNotFound />);
    expect(screen.getByText(/This link doesn't lead to a token/)).toBeInTheDocument();
  });
});
