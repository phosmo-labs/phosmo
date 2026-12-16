import { fireEvent, render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, describe, expect, test, vi } from "vite-plus/test";

import { Lane } from "./lane";

// jsdom lays nothing out: each test gives the list its sizes, then scrolls.
function lane() {
  render(() => (
    <Lane title="Launching soon" note="5" fit={3} count={5}>
      <li>Tidepool</li>
    </Lane>
  ));
  flush();
  const list = screen.getByRole("list");
  const sizes = { scrollLeft: 0, clientWidth: 400, scrollWidth: 1000 };
  for (const key of Object.keys(sizes) as (keyof typeof sizes)[]) {
    Object.defineProperty(list, key, { configurable: true, get: () => sizes[key] });
  }
  const scrollTo = (left: number) => {
    sizes.scrollLeft = left;
    fireEvent.scroll(list);
    flush();
  };
  return { list, scrollTo };
}

describe("<Lane />", () => {
  afterEach(() => vi.unstubAllGlobals());

  test("a heading with its note; no arrows when every card fits", () => {
    lane();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Launching soon5");
    // Measured at 0 by 0: everything fits.
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
  });

  test("arrows turn off at their end and stay focusable", () => {
    const { scrollTo } = lane();
    scrollTo(0);
    const previous = screen.getByRole("button", { name: "Previous" });
    const next = screen.getByRole("button", { name: "Next" });
    expect(previous).toHaveAttribute("aria-disabled", "true");
    expect(next).not.toHaveAttribute("aria-disabled");
    scrollTo(600);
    expect(previous).not.toHaveAttribute("aria-disabled");
    expect(next).toHaveAttribute("aria-disabled", "true");
    expect(next).not.toBeDisabled();
  });

  test("an arrow scrolls a page, at once under reduced motion", () => {
    const { list, scrollTo } = lane();
    scrollTo(0);
    const scrollBy = vi.fn();
    list.scrollBy = scrollBy;
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(scrollBy).toHaveBeenLastCalledWith({ left: 400, behavior: "smooth" });
    scrollTo(400);
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: true, media: query }));
    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    expect(scrollBy).toHaveBeenLastCalledWith({ left: -400, behavior: "instant" });
  });
});
