// The visitor's wallet, for the whole app: whether one is connected, which
// one, and connecting and disconnecting. wagmi does the work in
// wallet-client.ts, which loads only once someone opens Connect or comes back
// with a wallet, so everyone else never downloads it.
//
// Server rendering: the server can't see the wallet, so a cookie tells it that
// the visitor has one, never which: the address stays out of our requests. The
// server marks <html data-wallet> with its answer and the browser starts from
// that mark, not from the cookie, so both render the same first page even
// when the HTML comes from the browser's cache. Until the wallet answers, the
// state is "reconnecting", which counts as connected.
//
// The cookie goes as soon as the wallet turns out not to be connected: locked
// (most lock with the browser), gone or disconnected. The next page then
// starts with Connect instead of a placeholder that gives way to it. The
// wallet's id stays in localStorage unless the visitor disconnects, so it
// still connects again by itself once it is unlocked.

import { getRequestEvent, isServer, parseCookieHeader, serializeCookie } from "@solidjs/web";
import { createSignal } from "solid-js";

import type { ChainId } from "./chains";
import { safeStorage } from "./safe-storage";
import type {
  ConnectResult,
  SwitchResult,
  WalletClient,
  WalletConnection,
  WalletOption,
} from "./wallet-client";

export type { ConnectResult, SwitchResult, WalletConnection, WalletOption };

type WalletState =
  | { status: "disconnected" }
  | { status: "reconnecting" }
  | ({ status: "connected" } & WalletConnection);

const WALLET_COOKIE = "wallet";
const ONE_YEAR = 60 * 60 * 24 * 365;
/** The id of the wallet to reconnect to, in localStorage; gone after Disconnect. */
const LAST_WALLET_KEY = "phosmo.last-wallet";

// One object each, so setting the same state again changes nothing.
const disconnected: WalletState = { status: "disconnected" };
const reconnecting: WalletState = { status: "reconnecting" };

/** Whether a `Cookie` header says the visitor's wallet was connected. */
export function walletFromCookieHeader(header: string | null | undefined): boolean {
  return parseCookieHeader(header)[WALLET_COOKIE] === "1";
}

/** The `document.cookie` string that tells the server for the next visit. */
function walletCookie(connected: boolean): string {
  return connected
    ? serializeCookie(WALLET_COOKIE, "1", { maxAge: ONE_YEAR, sameSite: "lax" })
    : serializeCookie(WALLET_COOKIE, "", { maxAge: 0, sameSite: "lax" });
}

/** Whether the server rendered this page for a visitor with a wallet. */
function renderedForWallet(): boolean {
  return isServer
    ? walletFromCookieHeader(getRequestEvent()?.request.headers.get("cookie"))
    : "wallet" in document.documentElement.dataset;
}

// Read and written in the browser only: a server module is shared by all requests.
const [state, setState] = createSignal<WalletState>(
  !isServer && renderedForWallet() ? reconnecting : disconnected,
);
const [wallets, setWallets] = createSignal<WalletOption[] | undefined>(undefined);

/** The wallet: disconnected, reconnecting after a page load, or connected with its address. */
export function walletState(): WalletState {
  if (isServer) return renderedForWallet() ? reconnecting : disconnected;
  return state();
}

/** Whether a wallet is connected, or was on the last visit and is being asked. */
export function isWalletConnected(): boolean {
  return walletState().status !== "disconnected";
}

/** The wallets found in this browser; undefined until `findWallets` has looked. */
export function installedWallets(): readonly WalletOption[] | undefined {
  return wallets();
}

let client: Promise<WalletClient> | undefined;

function saveCookie(connected: boolean) {
  // oxlint-disable-next-line unicorn/no-document-cookie -- one plain preference cookie
  document.cookie = walletCookie(connected);
}

function onConnection(connection: WalletConnection | null) {
  if (connection) {
    saveCookie(true);
    safeStorage.setItem(LAST_WALLET_KEY, connection.wallet.id);
    setState({ status: "connected", ...connection });
  } else {
    saveCookie(false);
    setState(disconnected);
  }
}

/** Back to a visitor without a wallet: it doesn't connect again by itself. */
function forget() {
  safeStorage.removeItem(LAST_WALLET_KEY);
  onConnection(null);
}

function loadClient(): Promise<WalletClient> {
  if (!client) {
    const loading = import("./wallet-client").then((module) =>
      module.createWalletClient({ onConnection, onWallets: setWallets }),
    );
    client = loading;
    // Offline, say: the next call tries again.
    loading.catch(() => {
      if (client === loading) client = undefined;
    });
  }
  return client;
}

async function reconnectTo(id: string) {
  try {
    await (await loadClient()).reconnect(id);
  } catch {
    onConnection(null);
  }
}

/**
 * Starts the connection once the page has settled: a returning visitor's
 * wallet connects again, without asking. Returns the cleanup.
 */
export function startWallet(): () => void {
  setWallets(undefined);
  const lastWallet = safeStorage.getItem(LAST_WALLET_KEY);
  if (lastWallet) {
    if (renderedForWallet()) setState(reconnecting);
    void reconnectTo(lastWallet);
  } else {
    forget();
  }
  return () => {
    void client?.then((loaded) => loaded.stop());
    client = undefined;
  };
}

/** Looks for installed wallets, for `installedWallets`. Rejects when it can't load. */
export async function findWallets(): Promise<void> {
  await loadClient();
}

/** Asks a wallet to connect. Settles once the visitor has answered in the wallet. */
export async function connectWallet(uid: string): Promise<ConnectResult> {
  try {
    return await (await loadClient()).connect(uid);
  } catch {
    return "failed";
  }
}

/** Asks the connected wallet to move to a network. Sends nothing. Settles once the visitor has answered. */
export async function switchNetwork(chainId: ChainId): Promise<SwitchResult> {
  try {
    return await (await loadClient()).switchTo(chainId);
  } catch {
    return "failed";
  }
}

/** Disconnects, and forgets the wallet for the next visit. */
export function disconnectWallet(): void {
  forget();
  void client?.then((loaded) => loaded.disconnect());
}
