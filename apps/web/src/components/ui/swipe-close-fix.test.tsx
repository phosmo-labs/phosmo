// Tests for the workaround in swipe-close-fix.tsx (vercel-labs/ui#2005):
// delete this file with it. jsdom has no layout, so a fake
// IntersectionObserver reports whether the sheet is on the screen.

import { render } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";

import { swipeCloseFix, swipeCloseRef } from "./swipe-close-fix";

let report: (onScreen: boolean) => void;

class FakeObserver {
  constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
    report = (onScreen) => callback([{ isIntersecting: onScreen }]);
  }
  observe() {}
  disconnect() {}
}

beforeEach(() => vi.stubGlobal("IntersectionObserver", FakeObserver));
afterEach(() => vi.unstubAllGlobals());

function Sheet(props: { driver: string }) {
  const ref = swipeCloseRef();
  return (
    <div ref={ref} data-open="" data-driver={props.driver}>
      Sheet
    </div>
  );
}

function setup(options: { driver?: string; dismissible?: boolean; controller?: boolean } = {}) {
  const own = { close: vi.fn(() => true) };
  const given = { close: vi.fn(() => true) };
  const Fix = swipeCloseFix(() => own);
  render(() => (
    <Fix controller={options.controller ? given : undefined} dismissible={options.dismissible}>
      {() => <Sheet driver={options.driver ?? "scroll-snap"} />}
    </Fix>
  ));
  flush();
  return { own, given };
}

const touch = (type: "touchstart" | "touchend") => window.dispatchEvent(new Event(type));

describe("swipe-close fix", () => {
  test("closes a sheet with the swipe reason once it leaves the screen", () => {
    const { own } = setup();
    report(true);
    expect(own.close).not.toHaveBeenCalled();
    report(false);
    expect(own.close).toHaveBeenCalledExactlyOnceWith({ reason: "swipe" });
  });

  test("leaves a sheet rising from below as it opens", () => {
    const { own } = setup();
    report(false);
    report(true);
    expect(own.close).not.toHaveBeenCalled();
  });

  test("waits for the finger to lift", () => {
    const { own } = setup();
    report(true);
    touch("touchstart");
    report(false);
    expect(own.close).not.toHaveBeenCalled();
    touch("touchend");
    expect(own.close).toHaveBeenCalledOnce();
  });

  test("leaves a sheet that can't be dismissed", () => {
    const { own } = setup({ dismissible: false });
    report(true);
    report(false);
    expect(own.close).not.toHaveBeenCalled();
  });

  test("leaves the pointer driver alone", () => {
    const { own } = setup({ driver: "pointer" });
    report(true);
    report(false);
    expect(own.close).not.toHaveBeenCalled();
  });

  test("closes through the caller's controller when there is one", () => {
    const { own, given } = setup({ controller: true });
    report(true);
    report(false);
    expect(given.close).toHaveBeenCalledOnce();
    expect(own.close).not.toHaveBeenCalled();
  });
});
