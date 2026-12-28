// The phone's bid sheet: what jsdom can't show is whether it fits the screen,
// and where focus goes when the wallet that connects over it has bid already,
// so the form it left is gone.

import { cleanup, render, screen, within } from "@solidjs/testing-library";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser/context";

import { centre, poll, settled, swipe, tap } from "~/components/ui/browser-testing";
import { createTestWallet } from "~/lib/test-wallet";
import type { WalletBid } from "~/lib/token";
import * as tokens from "~/lib/tokens";
import { disconnectWallet } from "~/lib/wallet";

import { BidBar } from "./bid-bar";
import { testCountdownDetails, whole } from "./test-details";

vi.mock("~/lib/tokens", { spy: true });

const installed = createTestWallet({ name: "Tidal Wallet" });
const stopped: WalletBid = {
  at: new Date().toISOString(),
  amount: whole(25),
  spent: whole(9),
  bought: whole(1_000_000),
  maxCap: whole(10_000),
};

beforeEach(() => {
  localStorage.clear();
  installed.install();
  vi.mocked(tokens.getWalletBalances).mockResolvedValue({ pair: whole(84), token: 0n });
  vi.mocked(tokens.getWalletBid).mockResolvedValue(null);
});
afterEach(() => {
  cleanup();
  disconnectWallet();
  installed.uninstall();
  localStorage.clear();
});

const sheet = (name = "Bid for TIDE") => screen.queryByRole("dialog", { name, hidden: true });
const connect = () => screen.queryByRole("dialog", { name: "Connect a wallet" });

/** Taps Bid and waits for the sheet to come to rest. */
async function openSheet() {
  // The countdown is still on: the test's token launches 12:41 after NOW.
  const launchesAt = new Date(Date.now() + 12 * 60_000).toISOString();
  render(() => (
    <main class="flex h-[3000px] flex-col">
      <BidBar token={testCountdownDetails({ raised: whole(3_000), launchesAt })} />
    </main>
  ));
  await tap(centre(screen.getByRole("button", { name: "Bid" })));
  await poll(() => sheet()).toBeVisible();
  await settled(sheet()!);
}

async function connectOver() {
  await tap(centre(within(sheet()!).getByRole("button", { name: "Connect wallet" })));
  await poll(connect).toBeVisible();
  await settled(connect()!);
  await poll(() => screen.queryByRole("button", { name: "Tidal Wallet" })).toBeVisible();
  await tap(centre(screen.getByRole("button", { name: "Tidal Wallet" })));
  await poll(connect).toBeNull();
}

test("fits the screen whole, small print included", async () => {
  await openSheet();
  const { top, bottom, left, right } = sheet()!.getBoundingClientRect();
  expect(top).toBeGreaterThan(0);
  expect(bottom).toBeLessThanOrEqual(innerHeight);
  expect(left).toBeGreaterThanOrEqual(0);
  expect(right).toBeLessThanOrEqual(innerWidth);
  expect(sheet()!.scrollHeight).toBeLessThanOrEqual(sheet()!.clientHeight + 1);
  expect(sheet()!.scrollWidth).toBeLessThanOrEqual(sheet()!.clientWidth);
});

test("a wallet connected over it leaves the form ready to bid", async () => {
  await openSheet();
  await userEvent.fill(screen.getByRole("textbox", { name: "Bid for TIDE" }), "25");
  await connectOver();
  const bid = () => within(sheet()!).queryByRole("button", { name: "Bid 25 MON" });
  await poll(bid).toBeVisible();
  await poll(bid).toHaveFocus();
});

test("a wallet that has bid already turns the sheet into its bid, with focus on what it can do", async () => {
  vi.mocked(tokens.getWalletBid).mockResolvedValue(stopped);
  await openSheet();
  await connectOver();
  await poll(() => sheet("Your bid")).toBeVisible();
  const back = () => screen.queryByRole("button", { name: "Take back 16 MON" });
  await poll(back).toBeVisible();
  await poll(back).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await poll(() => sheet("Your bid")).toBeNull();
  expect(screen.getByRole("button", { name: "Your bid" })).toHaveFocus();
});

test("a swipe down closes it, and the page scrolls again", async () => {
  await openSheet();
  const { x, top } = sheet()!.getBoundingClientRect();
  await swipe({ x: x + 40, y: top + 14 }, { by: 400 });
  await poll(() => sheet()).toBeNull();
  await swipe({ x: 195, y: 300 }, { by: -150 });
  await poll(() => window.scrollY).toBeGreaterThan(0);
});
