import { describe, expect, test } from "vite-plus/test";

import { nameKeys, type NamedToken, sameName, similarToken } from "./same-name";

describe("sameName", () => {
  test.each([
    ["case", "Fernling", "FERNLING"],
    ["spaces", "Fernling", " Fern  Ling "],
    ["punctuation", "Fernling", "Fern-Ling!"],
    ["an emoji beside it", "Fernling", "Fernling 🌿"],
    ["a trademark sign", "Fernling", "Fernling™"],
    ["accents", "Fernling", "Férnlíng"],
    ["a stroke through a letter", "Moss", "Møss"],
    ["characters that show nothing", "Fernling", "Fern\u200bling\ufe0f"],
    ["wide letters", "Fernling", "Ｆｅｒｎｌｉｎｇ"],
    ["styled letters", "Fernling", "𝓕𝓮𝓻𝓷𝓵𝓲𝓷𝓰"],
    ["small capitals", "Fernling", "ꜰᴇʀɴʟɪɴɢ"],
    ["Cyrillic letters", "Hoot", "Нооt"],
    ["Greek letters", "Hoot", "Ηοοτ"],
    ["zeros", "Hoot", "H00t"],
    ["a capital I for an l", "Fernling", "FernIing"],
    ["an l for a capital I", "Inkwell", "lnkwell"],
    ["both at once", "Inkwell", "lnkweII"],
    ["a 1 for an l", "Fernling", "Fern1ing"],
    ["a 1 for a capital I", "PIPE", "P1PE"],
    ["a word that starts with a capital I", "ShibaInu", "Shiba inu"],
    ["a dollar sign for an s", "Moss Cash", "Mo$s Cash"],
    ["a dollar sign before it", "Fernling", "$Fernling"],
    ["a coin's own sign", "Tidbit", "Tid₿i₮"],
    ["other scripts", "きのこ", "き の こ"],
    ["emoji alone", "🐸", "🐸 "],
  ])("the same but for %s", (_what, a, b) => {
    expect(sameName(a, b)).toBe(true);
    expect(sameName(b, a)).toBe(true);
  });

  test.each([
    ["another letter", "Fernling", "Fernlings"],
    ["an i for an l in capitals", "MAIL", "MALL"],
    ["an i for an l in small letters", "Bali", "Ball"],
    ["rn for an m", "Burn", "Bum"],
    ["another number", "Moon 1", "Moon 2"],
    ["a vowel sign", "कि", "कु"],
    ["a voiced sound", "か", "が"],
    ["another emoji", "🐸", "🦉"],
    ["nothing at all", "", ""],
    ["nothing to see", "\u200b", "\u200b"],
  ])("not the same: %s", (_what, a, b) => {
    expect(sameName(a, b)).toBe(false);
    expect(sameName(b, a)).toBe(false);
  });

  test("a letter with thousands of accents takes no time", () => {
    const start = performance.now();
    expect(nameKeys(`a${"\u0301".repeat(100_000)}`).spelled).toBe("a");
    // It took several seconds when each accent looked back over those before it.
    expect(performance.now() - start).toBeLessThan(1000);
  });

  test("the keys are plain text the indexer can store and look up", () => {
    expect(nameKeys("Fern-Ling")).toEqual({ spelled: "fernling", drawn: "fernling" });
    expect(nameKeys("FernIing 2.0")).toEqual({ spelled: "ferniing2o", drawn: "fern1ing2o" });
  });
});

describe("similarToken", () => {
  let made = 0;
  /** Each one a second younger than the one before it. */
  const token = (name: string, marketCap: number): NamedToken => {
    made += 1_000;
    const address = `${name} ${made}`;
    return { id: address, chain: "monad", address, name, createdAt: made, marketCap };
  };
  const linked = ({ chain, address, name }: NamedToken) => ({ chain, address, name });

  test("a later, much smaller token of the same name has one; the first has none", () => {
    const [first, later, unrelated] = [
      token("Fernling", 200),
      token("FERNLING", 4),
      token("Hoot", 4),
    ];
    const all = [later, unrelated, first];
    expect(similarToken(later, all)).toEqual(linked(first));
    expect(similarToken(first, all)).toBeUndefined();
    expect(similarToken(unrelated, all)).toBeUndefined();
  });

  test("a copy that outgrows the original doesn't mark it", () => {
    const [original, copy] = [token("Fernling", 4), token("FERNLING", 200)];
    expect(similarToken(original, [original, copy])).toBeUndefined();
  });

  test("a name grabbed early marks no later token, until it is twice as large", () => {
    const grabbed = token("Fernling", 4);
    const at = (marketCap: number) => {
      const later = token("Fernling", marketCap);
      return similarToken(later, [grabbed, later]);
    };
    expect(at(200)).toBeUndefined();
    // Two of the same size: a coincidence, as far as anyone can tell.
    expect(at(4)).toBeUndefined();
    expect(at(2.1)).toBeUndefined();
    expect(at(2)).toEqual(linked(grabbed));
  });

  test("of several it is the largest: neither a grabbed name nor another copy", () => {
    const [grabbed, original, copy, later] = [
      token("Fernling", 10),
      token("Fernling", 200),
      token("Fern Ling", 12),
      token("FERNLING", 4),
    ];
    expect(similarToken(later, [grabbed, original, copy, later])).toEqual(linked(original));
  });
});
