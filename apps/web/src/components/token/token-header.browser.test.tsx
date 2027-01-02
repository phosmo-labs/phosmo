// How a token launched, in its header: the card that says what that means,
// with a mouse and with the keyboard.

import { render, screen } from "@solidjs/testing-library";
import { beforeEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser/context";

import { centre, poll, press } from "~/components/ui/browser-testing";

import { testDetails } from "./test-details";
import { TokenHeader } from "./token-header";

const kind = () => screen.getByRole("button", { name: "30m auction" });
const card = () => screen.queryByRole("dialog", { name: "Auction launch" });

beforeEach(() => {
  render(() => (
    <main class="p-10">
      <TokenHeader token={testDetails()} />
    </main>
  ));
});

test("a resting pointer opens it, a press keeps it, and a press elsewhere closes it", async () => {
  await userEvent.hover(kind());
  await poll(card).toBeVisible();
  // Nothing was pressed, so the focus stays where it was.
  expect(card()).not.toContainElement(document.activeElement as HTMLElement);
  await press(centre(kind()));
  expect(card()).toBeVisible();
  // Beside its trigger it needs no X.
  expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  await press({ x: 5, y: 600 });
  await poll(card).toBeNull();
});

test("the keyboard opens it, reaches its link, and gets back with Escape", async () => {
  kind().focus();
  await userEvent.keyboard("{Enter}");
  await poll(() => screen.queryByRole("link", { name: /^How it works/ })).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await poll(card).toBeNull();
  expect(kind()).toHaveFocus();
});

test("every link is out, without a menu", () => {
  const links = screen.getAllByRole("link", { name: /opens in a new tab/ });
  expect(links).toHaveLength(2);
  expect(screen.queryByRole("button", { name: "Fernling's links" })).toBeNull();
});
