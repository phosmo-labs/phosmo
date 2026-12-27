import { render, screen } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, describe, expect, test, vi } from "vite-plus/test";

import { launchHref } from "~/lib/token";

import { DiscoverHero } from "./discover-hero";

describe("<DiscoverHero />", () => {
  test("the page's heading and its one way in", () => {
    render(() => <DiscoverHero />);
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(screen.getByText("Monad")).toBeInTheDocument();
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAccessibleName("Launch a token");
    expect(links[0]).toHaveAttribute("href", launchHref);
  });

  describe("its Launch and the header's", () => {
    let report: (entry: Partial<IntersectionObserverEntry>) => void = () => {};

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    function renderWatched() {
      vi.stubGlobal(
        "IntersectionObserver",
        class {
          constructor(callback: (entries: Partial<IntersectionObserverEntry>[]) => void) {
            report = (entry) => callback([entry]);
          }
          observe() {}
          disconnect() {}
        },
      );
      render(() => <DiscoverHero />);
      return screen.getByRole("link", { name: "Launch a token" });
    }

    test("is marked passed once it scrolls up out of view", () => {
      const launch = renderWatched();
      expect(launch).toHaveAttribute("data-hero-launch");
      expect(launch).not.toHaveAttribute("data-passed");

      report({ isIntersecting: false, boundingClientRect: { top: -40 } as DOMRectReadOnly });
      flush();
      expect(launch).toHaveAttribute("data-passed");

      report({ isIntersecting: true, boundingClientRect: { top: 120 } as DOMRectReadOnly });
      flush();
      expect(launch).not.toHaveAttribute("data-passed");
    });

    test("is not passed while still below the screen", () => {
      const launch = renderWatched();
      report({ isIntersecting: false, boundingClientRect: { top: 2000 } as DOMRectReadOnly });
      flush();
      expect(launch).not.toHaveAttribute("data-passed");
    });
  });
});
