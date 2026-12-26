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
// The cookie outlives a locked wallet (most lock with the browser), so a
// returning visitor never sees Discover's hero come and go. It goes with
// Disconnect, or when the wallet is no longer installed.

import { getRequestEvent, isServer, parseCookieHeader, serializeCookie } from "@solidjs/web";
import { createSignal } from "solid-js";

import { safeStorage } from "./safe-storage";
import type { ConnectResult, WalletClient, WalletConnection, WalletOption } from "./wallet-client";

export type { ConnectResult, WalletConnection, WalletOption };

type WalletState =
  /** `known`: the visitor has a wallet, but it is locked, gone or no longer allows Phosmo. */
  | { status: "disconnected"; known: boolean }
  | { status: "reconnecting" }
  | ({ status: "connected" } & WalletConnection);

const WALLET_COOKIE = "wallet";
const ONE_YEAR = 60 * 60 * 24 * 365;
/** The id of the wallet to reconnect to, in localStorage; gone after Disconnect. */
const LAST_WALLET_KEY = "phosmo.last-wallet";

// One object each, so setting the same state again changes nothing.
const disconnected: WalletState = { status: "disconnected", known: false };
const unavailable: WalletState = { status: "disconnected", known: true };
const reconnecting: WalletState = { status: "reconnecting" };

/** Whether a `Cookie` header says the visitor has a wallet. */
export function walletFromCookieHeader(header: string | null | undefined): boolean {
  return parseCookieHeader(header)[WALLET_COOKIE] === "1";
}

/** The `document.cookie` string that tells the server for the next visit. */
function walletCookie(known: boolean): string {
  return known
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

/**
 * Whether Discover opens with its hero: only for visitors without a wallet.
 * One whose wallet is locked has seen it, and the hero turning up when the
 * wallet doesn't answer would push the page down under them.
 */
export function showsHero(): boolean {
  const current = walletState();
  return current.status === "disconnected" && !current.known;
}

/** The wallets found in this browser; undefined until `findWallets` has looked. */
export function installedWallets(): readonly WalletOption[] | undefined {
  return wallets();
}

let client: Promise<WalletClient> | undefined;

function saveCookie(known: boolean) {
  // oxlint-disable-next-line unicorn/no-document-cookie -- one plain preference cookie
  document.cookie = walletCookie(known);
}

function onConnection(connection: WalletConnection | null) {
  if (connection) {
    saveCookie(true);
    safeStorage.setItem(LAST_WALLET_KEY, connection.wallet.id);
    setState({ status: "connected", ...connection });
  } else {
    // A first visitor whose request failed stays one.
    setState((current) => (current.status === "disconnected" ? current : unavailable));
  }
}

/** Back to a visitor without a wallet. */
function forget() {
  safeStorage.removeItem(LAST_WALLET_KEY);
  saveCookie(false);
  setState(disconnected);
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
    const found = await (await loadClient()).reconnect(id);
    // Not installed any more. Its id stays, in case it was only switched off.
    if (!found) saveCookie(false);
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

/** Disconnects, and forgets the wallet for the next visit. */
export function disconnectWallet(): void {
  forget();
  void client?.then((loaded) => loaded.disconnect());
}
