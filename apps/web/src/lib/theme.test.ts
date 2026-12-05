import { describe, expect, it } from "vite-plus/test";

import { themeCookie, themeFromCookieHeader } from "./theme";

describe("theme cookie", () => {
  it("reads a stored theme", () => {
    expect(themeFromCookieHeader("a=1; theme=dark")).toBe("dark");
    expect(themeFromCookieHeader("theme=light")).toBe("light");
  });

  it("falls back to the system for anything else", () => {
    expect(themeFromCookieHeader(null)).toBeUndefined();
    expect(themeFromCookieHeader("theme=blue")).toBeUndefined();
    expect(themeFromCookieHeader("theme=")).toBeUndefined();
  });

  it("writes a long-lived cookie, and clears it for system", () => {
    expect(themeCookie("dark")).toMatch(/^theme=dark;.*Max-Age=31536000/);
    expect(themeCookie("system")).toMatch(/^theme=;.*Max-Age=0/);
  });
});
