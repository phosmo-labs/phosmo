// The header on a phone: the launch type's card is a sheet, with an X the size
// of a Dialog's, and the links leave the name its line.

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

test("all three links stand apart and leave the name on one line at 375px", () => {
  const links = {
    x: "https://example.com/x/fernling",
    telegram: "https://example.com/t/fernling",
    website: "https://example.com/fernling",
  };
  render(() => (
    <main class="w-[375px] p-4">
      <TokenHeader token={{ ...testDetails(), links }} />
    </main>
  ));
  const buttons = [...screen.getAllByRole("link", { name: /opens in a new tab/ })];
  const boxes = buttons.map((button) => button.getBoundingClientRect());
  expect(boxes).toHaveLength(3);
  expect(boxes[1]!.left - boxes[0]!.right).toBeCloseTo(4, 0);

  const name = screen.getByRole("heading", { level: 1 });
  expect(name.getClientRects()).toHaveLength(1);
  expect(boxes[0]!.left).toBeGreaterThanOrEqual(name.getBoundingClientRect().right);
});
