// The same card on a phone: a sheet, with an X the size of a Dialog's.

import { render, screen } from "@solidjs/testing-library";
import { expect, test } from "vite-plus/test";

import { centre, poll, settled, tap } from "~/components/ui/browser-testing";

import { testDetails } from "./test-details";
import { TokenHeader } from "./token-header";

const card = () => screen.queryByRole("dialog", { name: "Auction launch" });

test("a tap opens it as a sheet, and its X closes it", async () => {
  render(() => (
    <main class="p-4">
      <TokenHeader token={testDetails()} />
    </main>
  ));
  await tap(centre(screen.getByRole("button", { name: "30m auction" })));
  await poll(card).toBeVisible();
  const sheet = card()!;
  await settled(sheet);
  expect(sheet).toHaveAttribute("data-presentation", "sheet");

  const close = screen.getByRole("button", { name: "Close" });
  const { width, height } = close.getBoundingClientRect();
  expect([width, height]).toEqual([44, 44]);
  // Its icon ends where the list does.
  const icon = close.querySelector("svg")!.getBoundingClientRect();
  const list = sheet.querySelector("ul")!.getBoundingClientRect();
  expect(icon.width).toBe(20);
  expect(icon.right).toBeCloseTo(list.right, 0);

  await tap(centre(close));
  await poll(card).toBeNull();
});
