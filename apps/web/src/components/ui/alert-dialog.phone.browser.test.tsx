import { expect, test, vi } from "vite-plus/test";

import {
  button,
  centre,
  closed,
  openSheet,
  overlay,
  poll,
  settled,
  swipe,
  tap,
} from "./browser-testing";

test("stays a box in the middle, and no swipe or tap beside it answers", async () => {
  const onOpenChange = vi.fn();
  const { sheet: box, behind, onBehind, grip } = await openSheet("AlertDialog", { onOpenChange });
  onOpenChange.mockClear();
  const { top, bottom } = box.getBoundingClientRect();
  expect(Math.abs(top - (innerHeight - bottom))).toBeLessThanOrEqual(1);
  await swipe(grip, { by: 180 });
  await tap(behind);
  await settled(box);
  expect(overlay()).toBe(box);
  expect(onOpenChange).not.toHaveBeenCalled();
  expect(onBehind).not.toHaveBeenCalled();
  await tap(centre(button("First")));
  await closed();
  await poll(() => document.activeElement).toBe(button("Open"));
});
