// The browser tests every overlay shares. Each component's own
// *.browser.test.tsx runs them, so Vitest can spread them over several pages.

import { describe, expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser/context";

import {
  button,
  closed,
  drag,
  finger,
  openSheet,
  openWithKeyboard,
  overlay,
  poll,
  press,
  settled,
  swipe,
  tap,
  wait,
  wheel,
  type OverlayName,
} from "./browser-testing";

/** Any overlay, with a mouse and a keyboard. */
export function overlaySuite(name: OverlayName) {
  test("takes focus as it opens; Escape closes it and gives focus back", async () => {
    await openWithKeyboard(name);
    await userEvent.keyboard("{Escape}");
    await closed();
    expect(button("Open")).toHaveFocus();
  });

  test("a press inside, on nothing, leaves it open", async () => {
    const { popup } = await openWithKeyboard(name);
    await settled(popup);
    const box = popup.getBoundingClientRect();
    await press({ x: box.right - 3, y: box.top + box.height / 2 });
    await settled(popup);
    expect(overlay()).toBe(popup);
  });
}

/** An overlay that takes over the page: Dialog, Alert Dialog, Drawer. */
export function modalSuite(name: OverlayName) {
  test("Tab and Shift+Tab stay inside", async () => {
    await openWithKeyboard(name);
    await userEvent.keyboard("{Tab}");
    expect(button("Last")).toHaveFocus();
    await userEvent.keyboard("{Tab}");
    expect(button("First")).toHaveFocus();
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    expect(button("Last")).toHaveFocus();
  });

  test("the page doesn't scroll until it closes", async () => {
    const { behind, popup } = await openWithKeyboard(name);
    // ui-sdk locks the page a frame after it moves the focus, before the overlay shows.
    await settled(popup);
    await wheel(behind, 200);
    expect(window.scrollY).toBe(0);
    await userEvent.keyboard("{Escape}");
    await closed();
    await wheel(behind, 200);
    await poll(() => window.scrollY).toBe(200);
  });
}

/** A modal that a press beside it closes: Dialog, Drawer. An Alert Dialog wants an answer. */
export function outsidePressSuite(name: OverlayName) {
  test("an outside press closes it and never reaches the page", async () => {
    const { behind, onBehind } = await openWithKeyboard(name);
    await press(behind);
    await closed();
    expect(onBehind).not.toHaveBeenCalled();
    expect(button("Open")).toHaveFocus();
    await press(behind);
    expect(onBehind).toHaveBeenCalledOnce();
  });
}

/** An overlay shown as a bottom sheet, under a finger. */
export function sheetSuite(name: OverlayName) {
  describe("as a sheet", () => {
    test("rests just off the bottom edge, moved by the browser's own scrolling", async () => {
      const { sheet } = await openSheet(name);
      expect(sheet).toHaveAttribute("data-driver", "scroll-snap");
      const gap = innerHeight - sheet.getBoundingClientRect().bottom;
      expect(Math.round(gap)).toBe(8); // --sheet-gap
    });

    test("a swipe down closes it and gives focus back", async () => {
      const onOpenChange = vi.fn();
      const { grip } = await openSheet(name, { onOpenChange });
      await swipe(grip, { by: 180 });
      await closed();
      expect(onOpenChange).toHaveBeenLastCalledWith(
        false,
        expect.objectContaining({ reason: "swipe" }),
      );
      expect(button("Open")).toHaveFocus();
    });

    test("let go after a short drag, it settles back open", async () => {
      const { sheet, grip, rest } = await openSheet(name);
      await drag(grip, { by: 30, hold: 100 }); // paused, so it isn't thrown
      await poll(() => sheet.getBoundingClientRect().top).toBeGreaterThan(rest + 10);
      await finger.up();
      await poll(() => Math.round(sheet.getBoundingClientRect().top - rest)).toBe(0);
      expect(overlay()).toBe(sheet);
    });

    test("not dismissible, the same swipe leaves it where it is", async () => {
      const { sheet, grip, rest } = await openSheet(name, { dismissible: false });
      await swipe(grip, { by: 180 });
      await settled(sheet);
      expect(Math.round(sheet.getBoundingClientRect().top - rest)).toBe(0);
      expect(overlay()).toBe(sheet);
    });

    test("a tap outside closes it and never reaches the page", async () => {
      const { behind, onBehind } = await openSheet(name);
      await tap(behind);
      await closed();
      expect(onBehind).not.toHaveBeenCalled();
      await tap(behind);
      await poll(() => onBehind.mock.calls.length).toBe(1);
    });

    test("a swipe on the page behind doesn't scroll it until the sheet closes", async () => {
      const { behind } = await openSheet(name);
      const page = { x: behind.x, y: behind.y + 300 };
      await swipe(page, { by: -200, hold: 50 });
      await wait(100);
      expect(window.scrollY).toBe(0);
      await tap(behind);
      await closed();
      await swipe(page, { by: -200, hold: 50 });
      await poll(() => window.scrollY).toBeGreaterThan(100);
    });
  });
}
