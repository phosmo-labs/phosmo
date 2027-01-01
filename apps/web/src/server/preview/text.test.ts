import { describe, expect, it } from "vite-plus/test";

import { drawable, firstLetter, textWidth } from "./text";

describe("drawable", () => {
  it.each([
    ["Fernling", "Fernling"],
    ["  two \n\t lines\u2028more  ", "two lines more"],
    ["月光フクロウ 🦉", "月光フクロウ 🦉"],
    ["قمر الصحراء", "قمر الصحراء"],
    // "e" and its accent, as one character.
    ["Cafe\u0301", "Caf\u00e9"],
    // A joined family, a flag and a red heart stay whole.
    ["👨‍👩‍👧🇨🇭❤️", "👨‍👩‍👧🇨🇭❤️"],
  ])("keeps what %j says", (text, drawn) => {
    expect(drawable(text, 48)).toBe(drawn);
  });

  it.each([
    ["turns the text around", "\u202eGNIHSIF\u202c", "GNIHSIF"],
    ["isn't there to see", "US\u200bDC\u2060\ufeff\u00ad", "USDC"],
    ["has no letter in any font", "a\ue000b\u0000c", "a b c"],
    ["is half a character", "moss\ud83e", "moss"],
    ["piles up on a letter", `Z${"\u0351\u036b\u0334".repeat(80)}algo`, "Zalgo"],
  ])("drops what %s", (_, text, drawn) => {
    expect(drawable(text, 48)).toBe(drawn);
  });

  it("keeps no more marks than a script stacks", () => {
    expect(drawable(`ก${"\u0e49".repeat(50)}า`, 48)).toBe(`ก${"\u0e49".repeat(4)}า`);
  });

  it("is empty when nothing can be drawn", () => {
    expect(drawable("\u200b\u202e \u0000", 48)).toBe("");
  });

  it("cuts by the characters a reader counts", () => {
    expect(drawable("👨‍👩‍👧".repeat(5), 3)).toBe("👨‍👩‍👧👨‍👩‍👧…");
    expect(drawable("The long name", 5)).toBe("The…");
    expect(drawable("Exact", 5)).toBe("Exact");
  });

  it("takes no longer for a text of any length", () => {
    const start = performance.now();
    for (const piece of ["a", "\u0301", "\u200d", " ", "👨‍👩‍👧", "\ud83e"]) {
      expect(drawable(piece.repeat(2_000_000), 48).length).toBeLessThan(600);
    }
    expect(performance.now() - start).toBeLessThan(500);
  });
});

describe("firstLetter and textWidth", () => {
  it("count a joined emoji as one", () => {
    expect(firstLetter("👨‍👩‍👧 family")).toBe("👨‍👩‍👧");
    expect(firstLetter("")).toBe("");
    expect(textWidth("👨‍👩‍👧")).toBe(2);
  });

  it("count a Chinese character as two Latin letters", () => {
    expect(textWidth("月光 ab")).toBe(7);
  });
});
