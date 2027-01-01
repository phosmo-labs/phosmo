import { cleanup, fireEvent, render, screen, waitFor, within } from "@solidjs/testing-library";
import { flush } from "solid-js";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from "vite-plus/test";

import { AuctionsShown } from "~/components/app/auctions";
import { NOW, spoken } from "~/components/discover/test-token";
import * as toasts from "~/components/ui/toast";
import type { Holding, Portfolio } from "~/lib/portfolio";
import { createTestWallet, type TestWallet } from "~/lib/test-wallet";
import { resetWallet } from "~/lib/test-wallet-reset";
import * as tokens from "~/lib/tokens";
import * as wallet from "~/lib/wallet";

import { PortfolioPage } from "./portfolio-page";
import { noPortfolio, testPortfolio } from "./test-portfolio";

let installed: TestWallet;
const getPortfolio = vi.spyOn(tokens, "getPortfolio");

// Loaded up front: on a busy machine the first load can outlast a `findBy`.
beforeAll(async () => {
  await import("~/lib/wallet-client");
});

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  localStorage.clear();
  getPortfolio.mockReset().mockResolvedValue(testPortfolio);
  // A new one each time: disconnecting takes its permission back.
  installed = createTestWallet({ authorized: true });
  installed.install();
});

afterEach(async () => {
  cleanup();
  installed.uninstall();
  await resetWallet();
  vi.useRealTimers();
});

afterAll(() => getPortfolio.mockRestore());

/** The page for someone who comes back with their wallet connected. */
function comeBack(portfolio: Portfolio | Promise<Portfolio> = testPortfolio) {
  getPortfolio.mockImplementation(() => Promise.resolve(portfolio));
  localStorage.setItem("phosmo.last-wallet", installed.info.rdns);
  wallet.startWallet();
  return render(() => <PortfolioPage />);
}

const section = (name: string) => screen.findByRole("region", { name });
const sections = () => screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);

describe("without a wallet", () => {
  test("asks to connect one, and for nothing else", () => {
    wallet.startWallet();
    render(() => <PortfolioPage />);
    flush();
    expect(screen.getByRole("heading", { level: 1, name: "Portfolio" })).toBeInTheDocument();
    expect(screen.getByText("Connect a wallet to see your portfolio")).toBeInTheDocument();
    expect(getPortfolio).not.toHaveBeenCalled();
  });

  test("connecting fills the page and moves focus to its title", async () => {
    wallet.startWallet();
    render(() => <PortfolioPage />);
    fireEvent.click(screen.getByRole("button", { name: "Connect wallet" }));
    flush();
    const dialog = screen.getByRole("dialog", { name: "Connect a wallet" });
    fireEvent.click(await within(dialog).findByRole("button", { name: "Test Wallet" }));
    expect(await section("To claim")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("heading", { level: 1, name: "Portfolio" })).toHaveFocus(),
    );
  });
});

describe("with a wallet", () => {
  test("waits with skeletons, and asks without the wallet's address", async () => {
    let land: (portfolio: Portfolio) => void = () => {};
    comeBack(new Promise((resolve) => (land = resolve)));
    await waitFor(() => expect(getPortfolio).toHaveBeenCalled());
    expect(getPortfolio.mock.calls.flat()).toEqual([]);
    expect(screen.getByRole("status")).toHaveTextContent("Loading your portfolio");
    land(testPortfolio);
    expect(await screen.findByRole("button", { name: "Claim back 25 MON" })).toBeInTheDocument();
    expect(screen.queryByText("Loading your portfolio")).toBeNull();
  });

  test("what waits for an action comes first", async () => {
    comeBack();
    await section("To claim");
    expect(sections()).toEqual(["To claim", "Bids", "Your launches", "Tokens"]);
  });

  test("a claim says what comes in and why, and leads to its token", async () => {
    comeBack();
    const claims = within(await section("To claim"));
    const comet = claims.getByRole("button", { name: "Claim 2,640,000 CMET and 3.1 MON" });
    const row = comet.closest("li");
    if (!row) throw new Error("No row");
    expect(spoken(row)).toContain("Bought by your Comet Pals bid, and what it didn't spend");
    expect(within(row).getByRole("link", { name: "Comet Pals" })).toHaveAttribute(
      "href",
      expect.stringMatching(/^\/token\/monad\/0x/),
    );
    expect(claims.getAllByRole("listitem")).toHaveLength(5);
  });

  test("claiming sends nothing yet, and says so", async () => {
    const toast = vi.spyOn(toasts, "toast").mockReturnValue(1);
    comeBack();
    const before = installed.requests.length;
    fireEvent.click(await screen.findByRole("button", { name: "Take back 15.8 MON" }));
    expect(toast).toHaveBeenCalledExactlyOnceWith("Claiming isn't live yet", {
      description: "Nothing was sent.",
    });
    expect(installed.requests.slice(before)).not.toContain("eth_sendTransaction");
    toast.mockRestore();
  });

  test("a bid says whether it still buys", async () => {
    comeBack();
    const table = within(within(await section("Bids")).getByRole("table"));
    expect(spoken(table.getByRole("row", { name: /Tidepool/ }))).toMatch(/9\.2 of 25 MON.*Buying/);
    expect(table.getByRole("row", { name: /Larkspur/ })).toHaveTextContent("Stopped buying");
  });

  test("a founder sees the lock of each token they launched", async () => {
    comeBack();
    const table = within(within(await section("Your launches")).getByRole("table"));
    expect(spoken(table.getByRole("row", { name: /Juniper/ }))).toMatch(
      /30,000,000.*25%.*The rest by Jan 28/,
    );
    expect(spoken(table.getByRole("row", { name: /Fernling/ }))).toMatch(
      /25,000,000.*0%.*Feb 6 to Apr 7/,
    );
  });

  test("the total is of the tokens it holds, with a figure for each pair token", async () => {
    const [fernling, juniper] = testPortfolio.holdings;
    if (!fernling || !juniper) throw new Error("No holdings");
    const usdc: Holding = {
      // 50 USDC, whose base unit is a millionth.
      token: { ...juniper.token, pair: "USDC", marketCap: 50_000_000_000n, change24h: 0 },
      amount: 1_000_000n * 10n ** 18n,
    };
    comeBack({ ...testPortfolio, holdings: [fernling, usdc] });
    const total = (await screen.findByText("Tokens you hold")).parentElement?.parentElement;
    if (!total) throw new Error("No total");
    expect(spoken(total)).toMatch(/200\.00 MON.*Tokens you hold.*\+25%.*24h.*50\.00 USDC/);
    expect(screen.getAllByText("Tokens you hold")).toHaveLength(1);
  });

  test("lists with nothing in them are left out, but To claim says so", async () => {
    comeBack({ ...noPortfolio, holdings: testPortfolio.holdings });
    expect(await section("To claim")).toHaveTextContent("Nothing to claim right now.");
    expect(sections()).toEqual(["To claim", "Tokens"]);
  });

  test("an empty wallet is sent to find a token", async () => {
    comeBack(noPortfolio);
    expect(await screen.findByText("Nothing here yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Find a token" })).toHaveAttribute("href", "/");
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
  });
});

describe("with auctions hidden", () => {
  const hidden = () =>
    render(() => (
      <AuctionsShown value={() => false}>
        <PortfolioPage />
      </AuctionsShown>
    ));

  test("without a wallet, it promises no bids", async () => {
    wallet.startWallet();
    hidden();
    flush();
    expect(
      screen.getByText("Your tokens, what you can claim, and your launches."),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(document.querySelector('meta[name="description"]')).toHaveAttribute(
        "content",
        "Your tokens on Phosmo, what you can claim, and the tokens you launched.",
      ),
    );
  });

  test("with an empty one, it names no auctions", async () => {
    getPortfolio.mockResolvedValue(noPortfolio);
    localStorage.setItem("phosmo.last-wallet", installed.info.rdns);
    wallet.startWallet();
    hidden();
    expect(await screen.findByText("Tokens you buy show up here.")).toBeInTheDocument();
  });

  test("bids a wallet has made still show: it is its own money", async () => {
    getPortfolio.mockResolvedValue(testPortfolio);
    localStorage.setItem("phosmo.last-wallet", installed.info.rdns);
    wallet.startWallet();
    hidden();
    expect(await section("Bids")).toBeInTheDocument();
  });
});
