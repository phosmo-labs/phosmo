// Tests for swipe-close.tsx in a browser with layout and scrolling: delete
// this file with it. Safari draws the page under its bottom toolbar, and
// ui-sdk closes a sheet only past that strip too. Chrome has no such toolbar,
// so the test hides a strip of the page itself.
//
// An iPhone is still needed for Safari's own glide after the finger lifts and
// for catching the sheet during it: the steps are in swipe-close.tsx.

import { afterEach, expect, test } from "vite-plus/test";

import { closed, drag, finger, openSheet, poll, showOnly, wait } from "./browser-testing";

afterEach(() => showOnly(innerHeight));

test.each(["Dialog", "Drawer"] as const)("%s let go out of sight closes", async (name) => {
  const { sheet, grip, rest } = await openSheet(name);
  await showOnly(rest + 70);
  // Into the hidden strip, but less than halfway to closed: on its own it
  // would come back up from there.
  await drag(grip, { by: 120 });
  await wait(100);
  const { top } = sheet.getBoundingClientRect();
  expect(top).toBeGreaterThan(rest + 70);
  expect(top).toBeLessThan(innerHeight);
  // Still under the finger, it stays open.
  expect(sheet).toHaveAttribute("data-open");
  await finger.up();
  await poll(() => sheet.hasAttribute("data-open")).toBe(false);
  await closed();
});
