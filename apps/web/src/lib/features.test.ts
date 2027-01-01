import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { auctions, otherLaneSearch, saveLane, showsAuctions } from "./features";

// Tests run as development, where `?lane=` overrides the auctions flag and a
// cookie keeps it. Files share one document: each test leaves no cookie.

afterEach(() => {
  saveLane("?lane=");
  vi.unstubAllEnvs();
});

describe("showsAuctions", () => {
  it("follows the flag without a lane in the URL", () => {
    expect(showsAuctions("")).toBe(auctions);
    expect(showsAuctions("?q=moss")).toBe(auctions);
  });

  it("lets ?lane= turn them on or off in development", () => {
    expect(showsAuctions("?lane=top")).toBe(false);
    expect(showsAuctions("?lane=auctions")).toBe(true);
    expect(showsAuctions("?lane=other")).toBe(auctions);
  });

  it.each([
    ["false", false],
    ["true", true],
  ])("VITE_FEATURE_AUCTIONS=%s decides when nothing overrides it", async (_, flag) => {
    vi.resetModules();
    vi.doMock("virtual:solid-env/client", () => ({ env: { VITE_FEATURE_AUCTIONS: flag } }));
    const built = await import("./features");
    vi.doUnmock("virtual:solid-env/client");
    vi.resetModules();
    expect(built.auctions).toBe(flag);
    expect(built.showsAuctions("")).toBe(flag);
  });
});

describe("saveLane", () => {
  it("keeps the lane for pages whose URL doesn't name one", () => {
    saveLane("?lane=top");
    expect(showsAuctions("")).toBe(false);
    saveLane("?q=moss");
    expect(showsAuctions("?q=moss")).toBe(false);
    saveLane("?lane=auctions");
    expect(showsAuctions("")).toBe(true);
  });

  it("gives way to the URL's own lane", () => {
    saveLane("?lane=top");
    expect(showsAuctions("?lane=auctions")).toBe(true);
    expect(showsAuctions("?lane=flag")).toBe(auctions);
  });

  it("forgets it for any other value, back to the flag", () => {
    saveLane("?lane=top");
    saveLane("?lane=flag");
    expect(document.cookie).not.toContain("dev-lane");
    expect(showsAuctions("")).toBe(auctions);
  });
});

describe("a production build", () => {
  it("ignores the URL and the cookie, and saves none", () => {
    saveLane("?lane=top");
    vi.stubEnv("DEV", false);
    expect(showsAuctions("?lane=top")).toBe(auctions);
    expect(showsAuctions("?lane=auctions")).toBe(auctions);
    expect(showsAuctions("")).toBe(auctions);
    saveLane("?lane=auctions");
    expect(document.cookie).toContain("dev-lane=top");
  });
});

describe("otherLaneSearch", () => {
  it("links to the lane not shown", () => {
    expect(otherLaneSearch("?lane=auctions")).toBe("?lane=top");
    expect(otherLaneSearch("?lane=top")).toBe("?lane=auctions");
  });

  it("knows the lane an earlier page saved", () => {
    saveLane("?lane=top");
    expect(otherLaneSearch("")).toBe("?lane=auctions");
  });
});
