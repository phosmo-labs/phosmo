// Tests for snap-back.ts on a real scroll track: delete this file with it.
// Chrome snaps a stretched sheet back by itself and iOS Safari doesn't, so
// the test turns Chrome's snapping off as the finger lifts. That leaves the
// sheet where Safari leaves it, at the end of ui-sdk's stretch room.
//
// An iPhone is still needed for the bounce itself, which Chrome doesn't have,
// and to see whether ui-sdk still needs this: the steps are in snap-back.ts.

import { expect, test } from "vite-plus/test";

import { drag, finger, openSheet, overlay, poll, wait } from "./browser-testing";

async function pullUp(name: "Dialog" | "Drawer") {
  const { sheet, grip, rest } = await openSheet(name);
  const above = () => Math.round(rest - sheet.getBoundingClientRect().top);
  await drag(grip, { by: -120 });
  await wait(50);
  expect(above()).toBe(24);
  return { sheet, above };
}

function snapTrack(sheet: HTMLElement) {
  let track = sheet.parentElement!;
  while (getComputedStyle(track).scrollSnapType === "none") track = track.parentElement!;
  return track;
}

test.each(["Dialog", "Drawer"] as const)(
  "%s left stretched after a pull up scrolls back to where it opened",
  async (name) => {
    const { sheet, above } = await pullUp(name);
    const track = snapTrack(sheet);
    await finger.up();
    track.style.scrollSnapType = "none";
    await poll(above).toBe(0);
    expect(overlay()).toBe(sheet);
  },
);

test("it doesn't get in the way of Chrome's own snap back", async () => {
  const { above } = await pullUp("Drawer");
  await finger.up();
  await poll(above).toBe(0);
  await wait(300);
  expect(above()).toBe(0);
});
