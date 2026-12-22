// Test setup for the browser projects: jest-dom matchers, ui-sdk's strict
// mode, the app's styles and cleanup between tests. No stubs: these tests are
// here for what the real browser does.

import "@testing-library/jest-dom/vitest";
import { cleanup } from "@solidjs/testing-library";
import { afterEach } from "vite-plus/test";

import "~/styles/app.css";

// Declared in vitest-setup.ts.
globalThis.__UI_SDK_STRICT__ = true;

afterEach(() => {
  cleanup();
  window.scrollTo(0, 0);
});
