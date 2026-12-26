// The connect dialog over the phone's trade sheet: two sheets, one on the
// other, which jsdom can't lock, trap or swipe.

import { render, screen } from "@solidjs/testing-library";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser/context";

import { centre, poll, settled, swipe, tap } from "~/components/ui/browser-testing";

import { testDetails } from "./test-details";
import { TradeBar } from "./trade-bar";

const trade = () => screen.queryByRole("dialog", { name: "Trade Fernling", hidden: true });
const connect = () => screen.queryByRole("dialog", { name: "Connect a wallet" });
const connectButton = () => screen.getByRole("button", { name: "Connect wallet", hidden: true });

/** Taps Buy, then Connect wallet, and waits for both sheets to come to rest. */
async function openBoth() {
  render(() => (
    <main class="flex h-[3000px] flex-col">
      <TradeBar token={testDetails()} />
    </main>
  ));
  await tap(centre(screen.getByRole("button", { name: "Buy" })));
  await poll(trade).toBeVisible();
  await settled(trade()!);
  await tap(centre(connectButton()));
  await poll(connect).toBeVisible();
  await settled(connect()!);
}

async function onlyTradeIsLeft() {
  await poll(connect).toBeNull();
  expect(trade()).toBeVisible();
  await poll(connectButton).toHaveFocus();
}

test("opens over the trade sheet and takes focus", async () => {
  await openBoth();
  expect(connect()!.getBoundingClientRect().bottom).toBeLessThanOrEqual(innerHeight);
  expect(connect()).toContainElement(document.activeElement as HTMLElement);
  const { x, y } = centre(connect()!);
  expect(connect()).toContainElement(document.elementFromPoint(x, y) as HTMLElement);
});

test("Escape closes the one on top, then the trade sheet", async () => {
  await openBoth();
  await userEvent.keyboard("{Escape}");
  await onlyTradeIsLeft();
  await userEvent.keyboard("{Escape}");
  await poll(trade).toBeNull();
  expect(screen.getByRole("button", { name: "Buy" })).toHaveFocus();
});

test("a swipe down closes only the one on top", async () => {
  await openBoth();
  const { x, top } = connect()!.getBoundingClientRect();
  await swipe({ x: x + 40, y: top + 14 }, { by: 260 });
  await onlyTradeIsLeft();
});

test("a tap above it closes only the one on top", async () => {
  await openBoth();
  const { x } = centre(connect()!);
  await tap({ x, y: connect()!.getBoundingClientRect().top - 40 });
  await onlyTradeIsLeft();
});

test("the page stays put until both are closed", async () => {
  await openBoth();
  const above = { x: 195, y: 200 };
  await swipe(above, { by: -150 });
  expect(window.scrollY).toBe(0);
  await userEvent.keyboard("{Escape}");
  await onlyTradeIsLeft();
  await userEvent.keyboard("{Escape}");
  await poll(trade).toBeNull();
  await swipe(above, { by: -150 });
  await poll(() => window.scrollY).toBeGreaterThan(0);
});
