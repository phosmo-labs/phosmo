import { cleanup, fireEvent, render, screen, waitFor, within } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { spoken } from "~/components/discover/test-token";
import * as toasts from "~/components/ui/toast";
import { createTestWallet } from "~/lib/test-wallet";
import type { WalletBalances } from "~/lib/token";
import * as tokens from "~/lib/tokens";
import * as wallet from "~/lib/wallet";

import { testDetails, whole } from "./test-details";
import { TradeForm } from "./trade-form";

afterEach(() => vi.restoreAllMocks());

const type = (field: HTMLElement, value: string) => {
  fireEvent.input(field, { target: { value } });
  flush();
};

/** What a row of the form says, by its label. */
const row = (label: string) => {
  const value = screen.getByText(label).closest("div")?.querySelector("dd");
  if (!value) throw new Error(`No row ${label}`);
  return spoken(value);
};

describe("<TradeForm /> without a wallet", () => {
  test("still says what a trade would give; only the button needs a wallet", () => {
    render(() => <TradeForm token={testDetails()} />);
    const field = screen.getByRole("textbox", { name: "Buy FERN" });
    expect(row("You get")).toBe("0 FERN");
    type(field, "25");
    expect(row("You get")).toBe("about 107,470 FERN");
    expect(row("Price impact")).toBe("<0.1%");
    expect(row("Trading fee")).toBe("0.5%, 0.125 MON");
    expect(screen.queryByText("Balance")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Max" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Connect wallet" })).toBeEnabled();
  });

  test("says what this token pays Phosmo, whatever new tokens pay by then", () => {
    render(() => <TradeForm token={testDetails()} />);
    expect(screen.getByText(/locked Uniswap pool/)).toHaveTextContent(
      "Your trade goes straight to the locked Uniswap pool. The trading fee includes 0.1% for Phosmo.",
    );
    cleanup();
    const feeSplit = testDetails().feeSplit.map((part) =>
      part.kind === "phosmo" ? { ...part, share: 0.3 } : part,
    );
    render(() => <TradeForm token={testDetails({ feeSplit })} />);
    expect(screen.getByText(/locked Uniswap pool/)).toHaveTextContent("0.15% for Phosmo");
  });

  test("the field has the coin of what goes in: the pair's logo, or the token's picture", () => {
    const { container } = render(() => <TradeForm token={testDetails()} />);
    const logo = () => container.querySelector("[data-slot=web3-icon]");
    expect(logo()).toHaveAttribute("data-icon", "network-monad");
    // The name beside it says it.
    expect(logo()).toHaveAttribute("alt", "");
    fireEvent.click(screen.getByRole("radio", { name: "Sell" }));
    flush();
    expect(logo()).toBeNull();
    const unit = container.querySelector("[data-slot=input-group-text]");
    expect(unit).toHaveTextContent("FERN");
    expect(unit?.querySelector("[aria-hidden=true]")).toHaveClass("rounded-full");
    cleanup();
    render(() => <TradeForm token={testDetails({ pair: "USDC" })} />);
    expect(document.querySelector("[data-slot=web3-icon]")).toHaveAttribute(
      "data-icon",
      "token-usdc",
    );
  });

  test("Sell takes tokens and gives the pair, and starts empty", () => {
    render(() => <TradeForm token={testDetails()} />);
    type(screen.getByRole("textbox", { name: "Buy FERN" }), "25");
    fireEvent.click(screen.getByRole("radio", { name: "Sell" }));
    flush();
    const field = screen.getByRole("textbox", { name: "Sell FERN" });
    expect(field).toHaveValue("");
    type(field, "100000");
    expect(row("You get")).toMatch(/^about 23\.0\d* MON$/);
  });

  test("an older token with its name shows at the button, only for someone who buys", () => {
    const older = {
      chain: "monad",
      address: "0x1111111111111111111111111111111111111111",
      name: "Fern Ling",
      shares: "name",
      by: 3 * 24 * 60 * 60_000,
    } as const;
    render(() => <TradeForm token={testDetails({ older })} />);
    expect(screen.getByText("An older token has this name")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Fern Ling" })).toHaveAttribute(
      "href",
      `/token/monad/${older.address}`,
    );
    fireEvent.click(screen.getByRole("radio", { name: "Sell" }));
    flush();
    expect(screen.queryByText(/older token/)).not.toBeInTheDocument();
    cleanup();
    render(() => <TradeForm token={testDetails()} />);
    expect(screen.queryByText(/older token/)).not.toBeInTheDocument();
  });

  test("opens on the side it is given", () => {
    render(() => <TradeForm token={testDetails()} side="sell" />);
    expect(screen.getByRole("radio", { name: "Sell" })).toBeChecked();
  });
});

const balances: WalletBalances = { pair: 84_200_000_000_000_000_000n, token: whole(0) };

describe("<TradeForm /> connecting a wallet", () => {
  const installed = createTestWallet({ name: "Fernweh Wallet" });
  let stopWallet: () => void;
  beforeEach(() => {
    localStorage.clear();
    installed.install();
    stopWallet = wallet.startWallet();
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

  const openDialog = () => {
    fireEvent.click(screen.getByRole("button", { name: "Connect wallet" }));
    flush();
    return screen.getByRole("dialog", { name: "Connect a wallet" });
  };

  test("its button opens the connect dialog, and gets focus back from it", async () => {
    render(() => <TradeForm token={testDetails()} />);
    const field = screen.getByRole("textbox", { name: "Buy FERN" });
    type(field, "25");
    const dialog = openDialog();
    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByRole("button", { name: "Connect wallet" })).toHaveFocus();
    expect(field).toHaveValue("25");
  });

  test("a connected wallet closes it, and the amount is ready to buy with", async () => {
    vi.spyOn(tokens, "getWalletBalances").mockResolvedValue(balances);
    render(() => <TradeForm token={testDetails()} />);
    type(screen.getByRole("textbox", { name: "Buy FERN" }), "25");
    const dialog = openDialog();
    fireEvent.click(await within(dialog).findByRole("button", { name: "Fernweh Wallet" }));
    const buy = await screen.findByRole("button", { name: "Buy FERN" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(buy).toHaveFocus();
    expect(buy).toBeEnabled();
    expect(screen.getByRole("textbox", { name: "Buy FERN" })).toHaveValue("25");
    expect(row("Balance")).toBe("84.2 MON");
  });

  test("without an amount, focus still lands on the button in its place", async () => {
    vi.spyOn(tokens, "getWalletBalances").mockResolvedValue(balances);
    render(() => <TradeForm token={testDetails()} />);
    const dialog = openDialog();
    fireEvent.click(await within(dialog).findByRole("button", { name: "Fernweh Wallet" }));
    const enter = await screen.findByRole("button", { name: "Enter an amount" });
    await waitFor(() => expect(enter).toHaveFocus());
    expect(enter).toHaveAttribute("aria-disabled", "true");
  });
});

describe("<TradeForm /> with a wallet", () => {
  beforeEach(() => {
    vi.spyOn(wallet, "isWalletConnected").mockReturnValue(true);
    vi.spyOn(tokens, "getWalletBalances").mockResolvedValue(balances);
  });

  test("shows the balance, fills it in with Max, and says trading isn't live", async () => {
    const toast = vi.spyOn(toasts, "toast").mockReturnValue("");
    render(() => <TradeForm token={testDetails()} />);
    await waitFor(() => expect(screen.getByText("Balance")).toBeInTheDocument());
    expect(row("Balance")).toBe("84.2 MON");
    expect(screen.getByRole("button", { name: "Enter an amount" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "Max" }));
    flush();
    expect(screen.getByRole("textbox")).toHaveValue("84.2");
    fireEvent.click(screen.getByRole("button", { name: "Buy FERN" }));
    expect(toast).toHaveBeenCalledWith("Trading isn't live yet", expect.anything());
  });

  test("more than the balance is an error, and doesn't submit", async () => {
    const toast = vi.spyOn(toasts, "toast").mockReturnValue("");
    render(() => <TradeForm token={testDetails()} />);
    const field = await screen.findByRole("textbox", { name: "Buy FERN" });
    expect(screen.queryByText(/don't have that much/)).not.toBeInTheDocument();
    type(field, "84.3");
    await waitFor(() => expect(field).toHaveAccessibleDescription("You don't have that much MON"));
    expect(field).toBeInvalid();
    const buy = screen.getByRole("button", { name: "Buy FERN" });
    expect(buy).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(buy);
    fireEvent.submit(field);
    expect(toast).not.toHaveBeenCalled();
  });
});
