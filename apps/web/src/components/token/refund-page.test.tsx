import { cleanup, fireEvent, render, screen, waitFor, within } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { NOW, spoken } from "~/components/discover/test-token";
import { shortenAddress } from "~/components/ui/address";
import * as toasts from "~/components/ui/toast";
import { createTestWallet, testAddress } from "~/lib/test-wallet";
import type { MissedDetails, WalletBid } from "~/lib/token";
import * as tokens from "~/lib/tokens";
import * as wallet from "~/lib/wallet";

import { RefundPage } from "./refund-page";
import { testMissedDetails, whole } from "./test-details";

const HOUR = 3_600_000;
const hoursAgo = (hours: number) => new Date(NOW.getTime() - hours * HOUR).toISOString();

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date", "setInterval", "clearInterval"] });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const page = (change: Partial<MissedDetails> = {}) => {
  const view = render(() => <RefundPage token={testMissedDetails(change)} />);
  flush();
  return view;
};
const section = (name: string) => screen.getByRole("region", { name });
const aside = () => screen.getByRole("complementary", { name: "Refund" });
const bar = () => document.querySelector<HTMLElement>("[data-slot=trade-bar]");
const rows = (box: HTMLElement) => [...box.querySelectorAll("dl > div")].map(spoken);

const bid: WalletBid = { at: hoursAgo(3.2), amount: whole(25), spent: 0n, bought: 0n };
const claimed: WalletBid = { ...bid, refund: { at: hoursAgo(1), tx: `0x${"9".repeat(64)}` } };

describe("<RefundPage />", () => {
  test("the header says it didn't launch and when it ended, with no score and no badges", () => {
    page();
    const header = screen.getByRole("banner");
    expect(spoken(header)).toMatch(/Didn't launch.*Ended 3 hours ago/);
    expect(header).not.toHaveTextContent("so far");
    expect(within(header).queryByRole("list", { name: "Signals" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: /Score/ })).not.toBeInTheDocument();
    expect(screen.queryByText("Where the trading fee goes")).not.toBeInTheDocument();
  });

  test("its figures: what was bid, what is back, what isn't, and what was missing", () => {
    page();
    const figures = [...screen.getByRole("banner").querySelectorAll("dl > div")].map(spoken);
    expect(figures).toEqual([
      "Bids2,240 MONFrom 31 bidders",
      "Claimed back1,460 MON65%, by 19 of 31 bidders",
      expect.stringMatching(/^Still to claim780 MONIn the auction/),
      expect.stringMatching(/^Minimum raise3,000 MON760 MON short/),
    ]);
  });

  test("the refunds: how much is back, and how each step went", () => {
    page();
    const refunds = section("Refunds");
    expect(refunds).toHaveTextContent("Every bid can be claimed back in full.");
    const progress = within(refunds).getByRole("progressbar", { name: "1,460 MON claimed back" });
    expect(Number(progress.getAttribute("aria-valuenow"))).toBeCloseTo(65.1);
    const steps = within(refunds).getAllByRole("listitem");
    expect(steps.map((step) => step.getAttribute("aria-current"))).toEqual([null, null, "step"]);
    expect(steps[0]).toHaveTextContent("31 bidders put in 2,240 MON in a 30-minute auction.");
    expect(steps[1]).toHaveTextContent(
      "The raise ended 760 MON short, so TIDE didn't launch and no pool opened.",
    );
  });

  test("once everything is back, no step is left", () => {
    page({ claimed: whole(2_240), claimers: 31 });
    const refunds = section("Refunds");
    expect(refunds).toHaveTextContent("Every bid was claimed back in full.");
    expect(refunds.querySelector("[aria-current]")).toBeNull();
    expect(spoken(screen.getByRole("banner"))).toContain("100%, by 31 of 31 bidders");
  });

  test("without a single bid there is nothing to claim, and nothing asks for a wallet", () => {
    page({ bids: 0n, bidders: 0, raised: 0n, claimed: 0n, claimers: 0, activity: [] });
    expect(section("Refunds")).toHaveTextContent("Nobody bid, so there is nothing to claim back.");
    expect(within(section("Refunds")).queryByRole("progressbar")).not.toBeInTheDocument();
    expect(section("Activity")).toHaveTextContent("Nobody bid before the countdown ended.");
    expect(screen.queryByRole("button", { name: "Connect wallet" })).not.toBeInTheDocument();
    expect(bar()).toBeNull();
  });

  test("founders: their bids, whether they took them back, and no locks", () => {
    page();
    const founders = within(section("Founders")).getAllByRole("listitem").map(spoken);
    expect(founders[0]).toMatch(/Bid 300 MONClaimed back 2 hours ago$/);
    expect(founders[1]).toMatch(/Bid 200 MONNot claimed yet$/);
    expect(section("Founders")).toHaveTextContent("there is nothing to lock");
    expect(screen.getByText("1 of 2 claimed back")).toBeInTheDocument();
  });

  test("activity has the refunds, and the contracts no pool", () => {
    page();
    expect(within(section("Activity")).getAllByRole("row")[1]).toHaveTextContent(
      "mo.ethClaimed back80.00",
    );
    expect(section("Contracts")).toHaveTextContent("Pool, Uniswap v4Never opened");
    expect(section("Contracts")).not.toHaveTextContent("Pool lock");
    expect(section("About")).toHaveTextContent("TIDE didn't launch, so it can't be edited.");
  });
});

describe("the refund box and the phone's bar", () => {
  const connected = (mine: WalletBid | null) => {
    vi.spyOn(wallet, "isWalletConnected").mockReturnValue(true);
    vi.spyOn(tokens, "getWalletBid").mockResolvedValue(mine);
  };

  test("no wallet: both ask for the one that bid", () => {
    page();
    expect(aside()).toHaveTextContent("Connect the wallet you bid with to see your refund.");
    expect(within(aside()).getByRole("button", { name: "Connect wallet" })).toBeEnabled();
    expect(bar()).toHaveTextContent("Did you bid on Tidepool?");
  });

  test("a wallet without a bid: nothing to claim, and no bar", async () => {
    connected(null);
    page();
    await waitFor(() =>
      expect(aside()).toHaveTextContent(
        "You didn't bid on this token from this wallet, so there is nothing to claim.",
      ),
    );
    expect(within(aside()).queryByRole("button")).not.toBeInTheDocument();
    expect(bar()).toBeNull();
  });

  test("a bid to claim back: all of it, from a button that says nothing is sent yet", async () => {
    const toast = vi.spyOn(toasts, "toast").mockReturnValue("");
    connected(bid);
    page();
    await waitFor(() => expect(aside()).toHaveTextContent("Ready to claim"));
    expect(rows(aside())).toEqual([
      "You bid25 MON, 3 hours ago",
      "DeductedNothing",
      "You get back25 MON",
    ]);
    expect(bar()).toHaveTextContent("25 MON to claim");
    for (const place of [aside(), bar()!]) {
      fireEvent.click(within(place).getByRole("button", { name: "Claim 25 MON back" }));
    }
    expect(toast).toHaveBeenCalledTimes(2);
    expect(toast).toHaveBeenCalledWith("Claiming isn't live yet", {
      description: "Nothing was sent.",
    });
  });

  test("already refunded: when, and the transaction, with nothing left to press", async () => {
    connected(claimed);
    page();
    await waitFor(() =>
      expect(aside()).toHaveTextContent("The full 25 MON is back in your wallet."),
    );
    expect(rows(aside()).slice(0, 2)).toEqual([
      "You bid25 MON, 3 hours ago",
      "Claimed back25 MON, 1 hour ago",
    ]);
    const href = `https://monadscan.com/tx/${claimed.refund?.tx}`;
    expect(within(aside()).getByRole("link")).toHaveAttribute("href", href);
    expect(bar()).toHaveTextContent("25 MON claimed back");
    const link = within(bar()!).getByRole("link", { name: "Transaction (opens in a new tab)" });
    expect(link).toHaveAttribute("href", href);
    expect(link).toHaveAttribute("target", "_blank");
    expect(screen.queryByRole("button", { name: /^Claim/ })).not.toBeInTheDocument();
  });
});

describe("connecting a wallet", () => {
  const installed = createTestWallet({ name: "Tidal Wallet" });
  let stopWallet: () => void;
  beforeEach(() => {
    localStorage.clear();
    installed.install();
    stopWallet = wallet.startWallet();
  });
  afterEach(() => {
    cleanup();
    // The wallet's state is the module's, which the next test file shares.
    wallet.disconnectWallet();
    stopWallet();
    installed.uninstall();
    localStorage.clear();
  });

  const connectFrom = async (place: HTMLElement) => {
    fireEvent.click(within(place).getByRole("button", { name: "Connect wallet" }));
    flush();
    const dialog = screen.getByRole("dialog", { name: "Connect a wallet" });
    fireEvent.click(await within(dialog).findByRole("button", { name: "Tidal Wallet" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  };

  test("from the box: focus lands on the claim", async () => {
    vi.spyOn(tokens, "getWalletBid").mockResolvedValue(bid);
    page();
    await connectFrom(aside());
    const claim = await within(aside()).findByRole("button", { name: "Claim 25 MON back" });
    await waitFor(() => expect(claim).toHaveFocus());
  });

  test("from the bar without a bid: the bar stays to say so, and takes the focus", async () => {
    vi.spyOn(tokens, "getWalletBid").mockResolvedValue(null);
    page();
    await connectFrom(bar()!);
    await waitFor(() => expect(bar()).toHaveTextContent("Nothing to claimThis wallet didn't bid"));
    await waitFor(() => expect(bar()).toContainElement(document.activeElement as HTMLElement));
    // The box names the wallet that was asked.
    expect(aside()).toHaveTextContent(`from ${shortenAddress(testAddress)}, so there is nothing`);
  });
});
