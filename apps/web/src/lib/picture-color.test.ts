import { describe, expect, test } from "vite-plus/test";

import { colorFromHue, colorFromPixels, pictureInk, PLACEHOLDER_COLOR } from "./picture-color";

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

  test("a slate stays a slate: how vivid a near-grey gets grows with its own colour", () => {
    /** From 0 for a grey: how far apart its strongest and weakest channel are. */
    const vivid = (hex: string) => {
      const channels = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
      return Math.max(...channels) - Math.min(...channels);
    };
    const inks = ["#8a94a3", PLACEHOLDER_COLOR, "#6f9be0"].map((hex) =>
      vivid(pictureInk(hex).light),
    );
    expect(inks[0]).toBeLessThan(40);
    expect(inks[1]).toBeGreaterThan(inks[0]);
    expect(inks[1]).toBeLessThan(90);
    expect(inks[2]).toBeGreaterThan(inks[1]);
  });
});

describe("colorFromHue", () => {
  test("a light, moderate colour at that hue, inside sRGB", () => {
    expect(colorFromHue(300)).toMatch(/^#[\da-f]{6}$/);
    expect(colorFromHue(300)).not.toBe(colorFromHue(140));
    expect(colorFromHue(0)).toBe(colorFromHue(360));
  });
});

describe("colorFromPixels", () => {
  /** That many pixels of each colour, as a canvas would give them. */
  const pixels = (...parts: [count: number, hex: string, alpha?: number][]) =>
    parts.flatMap(([count, hex, alpha = 255]) =>
      Array.from({ length: count }, () => [
        ...[1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)),
        alpha,
      ]).flat(),
    );

  test("takes the vivid subject, not the dull background around it", () => {
    expect(colorFromPixels(pixels([700, "#20242b"], [300, "#8b6fe0"]))).toMatch(/^#8.6.d/);
  });

  test("keeps to a lightness that shows in both themes", () => {
    expect(colorFromPixels(pixels([10, "#000060"]))).toBe(colorFromPixels(pixels([20, "#000060"])));
    expect(colorFromPixels(pixels([10, "#ffffff"]))).toBe("#cecece");
    expect(colorFromPixels(pixels([10, "#000000"]))).toBe("#808080");
  });

  test("ignores what is see-through", () => {
    const color = colorFromPixels(pixels([500, "#ff0000", 0], [10, "#2fbf71"]));
    expect(color).toMatch(/^#[23]/);
  });

  test("has an answer for an empty picture", () => {
    expect(colorFromPixels([])).toMatch(/^#[\da-f]{6}$/);
  });
});
