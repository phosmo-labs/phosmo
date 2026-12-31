import { cleanup, fireEvent, render, screen, waitFor, within } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { NOW, spoken } from "~/components/discover/test-token";
import * as toasts from "~/components/ui/toast";
import { formatTime } from "~/lib/format";
import { createTestWallet } from "~/lib/test-wallet";
import type { AuctionDetails, WalletBid } from "~/lib/token";
import * as tokens from "~/lib/tokens";
import * as wallet from "~/lib/wallet";

import { BidBox, BidPosition } from "./bid-box";
import { testAuctionDetails, whole } from "./test-details";

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const type = (field: HTMLElement, value: string) => {
  fireEvent.input(field, { target: { value } });
  flush();
};
const leave = (field: HTMLElement) => {
  fireEvent.blur(field);
  flush();
};

/** What a row of the box says, by its label. */
const row = (label: string) => {
  const value = screen.getByText(label).closest("div")?.querySelector("dd");
  if (!value) throw new Error(`No row ${label}`);
  return spoken(value);
};
const labels = () => screen.getAllByRole("term").map((term) => term.textContent);

const amountField = () => screen.getByRole("textbox", { name: "Bid for TIDE" });
const priceField = () => screen.getByRole("textbox", { name: "Highest price" });

const launch = formatTime(new Date(testAuctionDetails().launchesAt));
const balances = { pair: 84_200_000_000_000_000_000n, token: 0n };

describe("the bid form without a wallet", () => {
  test("says what a bid would buy now; only the button needs a wallet", () => {
    const { container } = render(() => <BidBox token={testAuctionDetails()} />);
    flush();
    expect(container).toHaveTextContent("ends in 12:41");
    expect(container).toHaveTextContent(
      "Many people can win, not just one. Early bids usually pay less.",
    );
    expect(row("You get")).toBe("0 TIDE");
    type(amountField(), "25");
    expect(row("You get")).toBe("about 1,900,000 TIDE at this price");
    expect(row("Price now")).toBe("0.000013 MON");
    expect(screen.queryByText("Balance")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Connect wallet" })).toBeEnabled();
    expect(container).toHaveTextContent("A bid can't be withdrawn.");
  });

  test("an older token with its ticker shows at the button", () => {
    const older = {
      chain: "monad",
      address: "0x1111111111111111111111111111111111111111",
      name: "Low Tide",
      shares: "ticker",
      by: 5 * 60 * 60_000,
    } as const;
    const { container } = render(() => <BidBox token={testAuctionDetails({ older })} />);
    flush();
    expect(container).toHaveTextContent(
      "An older token has this tickerDid you mean Low Tide? It's 5 hours older.",
    );
    cleanup();
    expect(render(() => <BidBox token={testAuctionDetails()} />).container).not.toHaveTextContent(
      "older token",
    );
  });

  test("a highest price is optional, and has to be above the price now", async () => {
    render(() => <BidBox token={testAuctionDetails()} />);
    type(amountField(), "25");
    expect(priceField()).toHaveAttribute("placeholder", "No limit");
    // On the way to 0.00002: nothing is wrong yet.
    type(priceField(), "0.0");
    expect(priceField()).toBeValid();
    leave(priceField());
    await waitFor(() =>
      expect(priceField()).toHaveAccessibleDescription(
        "The price is already 0.000013. Enter more than that, or leave it empty.",
      ),
    );
    expect(priceField()).toBeInvalid();
    expect(row("You get")).toBe("0 TIDE");
    // The price now is not above itself.
    type(priceField(), "0.000013");
    expect(priceField()).toBeInvalid();
    type(priceField(), "0.00002");
    await waitFor(() => expect(priceField()).toBeValid());
    expect(row("You get")).toBe("about 1,900,000 TIDE at this price");
    type(priceField(), "");
    expect(priceField()).toBeValid();
  });

  test("closes once the auction is over", () => {
    vi.setSystemTime(NOW.getTime() + 13 * 60_000);
    render(() => <BidBox token={testAuctionDetails()} />);
    flush();
    expect(screen.getByRole("button", { name: "Bidding has ended" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.queryByRole("button", { name: "Connect wallet" })).not.toBeInTheDocument();
  });
});

describe("the bid form with a wallet", () => {
  beforeEach(() => {
    vi.spyOn(wallet, "isWalletConnected").mockReturnValue(true);
    vi.spyOn(tokens, "getWalletBalances").mockResolvedValue(balances);
    vi.spyOn(tokens, "getWalletBid").mockResolvedValue(null);
  });

  test("shows the balance, fills it in with Max, and says bidding isn't live", async () => {
    const toast = vi.spyOn(toasts, "toast").mockReturnValue("");
    render(() => <BidBox token={testAuctionDetails()} />);
    await waitFor(() => expect(row("Balance")).toBe("84.2 MON"));
    expect(screen.getByRole("button", { name: "Enter an amount" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "Max" }));
    flush();
    expect(amountField()).toHaveValue("84.2");
    fireEvent.click(screen.getByRole("button", { name: "Bid 84.2 MON" }));
    expect(toast).toHaveBeenCalledWith("Bidding isn't live yet", expect.anything());
  });

  test.each([
    { why: "more than the balance", amount: "84.3", price: "" },
    { why: "a highest price the auction passed", amount: "25", price: "0.000009" },
  ])("$why doesn't submit, with Enter either", async ({ amount, price }) => {
    const toast = vi.spyOn(toasts, "toast").mockReturnValue("");
    render(() => <BidBox token={testAuctionDetails()} />);
    await waitFor(() => expect(row("Balance")).toBe("84.2 MON"));
    type(amountField(), amount);
    type(priceField(), price);
    const button = screen.getByRole("button", { name: `Bid ${amount} MON` });
    expect(button).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(button);
    fireEvent.submit(amountField());
    flush();
    expect(toast).not.toHaveBeenCalled();
    await waitFor(() => expect(price ? priceField() : amountField()).toBeInvalid());
  });

  test("the position card says there is no bid yet", async () => {
    render(() => <BidPosition token={testAuctionDetails()} />);
    expect(await screen.findByText("You haven't bid yet.")).toBeInTheDocument();
  });
});

describe("the wallet's bid", () => {
  const buying: WalletBid = {
    at: NOW.toISOString(),
    amount: whole(25),
    spent: 11_800_000_000_000_000_000n,
    bought: whole(1_475_000),
  };
  const stopped: WalletBid = { ...buying, maxCap: whole(10_000) };

  beforeEach(() => {
    vi.spyOn(wallet, "isWalletConnected").mockReturnValue(true);
    vi.spyOn(tokens, "getWalletBalances").mockResolvedValue(balances);
  });

  const box = async (bid: WalletBid, change: Partial<AuctionDetails> = {}) => {
    vi.spyOn(tokens, "getWalletBid").mockResolvedValue(bid);
    render(() => <BidBox token={testAuctionDetails(change)} />);
    const section = await screen.findByRole("region", { name: "Your bid" });
    flush();
    return section;
  };

  test("buying: what it spent and got so far, and what the rest does", async () => {
    const section = await box(buying);
    expect(section).toHaveTextContent("12:41");
    expect(row("Bid")).toBe("25 MON");
    expect(row("Spent so far")).toBe("11.8 MON");
    expect(row("Bought so far")).toBe("1,475,000 TIDE");
    expect(row("Average price")).toBe("0.000008 MON");
    expect(row("Highest price")).toBe("No limit");
    expect(section).toHaveTextContent(
      `The other 13.2 MON keeps buying until launch at ${launch}. Then you can claim your TIDE.`,
    );
    expect(screen.queryByRole("button", { name: /Bid|Take back/ })).not.toBeInTheDocument();
  });

  test("before its first token it has no average price", async () => {
    await box({ ...buying, spent: 0n, bought: 0n });
    expect(labels()).toEqual(["Bid", "Spent so far", "Bought so far", "Highest price"]);
  });

  test("a highest price it may still reach", async () => {
    const section = await box({ ...buying, maxCap: whole(20_000) });
    expect(row("Highest price")).toBe("0.00002 MON");
    expect(section).toHaveTextContent("or until the price passes your highest.");
  });

  test("stopped, minimum reached: the rest can be taken back", async () => {
    const toast = vi.spyOn(toasts, "toast").mockReturnValue("");
    const section = await box(stopped, { raised: whole(3_000) });
    expect(section).toHaveTextContent("Stopped buying");
    expect(row("Highest price")).toBe("0.00001 MON");
    fireEvent.click(screen.getByRole("button", { name: "Take back 13.2 MON" }));
    expect(toast).toHaveBeenCalledWith("Bidding isn't live yet", expect.anything());
  });

  test("stopped, minimum not reached: when it can be, and no button yet", async () => {
    const section = await box(stopped);
    expect(row("Left over")).toBe("13.2 MON");
    expect(section).toHaveTextContent(
      "You can take back the 13.2 MON once the minimum raise is reached. If it isn't, you get all 25 MON back after the auction.",
    );
    expect(within(section).queryByRole("button", { name: /Take back/ })).not.toBeInTheDocument();
  });

  test("over: a claim after launch, or everything back when the minimum was missed", async () => {
    vi.setSystemTime(NOW.getTime() + 13 * 60_000);
    expect(await box(buying, { minimum: undefined })).toHaveTextContent(
      "After launch, claim your TIDE and any MON left over.",
    );
    cleanup();
    expect(await box(buying)).toHaveTextContent(
      "The minimum raise wasn't reached, so you get all 25 MON back.",
    );
  });

  test("takes the place of the position card", async () => {
    vi.spyOn(tokens, "getWalletBid").mockResolvedValue(buying);
    render(() => <BidPosition token={testAuctionDetails()} />);
    await waitFor(() => expect(screen.queryByText("Your position")).not.toBeInTheDocument());
  });
});

describe("connecting a wallet", () => {
  const installed = createTestWallet({ name: "Tidal Wallet" });
  let stopWallet: () => void;
  beforeEach(() => {
    localStorage.clear();
    installed.install();
    stopWallet = wallet.startWallet();
    vi.spyOn(tokens, "getWalletBalances").mockResolvedValue(balances);
  });
  afterEach(() => {
    cleanup();
    // The wallet's state is the module's, which the next test file shares: the
    // wallets it found too, so its own would stay hidden behind this one.
    wallet.disconnectWallet();
    stopWallet();
    installed.uninstall();
    localStorage.clear();
  });

  const connect = async () => {
    fireEvent.click(screen.getByRole("button", { name: "Connect wallet" }));
    flush();
    const dialog = screen.getByRole("dialog", { name: "Connect a wallet" });
    fireEvent.click(await within(dialog).findByRole("button", { name: "Tidal Wallet" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  };

  test("keeps what was typed, ready to bid", async () => {
    vi.spyOn(tokens, "getWalletBid").mockResolvedValue(null);
    render(() => <BidBox token={testAuctionDetails()} />);
    type(amountField(), "25");
    type(priceField(), "0.00002");
    await connect();
    const bid = await screen.findByRole("button", { name: "Bid 25 MON" });
    await waitFor(() => expect(bid).toHaveFocus());
    expect(amountField()).toHaveValue("25");
    expect(priceField()).toHaveValue("0.00002");
  });

  test("a wallet that has bid already shows its bid, and focus stays in the box", async () => {
    vi.spyOn(tokens, "getWalletBid").mockResolvedValue({
      at: NOW.toISOString(),
      amount: whole(25),
      spent: whole(5),
      bought: whole(1_000_000),
    });
    const { container } = render(() => <BidBox token={testAuctionDetails()} />);
    await connect();
    const section = await screen.findByRole("region", { name: "Your bid" });
    await waitFor(() => expect(container).toContainElement(document.activeElement as HTMLElement));
    expect(document.activeElement).toContainElement(section);
  });
});
