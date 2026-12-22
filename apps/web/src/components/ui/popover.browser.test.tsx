import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser/context";

import { overlaySuite } from "./browser-suites";
import { button, closed, openWithKeyboard, poll, press, wheel } from "./browser-testing";

overlaySuite("Popover");

// It leaves the page live, unlike the other three.
test("Tab past its end closes it", async () => {
  await openWithKeyboard("Popover");
  await userEvent.keyboard("{Tab}");
  expect(button("Last")).toHaveFocus();
  await userEvent.keyboard("{Tab}");
  await closed();
});

test("an outside press closes it and reaches what it hits", async () => {
  const { behind, onBehind } = await openWithKeyboard("Popover");
  await press(behind);
  await closed();
  expect(onBehind).toHaveBeenCalledOnce();
});

test("the page scrolls under it", async () => {
  const { behind } = await openWithKeyboard("Popover");
  await wheel(behind, 200);
  await poll(() => window.scrollY).toBe(200);
});
