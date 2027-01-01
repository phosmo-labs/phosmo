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
import { testChart, testDetails } from "~/components/token/test-details";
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
  test("Discover shows Top tokens, and no menu or badge", async () => {
    open("/?lane=top&launch=auction");
    expect(await lane("Top tokens", /^Basalt/)).toBeInTheDocument();
    await screen.findByRole("button", { name: "Signals: founders locked, LP support" });
    expect(screen.queryByRole("button", { name: /^Launch type/ })).toBeNull();
    // A link from before doesn't narrow the list to a type nobody can pick.
    expect(tokens.getTokens).toHaveBeenLastCalledWith(expect.objectContaining({ launch: "all" }));
    expect(tokens.getOpenAuctions).not.toHaveBeenCalled();
    expect(main().textContent).not.toMatch(words);
  });

  test("a search leaves the open auctions out", async () => {
    open("/tokens?q=tide&lane=top");
    expect(await heading(/Results ?1 ?token/)).toBeInTheDocument();
    await screen.findByRole("table");
    expect(main().textContent).not.toMatch(words);
  });

  test("the score page leaves the bonus out, and keeps what happens after launch", async () => {
    open("/score?lane=top");
    expect(await heading("After launch")).toBeInTheDocument();
    expect(main()).toHaveTextContent("The score can only go up");
    expect(main().textContent).not.toMatch(words);
  });

  test("a card with no other signal has no empty button", () => {
    const card = show(false, () => (
      <TokenCard token={testToken({ lpSupport: false, founders: [] })} />
    ));
    expect(within(card).queryByRole("button", { name: /^Signals/ })).toBeNull();
  });

  test("an instant launch keeps its sign, without a word on auctions", () => {
    show(false, () => <TokenCard token={testToken({ launch: "instant" })} />);
    const signals = screen.getByRole("button", { name: /^Signals: .*instant launch$/ });
    expect(signals).toHaveAccessibleDescription(/Launched at once\.$/);
  });

  test("a token page says nothing of its auction, and its points leave the bonus out", async () => {
    const page = show(false, () => <TokenPage token={testDetails({ score: 84, bonus: 30 })} />);
    expect(await screen.findByText("Launched at 50K")).toBeInTheDocument();
    const score = screen.getByRole("region", { name: "Score" });
    expect(within(score).getAllByRole("listitem")).toHaveLength(4);
    // 75 from the factors, under the score: no line on points past it.
    expect(score).not.toHaveTextContent("The points add up to");
    expect(page.textContent).not.toMatch(words);
  });

  test("an instant launch still says so on its page", () => {
    show(false, () => (
      <TokenPage token={testDetails({ launch: "instant", auction: undefined, bonus: undefined })} />
    ));
    expect(screen.getByRole("button", { name: "Instant launch" })).toBeInTheDocument();
  });

  test("a wallet's page has only what launched", () => {
    const page = show(false, () => <ProfilePage profile={testProfile()} />);
    const text = spoken(page);
    expect(text).toContain("Fernling");
    expect(text).toContain("Juniper");
    expect(text).not.toMatch(/Tidepool|Rockrose|Didn't launch/);
    expect(text).not.toMatch(words);
    // One that had an auction isn't called instant.
    expect(screen.getAllByText("Instant")).toHaveLength(1);
  });

  test("a wallet with only auctions has no launches yet", () => {
    const founded = [testFounded.auction, testFounded.missed];
    show(false, () => <ProfilePage profile={testProfile({ founded })} />);
    expect(screen.getByText("No launches yet")).toBeInTheDocument();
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
