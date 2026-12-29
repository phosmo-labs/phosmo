import { describe, expect, test, vi } from "vite-plus/test";

import { modalSuite, outsidePressSuite, overlaySuite } from "./browser-suites";
import {
  button,
  closed,
  mouseDrag,
  openWithKeyboard,
  overlay,
  poll,
  settled,
  type OverlayProps,
} from "./browser-testing";

overlaySuite("Drawer");
modalSuite("Drawer");
outsidePressSuite("Drawer");

describe("dragged with the mouse", () => {
  async function open(props: OverlayProps = {}) {
    const { popup } = await openWithKeyboard("Drawer", props);
    await settled(popup);
    const { x, top, height } = popup.getBoundingClientRect();
    return { popup, top, height, grip: { x: x + 100, y: top + 12 } };
  }

  test("far enough down, it closes", async () => {
    const onOpenChange = vi.fn();
    const { grip, height } = await open({ onOpenChange });
    const letGo = await mouseDrag(grip, { by: height * 0.8 });
    await letGo();
    await closed();
    expect(onOpenChange).toHaveBeenLastCalledWith(
      false,
      expect.objectContaining({ reason: "swipe" }),
    );
    expect(button("Open")).toHaveFocus();
  });

  test("a short way, it springs back", async () => {
    const { popup, top, grip } = await open();
    const letGo = await mouseDrag(grip, { by: 30, hold: 100 });
    await poll(() => popup.getBoundingClientRect().top).toBeGreaterThan(top + 10);
    await letGo();
    await poll(() => Math.round(popup.getBoundingClientRect().top - top)).toBe(0);
    expect(overlay()).toBe(popup);
  });
});
