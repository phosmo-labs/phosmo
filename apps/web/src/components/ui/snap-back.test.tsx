// Tests for snap-back.ts (a ui-sdk workaround, see its header): delete this
// file with it. jsdom has no layout, so the track's snap points and scroll
// position are stubbed.

import { render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, describe, expect, test, vi } from "vite-plus/test";

import { snapBackRef } from "./snap-back";

afterEach(() => {
  vi.restoreAllMocks();
  delete document.documentElement.dataset.motion;
});

function Sheet(props: { driver: string; open: boolean }) {
  const ref = snapBackRef();
  return (
    <div data-testid="track" style={{ "scroll-snap-type": "y mandatory" }}>
      <div ref={ref} data-open={props.open ? "" : undefined} data-driver={props.driver}>
        Sheet
      </div>
      <div data-snap="0" style={{ "scroll-snap-align": "start" }} />
      <div data-snap="411" style={{ "scroll-snap-align": "start" }} />
      <div data-snap="none" />
    </div>
  );
}

function setup(options: { scrollTop: number; driver?: string; open?: boolean }) {
  render(() => <Sheet driver={options.driver ?? "scroll-snap"} open={options.open ?? true} />);
  flush();
  const track = screen.getByTestId("track");
  track.scrollTop = options.scrollTop;
  // A marker's top on the screen is its snap position less the scroll.
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const at = Number((this as HTMLElement).dataset.snap);
    return DOMRect.fromRect({ y: Number.isNaN(at) ? 0 : at - track.scrollTop });
  });
  const scrollTo = vi.fn();
  track.scrollTo = scrollTo as typeof track.scrollTo;
  return { track, scrollTo };
}

const touch = (type: "touchstart" | "touchend") => window.dispatchEvent(new TouchEvent(type));
const scrollEnd = (track: HTMLElement) => track.dispatchEvent(new Event("scrollend"));

describe("snap-back fix", () => {
  test("brings a sheet pulled past its largest snap point back once the scroll ends", () => {
    const { track, scrollTo } = setup({ scrollTop: 435 });
    touch("touchstart");
    touch("touchend");
    expect(scrollTo).not.toHaveBeenCalled();
    scrollEnd(track);
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 411, behavior: "smooth" });
  });

  test("leaves a scroll no finger let go of", () => {
    const { track, scrollTo } = setup({ scrollTop: 435 });
    scrollEnd(track);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  test("leaves a sheet resting on a snap point", () => {
    const { track, scrollTo } = setup({ scrollTop: 411 });
    touch("touchend");
    scrollEnd(track);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  test("leaves it to a finger that touches down again", () => {
    const { track, scrollTo } = setup({ scrollTop: 435 });
    touch("touchend");
    touch("touchstart");
    scrollEnd(track);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  test("jumps with reduced motion", () => {
    document.documentElement.dataset.motion = "reduced";
    const { track, scrollTo } = setup({ scrollTop: 435 });
    touch("touchend");
    scrollEnd(track);
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 411, behavior: "instant" });
  });

  test.each([{ driver: "pointer" }, { open: false }])("leaves %o alone", (options) => {
    const { track, scrollTo } = setup({ scrollTop: 435, ...options });
    touch("touchend");
    scrollEnd(track);
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
