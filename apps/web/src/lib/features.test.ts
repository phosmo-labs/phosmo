import { describe, expect, it } from "vite-plus/test";

import { countdowns, otherLaneSearch, showsCountdowns } from "./features";

// Tests run as development, where `?lane=` overrides the countdowns flag.

describe("showsCountdowns", () => {
  it("follows the flag without a lane in the URL", () => {
    expect(showsCountdowns("")).toBe(countdowns);
    expect(showsCountdowns("?q=moss")).toBe(countdowns);
  });

  it("lets ?lane= pick either lane in development", () => {
    expect(showsCountdowns("?lane=top")).toBe(false);
    expect(showsCountdowns("?lane=soon")).toBe(true);
    expect(showsCountdowns("?lane=other")).toBe(countdowns);
  });
});

describe("otherLaneSearch", () => {
  it("links to the lane not shown", () => {
    expect(otherLaneSearch("?lane=soon")).toBe("?lane=top");
    expect(otherLaneSearch("?lane=top")).toBe("?lane=soon");
  });
});
