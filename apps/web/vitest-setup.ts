// Test setup for the jsdom (client) project: jest-dom matchers, ui-sdk's
// strict mode, the jsdom gaps ui-sdk needs filled, and cleanup between tests.

import "@testing-library/jest-dom/vitest";
import { cleanup } from "@solidjs/testing-library";
import { afterEach } from "vite-plus/test";

declare global {
  var __UI_SDK_STRICT__: boolean | undefined;
}
globalThis.__UI_SDK_STRICT__ = true;

if (typeof document !== "undefined") {
  // Assigned, not `??=`: jsdom has some of these without the parts that matter
  // (ui-sdk skill, references/testing.md).
  HTMLElement.prototype.showPopover = function () {};
  HTMLElement.prototype.hidePopover = function () {};
  Element.prototype.getAnimations = () => [];
  Element.prototype.scrollIntoView = function () {};
  Element.prototype.checkVisibility = () => true;
  Element.prototype.getClientRects = () => [] as unknown as DOMRectList;
  document.elementFromPoint = () => null;
  document.elementsFromPoint = () => [];
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  // Never reports: a test that needs an entry stubs its own and restores it.
  globalThis.IntersectionObserver ??= class {
    readonly root = null;
    readonly rootMargin = "";
    readonly scrollMargin = "";
    readonly thresholds = [];
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  };
  document.head.append(
    Object.assign(document.createElement("style"), {
      textContent: "[popover] { display: block !important }",
    }),
  );

  // Test files share one document per worker (`isolate: false`), so remove
  // what `cleanup` leaves behind: ui-sdk appends its announcers to <body>, and
  // a later `queryByRole("alert")` would find one.
  afterEach(() => {
    cleanup();
    for (const node of document.querySelectorAll("[data-ui-sdk-announcer]")) node.remove();
  });
}
