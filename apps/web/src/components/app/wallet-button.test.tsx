import { cleanup, fireEvent, render, screen, waitFor, within } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { createTestWallet, testAddress, type TestWallet } from "~/lib/test-wallet";
import { resetWallet } from "~/lib/test-wallet-reset";
import { isWalletConnected, walletFromCookieHeader } from "~/lib/wallet";

import { WalletButton } from "./wallet-button";

const installed: TestWallet[] = [];

function install(options?: Parameters<typeof createTestWallet>[0]) {
  const wallet = createTestWallet(options);
  wallet.install();
  installed.push(wallet);
  return wallet;
}

const savedCookie = () => walletFromCookieHeader(document.cookie);

/** As the browser is left after a visit with `rdns` connected, on a page the server rendered. */
function comeBack(rdns: string) {
  localStorage.setItem("phosmo.last-wallet", rdns);
  // oxlint-disable-next-line unicorn/no-document-cookie -- what the last visit left
  document.cookie = "wallet=1";
  document.documentElement.dataset.wallet = "";
}

async function openDialog() {
  fireEvent.click(await screen.findByRole("button", { name: "Connect wallet" }));
  flush();
  return screen.getByRole("dialog", { name: "Connect a wallet" });
}

async function pick(name: string) {
  const dialog = await openDialog();
  fireEvent.click(await within(dialog).findByRole("button", { name }));
  return dialog;
}

const accountButton = () => screen.findByRole("button", { name: /^Wallet 0x/ });

async function openMenu() {
  fireEvent.click(await accountButton());
  flush();
  return screen.getByRole("menu");
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(async () => {
  cleanup();
  for (const wallet of installed.splice(0)) wallet.uninstall();
  await resetWallet();
  // oxlint-disable-next-line unicorn/no-document-cookie -- removes the test's cookie
  document.cookie = "wallet=; Max-Age=0";
  delete document.documentElement.dataset.wallet;
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "clipboard");
});

describe("connecting", () => {
  test("picks a wallet, connects and shows the account", async () => {
    const wallet = install({ name: "Fernweh Wallet" });
    render(() => <WalletButton />);
    expect(isWalletConnected()).toBe(false);

    await pick("Fernweh Wallet");
    const account = await accountButton();
    expect(account).toHaveTextContent("0x71C7…976F");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(account).toHaveFocus();
    expect(isWalletConnected()).toBe(true);
    expect(savedCookie()).toBe(true);
    expect(document.cookie).not.toContain("0x");
    expect(wallet.requests).not.toContain("personal_sign");
    expect(wallet.requests).not.toContain("wallet_switchEthereumChain");
  });

  test("lists every announced wallet, also one that shows up late", async () => {
    install({ name: "First", rdns: "com.example.first" });
    render(() => <WalletButton />);
    const dialog = await openDialog();
    expect(await within(dialog).findByRole("button", { name: "First" })).toBeInTheDocument();
    install({ name: "Second", rdns: "com.example.second" });
    expect(await within(dialog).findByRole("button", { name: "Second" })).toBeInTheDocument();
  });

  test("says what it waits for, and connects once the wallet approves", async () => {
    const wallet = install({ answer: "hold" });
    render(() => <WalletButton />);
    const dialog = await pick("Test Wallet");
    await waitFor(() =>
      expect(within(dialog).getByRole("status")).toHaveTextContent(
        "Confirm in Test Wallet to connect.",
      ),
    );
    await waitFor(() => expect(wallet.requests).toContain("wallet_requestPermissions"));
    wallet.approve();
    expect(await accountButton()).toBeInTheDocument();
  });

  test("a declined request keeps the list, and a second try connects", async () => {
    const wallet = install({ answer: "reject" });
    render(() => <WalletButton />);
    const dialog = await pick("Test Wallet");
    await waitFor(() =>
      expect(within(dialog).getByRole("status")).toHaveTextContent("You declined in Test Wallet."),
    );
    expect(isWalletConnected()).toBe(false);
    wallet.answer = "approve";
    fireEvent.click(within(dialog).getByRole("button", { name: "Test Wallet" }));
    expect(await accountButton()).toBeInTheDocument();
  });

  test("a request that is already open says where to answer it", async () => {
    install({ answer: "busy" });
    render(() => <WalletButton />);
    const dialog = await pick("Test Wallet");
    await waitFor(() =>
      expect(within(dialog).getByRole("status")).toHaveTextContent(
        "Test Wallet already has a request open.",
      ),
    );
  });

  test("without a wallet it says so and suggests some", async () => {
    render(() => <WalletButton />);
    const dialog = await openDialog();
    expect(await within(dialog).findByText(/No wallet found in this browser/)).toBeInTheDocument();
    // In a new tab: this page stays, to be reloaded once the wallet is there.
    for (const [name, href] of [
      [/^MetaMask.*opens in a new tab/, "https://metamask.io/download"],
      [/^Rabby.*opens in a new tab/, "https://rabby.io"],
    ] as const) {
      const link = within(dialog).getByRole("link", { name });
      expect(link).toHaveAttribute("href", href);
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noreferrer");
    }
  });

  test("a wallet that only sets window.ethereum still connects", async () => {
    vi.stubGlobal("ethereum", createTestWallet().provider);
    render(() => <WalletButton />);
    await pick("Browser wallet");
    expect(await accountButton()).toBeInTheDocument();
  });
});

describe("the account's menu", () => {
  async function connected(options?: Parameters<typeof createTestWallet>[0]) {
    const wallet = install({ authorized: true, ...options });
    comeBack(wallet.info.rdns);
    render(() => <WalletButton />);
    await accountButton();
    return wallet;
  }

  test("leads to the portfolio", async () => {
    await connected();
    await openMenu();
    expect(screen.getByRole("menuitem", { name: "Portfolio" })).toHaveAttribute(
      "href",
      "/portfolio",
    );
  });

  test("leads to the wallet's own page, and asks for it only once pressed", async () => {
    await connected();
    await openMenu();
    const profile = screen.getByRole("menuitem", { name: "Profile" });
    expect(profile).toHaveAttribute("href", `/wallet/${testAddress.toLowerCase()}`);
    // The router would otherwise load it on hover, and send the address with it.
    expect(profile).toHaveAttribute("preload", "false");
  });

  test("copies the full address", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    // jsdom has no clipboard; removed again in afterEach.
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    await connected();
    await openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: "Copy address" }));
    expect(writeText).toHaveBeenCalledExactlyOnceWith(testAddress);
  });

  test("names the wallet and its network, and follows both", async () => {
    const wallet = await connected({ name: "Fernweh Wallet" });
    const menu = await openMenu();
    expect(menu).toHaveTextContent("Fernweh Wallet on Monad");
    expect(within(menu).queryByRole("menuitem", { name: /network|switch/i })).toBeNull();
    wallet.switchChain(1);
    await waitFor(() => expect(menu).toHaveTextContent("Fernweh Wallet on Ethereum"));
    wallet.switchAccount("0x000000000000000000000000000000000000dEaD");
    await waitFor(() => expect(menu).toHaveTextContent("0x0000…dEaD"));
  });

  test("Disconnect forgets the wallet and moves focus to Connect", async () => {
    const wallet = await connected();
    await openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: "Disconnect" }));
    flush();
    const connect = await screen.findByRole("button", { name: "Connect wallet" });
    expect(connect).toHaveFocus();
    expect(isWalletConnected()).toBe(false);
    expect(savedCookie()).toBe(false);
    await waitFor(() => expect(wallet.requests).toContain("wallet_revokePermissions"));
    cleanup();
    const asked = wallet.requests.length;
    render(() => <WalletButton />);
    flush();
    expect(screen.getByRole("button", { name: "Connect wallet" })).toBeInTheDocument();
    expect(wallet.requests).toHaveLength(asked);
  });

  test("Disconnect sticks when the wallet can't take its permission back", async () => {
    const wallet = await connected({ revokes: false });
    await openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: "Disconnect" }));
    flush();
    await waitFor(() => expect(wallet.requests).toContain("wallet_revokePermissions"));
    await new Promise((resolve) => setTimeout(resolve, 20));
    wallet.switchAccount("0x000000000000000000000000000000000000dEaD");
    await new Promise((resolve) => setTimeout(resolve, 20));
    flush();
    expect(isWalletConnected()).toBe(false);
    // It still connects when asked to.
    await pick("Test Wallet");
    expect(await accountButton()).toHaveTextContent("0x0000…dEaD");
  });
});

describe("coming back", () => {
  test("counts as connected from the start and reconnects without asking", async () => {
    const wallet = install({ authorized: true });
    comeBack(wallet.info.rdns);
    render(() => <WalletButton />);
    flush();
    expect(isWalletConnected()).toBe(true);
    expect(screen.queryByRole("button", { name: "Connect wallet" })).toBeNull();
    expect(await accountButton()).toBeInTheDocument();
    expect(wallet.requests).not.toContain("eth_requestAccounts");
    expect(wallet.requests).not.toContain("wallet_requestPermissions");
  });

  test("a locked wallet offers Connect, and connects once unlocked", async () => {
    const wallet = install({ authorized: true });
    wallet.lock();
    comeBack(wallet.info.rdns);
    render(() => <WalletButton />);
    expect(await screen.findByRole("button", { name: "Connect wallet" })).toBeInTheDocument();
    expect(isWalletConnected()).toBe(false);
    // The next page starts with Connect, not with a placeholder.
    expect(savedCookie()).toBe(false);
    wallet.unlock();
    expect(await accountButton()).toBeInTheDocument();
    expect(savedCookie()).toBe(true);
  });

  test("still reconnects after a visit with the wallet locked", async () => {
    const wallet = install({ authorized: true });
    wallet.lock();
    comeBack(wallet.info.rdns);
    render(() => <WalletButton />);
    await screen.findByRole("button", { name: "Connect wallet" });
    cleanup();
    // The next page, rendered without the cookie; the wallet is open by now.
    delete document.documentElement.dataset.wallet;
    wallet.unlock();
    render(() => <WalletButton />);
    expect(await accountButton()).toBeInTheDocument();
    expect(wallet.requests).not.toContain("wallet_requestPermissions");
  });

  test("a wallet that locks while the page is open gives way to Connect", async () => {
    const wallet = install({ authorized: true });
    comeBack(wallet.info.rdns);
    render(() => <WalletButton />);
    await accountButton();
    wallet.lock();
    expect(await screen.findByRole("button", { name: "Connect wallet" })).toBeInTheDocument();
  });

  test("a wallet that is gone gives way to Connect", async () => {
    comeBack("com.example.gone");
    render(() => <WalletButton />);
    expect(
      await screen.findByRole("button", { name: "Connect wallet" }, { timeout: 2000 }),
    ).toBeInTheDocument();
    expect(savedCookie()).toBe(false);
  });

  test("never takes another wallet that still has permission", async () => {
    const other = install({ rdns: "com.example.other", authorized: true });
    comeBack("com.example.gone");
    render(() => <WalletButton />);
    await screen.findByRole("button", { name: "Connect wallet" }, { timeout: 2000 });
    expect(other.requests).not.toContain("eth_accounts");
  });
});
