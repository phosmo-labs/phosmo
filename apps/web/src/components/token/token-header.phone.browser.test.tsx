// The header on a phone: the launch type's card is a sheet, with an X the size
// of a Dialog's, and the links are a menu if there are several.

import { render, screen } from "@solidjs/testing-library";
import { expect, test } from "vite-plus/test";

import { centre, poll, settled, tap } from "~/components/ui/browser-testing";
import type { TokenLinks } from "~/lib/token";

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

const x = "https://example.com/x/fernling";
const telegram = "https://example.com/t/fernling";
const website = "https://example.com/fernling";

const withLinks = (links: TokenLinks) =>
  render(() => (
    <main class="w-[375px] p-4">
      <TokenHeader token={{ ...testDetails(), links }} />
    </main>
  ));
const linksButton = () => screen.queryByRole("button", { name: "Fernling's links" });
const outside = () => screen.queryAllByRole("link", { name: /opens in a new tab/ });

test("several links are a menu, which leaves the name on one line", async () => {
  withLinks({ x, telegram, website });
  expect(outside()).toHaveLength(0);
  expect(screen.getByRole("heading", { level: 1 }).getClientRects()).toHaveLength(1);

  await tap(centre(linksButton()!));
  await poll(() => screen.queryByRole("menu")).toBeVisible();
  const items = screen.getAllByRole("menuitem");
  expect(items.map((item) => [item.textContent, item.getAttribute("href")])).toEqual([
    ["X (opens in a new tab)", x],
    ["Telegram (opens in a new tab)", telegram],
    ["Website (opens in a new tab)", website],
  ]);
  expect(items[0]).toHaveAttribute("target", "_blank");
  expect(items[0]).toHaveAttribute("rel", expect.stringContaining("noreferrer"));
});

test("a single link stays an icon", () => {
  withLinks({ website });
  expect(linksButton()).toBeNull();
  expect(outside().map((link) => link.getAttribute("href"))).toEqual([website]);
});
