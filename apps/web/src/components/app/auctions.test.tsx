// With auctions on, and with them hidden: everything in the app that names
// them, apart from Create and How it works, which call them "coming later".

import { cleanup, fireEvent, render, screen, waitFor, within } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { flush, Loading } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { NOW, spoken, testAuction, testToken } from "~/components/discover/test-token";
import { TokenCard } from "~/components/discover/token-card";
import { ProfilePage } from "~/components/profile/profile-page";
import { testFounded, testProfile } from "~/components/profile/test-profile";
import { AuctionPage } from "~/components/token/auction-page";
import { testAuctionDetails, testChart, testDetails } from "~/components/token/test-details";
import { TokenPage } from "~/components/token/token-page";
import { saveLane } from "~/lib/features";
import * as tokens from "~/lib/tokens";
import { Router } from "~/router";

import { AppFooter } from "./app-footer";
import { AuctionsProvider, AuctionsShown } from "./auctions";
import { ThemeProvider } from "./theme";

const words = /auction|\bbid/i;

const mocks = () => [
  vi.spyOn(window, "scrollTo").mockImplementation(() => {}),
  vi.spyOn(tokens, "getTokenChart").mockResolvedValue(testChart),
  vi.spyOn(tokens, "getOpenAuctions").mockResolvedValue([testAuction()]),
  vi.spyOn(tokens, "getTopTokens").mockResolvedValue([testToken({ name: "Basalt" })]),
  vi.spyOn(tokens, "getTokens").mockResolvedValue({ total: 1, tokens: [testToken()] }),
  vi.spyOn(tokens, "getAllTokens").mockResolvedValue({
    tokens: [testToken()],
    total: 1,
    page: 1,
    pages: 1,
    known: 0,
    auctions: [testAuction()],
  }),
];
let mocked: ReturnType<typeof mocks> = [];
beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  mocked = mocks();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  // One by one: `restoreAllMocks` also undoes what other files spy on once, as they load.
  for (const mock of mocked) mock.mockRestore();
  // Files share one document, its cookies and its address.
  saveLane("?lane=");
  history.replaceState(null, "", "/");
});

/** One component, with auctions shown or hidden. */
function show(shown: boolean, view: () => JSX.Element) {
  const { container } = render(() => <AuctionsShown value={() => shown}>{view()}</AuctionsShown>);
  flush();
  return container;
}

/** The app at a URL, as App.tsx frames it. */
function open(url: string) {
  history.replaceState(null, "", url);
  render(() => (
    <Router>
      {(props) => (
        <AuctionsProvider>
          <ThemeProvider>
            <Loading>{props.children}</Loading>
            <AppFooter />
          </ThemeProvider>
        </AuctionsProvider>
      )}
    </Router>
  ));
}
const heading = (name: string | RegExp) => screen.findByRole("heading", { name });
/** The lane's heading: its skeleton has one too, so this waits for the card that only the real one has. */
const lane = async (title: string, card: RegExp) => {
  await screen.findByRole("link", { name: card });
  return screen.getByRole("heading", { name: new RegExp(`^${title}`) });
};
const noHeading = (name: string | RegExp) =>
  expect(screen.queryByRole("heading", { name })).toBeNull();
const main = () => screen.getByRole("main");

describe("with auctions on", () => {
  test("Discover has the lane, the menu and the badge", async () => {
    open("/?lane=auctions");
    expect(await lane("Open auctions", /^Tidepool/)).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: /^Launch type/ })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: /auction launch$/ })).toBeInTheDocument();
  });

  test("View all in the lane opens the page of every open auction", async () => {
    open("/?lane=auctions");
    await lane("Open auctions", /^Tidepool/);
    fireEvent.click(screen.getByRole("link", { name: /^View all ?open auctions$/ }));
    expect(await heading(/^Open auctions ?1 ?auction$/)).toBeInTheDocument();
    expect(location.pathname).toBe("/auctions");
    expect(main()).toHaveTextContent("Tidepool");
  });

  test("the score page explains the bonus", async () => {
    open("/score?lane=auctions");
    expect(await heading("Instant and auction launches")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "During an auction" })).toBeInTheDocument();
    noHeading("After launch");
  });

  test("a token page says how long its auction was, who set the price and the bonus", async () => {
    show(true, () => <TokenPage token={testDetails()} />);
    expect(screen.getByRole("button", { name: "30m auction" })).toBeInTheDocument();
    expect(await screen.findByText("Launch price set by 212 bidders")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Score" })).toHaveTextContent("Auction bonus");
  });

  test("a wallet's page counts auctions", () => {
    const page = spoken(show(true, () => <ProfilePage profile={testProfile()} />));
    for (const text of ["In auction", "Didn't launch", "30m auction", "Tidepool", "Rockrose"]) {
      expect(page).toContain(text);
    }
  });
});

describe("with auctions hidden", () => {
  test("Discover shows Top tokens, and no launch type menu", async () => {
    vi.spyOn(tokens, "getTokens").mockResolvedValue({
      total: 1,
      tokens: [testToken({ launch: "instant" })],
    });
    open("/?lane=top&launch=auction");
    expect(await lane("Top tokens", /^Basalt/)).toBeInTheDocument();
    await screen.findByRole("button", {
      name: "Signals: founders locked, LP support, instant launch",
    });
    expect(screen.queryByRole("button", { name: /^Launch type/ })).toBeNull();
    // A link from before doesn't narrow the list to a type nobody can pick.
    expect(tokens.getTokens).toHaveBeenLastCalledWith(expect.objectContaining({ launch: "all" }));
    expect(tokens.getOpenAuctions).not.toHaveBeenCalled();
    expect(main().textContent).not.toMatch(words);
    for (const link of screen.getAllByRole("link")) {
      expect(link.getAttribute("href")).not.toMatch(/^\/auctions/);
    }
  });

  test("the page of open auctions isn't there, and asks for none", async () => {
    open("/auctions?lane=top&order=bids");
    expect(await heading("Page not found")).toBeInTheDocument();
    expect(main().textContent).not.toMatch(words);
    expect(tokens.getOpenAuctions).not.toHaveBeenCalled();
    await waitFor(() => expect(document.title).toBe("Page not found - Phosmo"));
  });

  test("a search leaves the open auctions out", async () => {
    vi.spyOn(tokens, "getAllTokens").mockResolvedValue({
      tokens: [testToken({ launch: "instant" })],
      total: 1,
      page: 1,
      pages: 1,
      known: 0,
      auctions: [testAuction()],
    });
    open("/tokens?q=tide&lane=top");
    expect(await heading(/Results ?1 ?token/)).toBeInTheDocument();
    await screen.findByRole("table");
    expect(main().textContent).not.toContain("Tidepool");
    expect(main().textContent).not.toMatch(words);
  });

  test("the score page leaves the bonus out, and keeps what happens after launch", async () => {
    open("/score?lane=top");
    expect(await heading("After launch")).toBeInTheDocument();
    expect(main()).toHaveTextContent("The score can only go up");
    expect(main().textContent).not.toMatch(words);
  });

  test("an instant launch keeps its sign, without a word on auctions", () => {
    show(false, () => <TokenCard token={testToken({ launch: "instant" })} />);
    const signals = screen.getByRole("button", { name: /^Signals: .*instant launch$/ });
    expect(signals).toHaveAccessibleDescription(/Launched at once\.$/);
  });

  test("a launched auction token keeps its badge, bidder count and score bonus", async () => {
    show(false, () => <TokenCard token={testToken({ launch: "auction" })} />);
    expect(screen.getByRole("button", { name: /auction launch$/ })).toBeInTheDocument();
    cleanup();

    show(false, () => <TokenPage token={testDetails({ score: 84, bonus: 9 })} />);
    expect(screen.getByRole("button", { name: "30m auction" })).toBeInTheDocument();
    expect(await screen.findByText("Launch price set by 212 bidders")).toBeInTheDocument();
    const score = screen.getByRole("region", { name: "Score" });
    expect(within(score).getAllByRole("listitem")).toHaveLength(5);
    expect(score).toHaveTextContent("Auction bonus");
    expect(score).toHaveTextContent("+9");
  });

  test("a running auction's page keeps its Auction badge and bonus row", () => {
    show(false, () => <AuctionPage token={testAuctionDetails()} />);
    expect(screen.getByRole("button", { name: "Auction" })).toBeInTheDocument();
    const score = screen.getByRole("region", { name: "Score so far" });
    expect(within(score).getAllByRole("listitem")).toHaveLength(5);
    expect(score).toHaveTextContent("Auction bonus");
    expect(score).toHaveTextContent("+8");
  });

  test("a wallet with only instant launches hides zero auction totals", () => {
    const page = show(false, () => (
      <ProfilePage profile={testProfile({ founded: [testFounded.juniper] })} />
    ));
    const text = spoken(page);
    expect(text).toContain("Juniper");
    expect(text).toContain("Launched");
    expect(text).toContain("First launch");
    expect(text).not.toMatch(/In auction|Didn't launch/);
    expect(text).not.toMatch(words);
  });

  test("a wallet with auctions keeps them in the list and shows non-zero auction totals", () => {
    const withRunning = show(false, () => (
      <ProfilePage profile={testProfile({ founded: [testFounded.juniper, testFounded.auction] })} />
    ));
    const runningText = spoken(withRunning);
    expect(runningText).toContain("In auction");
    expect(runningText).toContain("Tidepool");
    expect(runningText).not.toContain("Didn't launch");
    cleanup();

    const withMissed = show(false, () => (
      <ProfilePage profile={testProfile({ founded: [testFounded.fernling, testFounded.missed] })} />
    ));
    const missedText = spoken(withMissed);
    expect(missedText).toContain("Didn't launch");
    expect(missedText).toContain("Rockrose");
    expect(missedText).toContain("30m auction");
    expect(missedText).not.toContain("In auction");
  });
});

describe("the development override", () => {
  test("stays on the pages opened after it, and the footer's link turns it round", async () => {
    open("/score?lane=top");
    await heading("After launch");
    fireEvent.click(screen.getByRole("link", { name: "Fees" }));
    await heading("Fees");
    fireEvent.click(screen.getByRole("link", { name: "How the score works" }));
    await heading("After launch");
    expect(location.search).toBe("");
    noHeading("During an auction");

    const other = screen.getByRole("link", { name: "Show Open auctions" });
    expect(other).toHaveAttribute("href", "/?lane=auctions");
    fireEvent.click(other);
    expect(await lane("Open auctions", /^Tidepool/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: "How the score works" }));
    expect(await heading("During an auction")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("link", { name: "Show Top tokens" })).toBeInTheDocument(),
    );
  });
});
