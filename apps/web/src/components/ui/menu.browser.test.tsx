import { screen } from "@solidjs/testing-library";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser/context";

import { overlaySuite } from "./browser-suites";
import { closed, openWithKeyboard, poll, press, wheel } from "./browser-testing";

overlaySuite("Menu");

test("arrows wrap through its items, and Tab closes it", async () => {
  await openWithKeyboard("Menu");
  await userEvent.keyboard("{ArrowDown}");
  expect(screen.getByRole("menuitem", { name: "Last" })).toHaveFocus();
  await userEvent.keyboard("{ArrowDown}");
  expect(screen.getByRole("menuitem", { name: "First" })).toHaveFocus();
  await userEvent.keyboard("{Tab}");
  await closed();
});

// data-hover-lock (base.css) and ui-sdk's modal="pointer".
test("an outside press only closes it", async () => {
  const { behind, onBehind } = await openWithKeyboard("Menu");
  await press(behind);
  await closed();
  expect(onBehind).not.toHaveBeenCalled();
  await press(behind);
  expect(onBehind).toHaveBeenCalledOnce();
});

test("the page scrolls under it", async () => {
  const { behind } = await openWithKeyboard("Menu");
  await wheel(behind, 200);
  await poll(() => window.scrollY).toBe(200);
});
