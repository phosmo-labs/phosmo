import { expect, test, vi } from "vite-plus/test";

import { modalSuite, overlaySuite } from "./browser-suites";
import { openWithKeyboard, overlay, press, settled } from "./browser-testing";

overlaySuite("AlertDialog");
modalSuite("AlertDialog");

test("an outside press leaves the question open and never reaches the page", async () => {
  const onOpenChange = vi.fn();
  const { behind, onBehind, popup } = await openWithKeyboard("AlertDialog", { onOpenChange });
  onOpenChange.mockClear();
  await press(behind);
  await settled(popup);
  expect(overlay()).toBe(popup);
  expect(onOpenChange).not.toHaveBeenCalled();
  expect(onBehind).not.toHaveBeenCalled();
});
