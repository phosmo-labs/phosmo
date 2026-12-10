import { describe, expect, test } from "vite-plus/test";

import { seedInk } from "./seed-color";

describe("seedInk", () => {
  test("dark keeps the logo colour; light darkens it and keeps its hue", () => {
    expect(seedInk("#ffa921")).toEqual({ dark: "#ffa921", light: "#986100" });
    expect(seedInk("#37e2da")).toEqual({ dark: "#37e2da", light: "#00807b" });
    expect(seedInk("#fc3f79")).toEqual({ dark: "#fc3f79", light: "#be2f5b" });
  });

  test("a pale colour gets enough chroma to read on light metal", () => {
    expect(seedInk("#d3b4f9").light).toBe("#8353b4");
  });

  test("a grey stays grey", () => {
    expect(seedInk("#888888").light).toBe("#6f6f6f");
    expect(seedInk("#ffffff").light).toBe("#6f6f6f");
  });
});
