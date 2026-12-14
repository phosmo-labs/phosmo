import { describe, expect, test } from "vite-plus/test";

import { colorFromHue, pictureInk } from "./picture-color";

describe("pictureInk", () => {
  test("dark keeps the picture colour; light darkens it and keeps its hue", () => {
    expect(pictureInk("#ffa921")).toEqual({ dark: "#ffa921", light: "#986100" });
    expect(pictureInk("#37e2da")).toEqual({ dark: "#37e2da", light: "#00807b" });
    expect(pictureInk("#fc3f79")).toEqual({ dark: "#fc3f79", light: "#be2f5b" });
  });

  test("a pale colour gets enough chroma to read on light metal", () => {
    expect(pictureInk("#d3b4f9").light).toBe("#8353b4");
  });

  test("a grey stays grey", () => {
    expect(pictureInk("#888888").light).toBe("#6f6f6f");
    expect(pictureInk("#ffffff").light).toBe("#6f6f6f");
  });
});

describe("colorFromHue", () => {
  test("a light, moderate colour at that hue, inside sRGB", () => {
    expect(colorFromHue(300)).toMatch(/^#[\da-f]{6}$/);
    expect(colorFromHue(300)).not.toBe(colorFromHue(140));
    expect(colorFromHue(0)).toBe(colorFromHue(360));
  });
});
