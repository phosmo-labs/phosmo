import { render, screen } from "@solidjs/testing-library";
import { afterEach, expect, test } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser/context";

import {
  button,
  centre,
  closed,
  overlay,
  poll,
  settled,
  wheel,
} from "~/components/ui/browser-testing";

import { testDetails } from "./test-details";
import { TradeForm } from "./trade-form";

afterEach(() => page.viewport(1280, 800));

/** The form in a column that a narrow window hides, as on the token page. */
async function openDialog() {
  render(() => (
    <main class="h-[3000px]">
      <aside class="w-80 max-lg:hidden">
        <TradeForm token={testDetails()} />
      </aside>
    </main>
  ));
  button("Connect wallet").focus();
  await userEvent.keyboard("{Enter}");
  await poll(overlay).toBeVisible();
  await settled(overlay()!);
}

test("the connect dialog holds focus and the page, and gives both back", async () => {
  await openDialog();
  for (let press = 0; press < 4; press++) {
    await userEvent.keyboard("{Tab}");
    expect(overlay()).toContainElement(document.activeElement as HTMLElement);
  }
  await wheel({ x: 900, y: 700 }, 200);
  expect(window.scrollY).toBe(0);
  await userEvent.keyboard("{Escape}");
  await closed();
  expect(button("Connect wallet")).toHaveFocus();
  await wheel({ x: 900, y: 700 }, 200);
  await poll(() => window.scrollY).toBe(200);
});

test("it stays in sight when the window gets too narrow for the form", async () => {
  await openDialog();
  await page.viewport(800, 1000);
  await poll(() => button("Connect wallet").getBoundingClientRect().width).toBe(0);
  const dialog = screen.getByRole("dialog", { name: "Connect a wallet" });
  expect(dialog).toBeVisible();
  const { x, y } = centre(dialog);
  expect(dialog).toContainElement(document.elementFromPoint(x, y) as HTMLElement);
});
