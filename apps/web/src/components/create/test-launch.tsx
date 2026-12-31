// For the tests of Create: its page with mock terms and a wallet, and the
// short ways to fill it in.

import { createRouter } from "@solidjs/router";
import { cleanup, fireEvent, render, screen } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, beforeAll, beforeEach, vi } from "vite-plus/test";

import { spoken } from "~/components/discover/test-token";
import { saveDraft } from "~/lib/draft-store";
import { type Draft, emptyDraft } from "~/lib/launch-draft";
import type { LaunchFunds, LaunchTerms } from "~/lib/launch-plan";
import * as queries from "~/lib/launch-queries";
import { createTestWallet, testAddress, type TestWallet } from "~/lib/test-wallet";
import { resetWallet } from "~/lib/test-wallet-reset";
import * as wallet from "~/lib/wallet";

import { CreatePage } from "./create-page";

export const ISSUER = testAddress;
export const IRIS = "0x6813Eb9362372EEF6200f3b1dbC3f819671cBA69";
export const JUNE = "0x1efF47bc3a10a45D4B230B5d10E37751FE6AA718";

const E18 = 10n ** 18n;

export const terms: LaunchTerms = {
  startCap: { MON: 461_000n * E18, USDC: 4_000_000_000n },
  launchFee: 115n * E18,
  monPrice: 0.0087,
};
const plenty: LaunchFunds = { MON: 500_000n * E18, USDC: 100_000_000_000n };

// Mocks of their own, put in place before each test: a spy made here, once per
// worker, would be gone for good after another file's `vi.restoreAllMocks()`.
export const launchFunds = vi.fn<() => Promise<LaunchFunds>>();
export const sameNames = vi.fn<(name: string) => Promise<number>>();

let installed: TestWallet | undefined;
let stopWallet: (() => void) | undefined;

/** Call it once in a test file: mock answers before each test, and nothing left after it. */
export function setUpCreate() {
  // Loaded up front: on a busy machine the first load can outlast a `findBy`.
  beforeAll(async () => {
    await import("~/lib/wallet-client");
  });
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(queries, "getLaunchTerms").mockResolvedValue(terms);
    vi.spyOn(queries, "getLaunchFunds").mockImplementation(launchFunds);
    vi.spyOn(queries, "getSameNames").mockImplementation(sameNames);
    launchFunds.mockReset().mockResolvedValue(plenty);
    sameNames.mockReset().mockResolvedValue(0);
    // As the app does on every page. Without it, a connect dialog leaves its client behind.
    stopWallet = wallet.startWallet();
  });
  afterEach(async () => {
    cleanup();
    installed?.uninstall();
    installed = undefined;
    stopWallet = undefined;
    await resetWallet();
    vi.restoreAllMocks();
  });
}

/** Someone comes to a page with their wallet connected. */
export async function withWallet(options: { address?: string; chainId?: number } = {}) {
  const now = createTestWallet({ authorized: true, ...options });
  installed = now;
  now.install();
  localStorage.setItem("phosmo.last-wallet", now.info.rdns);
  stopWallet?.();
  stopWallet = wallet.startWallet();
  await vi.waitFor(() => {
    if (wallet.walletState().status !== "connected") throw new Error("Not connected yet");
  });
  return now;
}

export const testDraft = (change: Partial<Draft> = {}): Draft => ({
  ...emptyDraft(),
  name: "Pocket Comet",
  ticker: "COMET",
  ...change,
});

/** A draft with one co-founder: 3% for you, 2% for Iris. */
export const teamDraft = (change: Partial<Draft> = {}) => {
  const [you] = emptyDraft().founders;
  return testDraft({
    founders: [
      { ...you, amount: "3" },
      { ...you, id: "iris", address: IRIS, amount: "2" },
    ],
    ...change,
  });
};

/**
 * What stands beside the form. The page draws it for a phone too, in a bar,
 * and jsdom has no media queries that would hide one of them.
 */
export const summary = () => screen.getByRole("complementary");
/** The page's one button, on a wide screen: the bar's comes after it. */
export const action = () =>
  screen.getByRole("main").querySelector<HTMLElement>("[data-create-action]")!;

/** A page in a router, which its back link asks where it was opened from. */
export function renderPage(page: () => JSX.Element) {
  const Router = createRouter({ routes: [{ path: "*", component: page }] });
  return render(() => <Router />);
}

/** The page, once it knows the terms. A draft is one from an earlier visit. */
export async function openCreate(draft?: Draft) {
  if (draft) saveDraft(draft);
  renderPage(CreatePage);
  await screen.findByRole("complementary");
  flush();
}

export const type = (field: HTMLElement, value: string) => {
  fireEvent.input(field, { target: { value } });
  flush();
};

export const press = (target: HTMLElement | string | RegExp) => {
  const element =
    typeof target === "string" || target instanceof RegExp
      ? screen.getByRole("button", { name: target })
      : target;
  fireEvent.click(element);
  flush();
};

/** What a line of the summary says, or of another part of the page, by its label. */
export const row = (label: string, within: ParentNode = summary()) => {
  const term = [...within.querySelectorAll("dt")].find((dt) => spoken(dt) === label);
  const value = term?.parentElement?.querySelector("dd");
  if (!value) throw new Error(`No line ${label}`);
  return spoken(value);
};
