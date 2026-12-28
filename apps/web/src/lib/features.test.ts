import { describe, expect, it } from "vite-plus/test";

import { auctions, otherLaneSearch, showsAuctions } from "./features";

// Tests run as development, where `?lane=` overrides the auctions flag.

describe("showsAuctions", () => {
  it("follows the flag without a lane in the URL", () => {
    expect(showsAuctions("")).toBe(auctions);
    expect(showsAuctions("?q=moss")).toBe(auctions);
  });

  it("lets ?lane= pick either lane in development", () => {
    expect(showsAuctions("?lane=top")).toBe(false);
    expect(showsAuctions("?lane=auctions")).toBe(true);
    expect(showsAuctions("?lane=other")).toBe(auctions);
  });
});

describe("otherLaneSearch", () => {
  it("links to the lane not shown", () => {
    expect(otherLaneSearch("?lane=auctions")).toBe("?lane=top");
    expect(otherLaneSearch("?lane=top")).toBe("?lane=auctions");
  });
});
