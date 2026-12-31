import { describe, expect, test } from "vite-plus/test";

import { nameKeys, type NamedToken, sameName, sharedNames } from "./same-name";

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

  test("the keys are plain text the indexer can store and look up", () => {
    expect(nameKeys("Fern-Ling")).toEqual({ spelled: "fernling", drawn: "fernling" });
    expect(nameKeys("FernIing 2.0")).toEqual({ spelled: "ferniing2o", drawn: "fern1ing2o" });
  });
});

describe("sharedNames", () => {
  let made = 0;
  /** Each one younger than the one before it. */
  const token = (name: string, ticker: string): NamedToken => {
    made += 1;
    return {
      id: `monad-${name}-${ticker}`,
      chain: "monad",
      address: `${name} ${ticker}`,
      name,
      ticker,
      createdAt: made,
    };
  };
  const at = ({ chain, address }: NamedToken) => expect.objectContaining({ chain, address });

  test("a name and ticker of its own says nothing", () => {
    const all = [token("Fernling", "FERN"), token("Hoot", "HOOT")];
    expect(sharedNames(all[0], all)).toEqual([]);
  });

  test("the oldest, one in the middle and the latest, in whatever order they come", () => {
    const [first, second, third] = [
      token("Fernling", "FERN"),
      token("FERNLING", "LING"),
      token("Fern Ling", "MOSS"),
    ];
    const all = [third, first, second];
    const fact = { by: "name", total: 3, oldest: at(first) };
    expect(sharedNames(first, all)).toEqual([{ ...fact, older: 0 }]);
    expect(sharedNames(second, all)).toEqual([{ ...fact, older: 1 }]);
    expect(sharedNames(third, all)).toEqual([{ ...fact, older: 2 }]);
  });

  test("a ticker counts apart from the name", () => {
    const all = [token("Comet", "CMET"), token("Comet Pals", "CMET")];
    expect(sharedNames(all[0], all)).toMatchObject([{ by: "ticker", older: 0, total: 2 }]);
    expect(sharedNames(all[1], all)).toMatchObject([{ by: "ticker", older: 1, total: 2 }]);
  });

  test("a name is never compared with a ticker", () => {
    const all = [token("Hoot", "OWL"), token("Owl", "HOOT")];
    expect(sharedNames(all[1], all)).toEqual([]);
  });

  test("the same tokens share both: one fact", () => {
    const all = [token("Hoot", "HOOT"), token("H00t", "HOOT")];
    expect(sharedNames(all[0], all)).toMatchObject([{ by: "both", older: 0, total: 2 }]);
    expect(sharedNames(all[1], all)).toMatchObject([{ by: "both", older: 1, total: 2 }]);
  });

  test("the ticker adds nothing when the name already speaks of its tokens", () => {
    const all = [token("Fernling", "FERN"), token("Fern Ling", "LING"), token("FERNLING", "FERN")];
    expect(sharedNames(all[0], all)).toMatchObject([{ by: "name", older: 0, total: 3 }]);
    expect(sharedNames(all[2], all)).toMatchObject([{ by: "name", older: 2, total: 3 }]);
  });

  test("other tokens have the ticker: two facts, the one about older tokens first", () => {
    const [comet, glow, copy, late] = [
      token("Comet", "CMET"),
      token("Glowworm", "GLOW"),
      token("Glow Worm", "CMET"),
      token("Glowworm", "WORM"),
    ];
    expect(sharedNames(copy, [comet, glow, copy, late])).toMatchObject([
      { by: "name", older: 1, oldest: at(glow) },
      { by: "ticker", older: 1, oldest: at(comet) },
    ]);
    // The oldest of its name, with an older token on its ticker.
    expect(sharedNames(copy, [comet, copy, late])).toMatchObject([
      { by: "ticker", older: 1 },
      { by: "name", older: 0, total: 2 },
    ]);
  });

  test("two from the same moment have an order, the same for both", () => {
    const [a, b] = [token("Hoot", "HOOT"), { ...token("hoot", "OWL"), createdAt: made }];
    const twin = { ...a, id: "monad-0", createdAt: b.createdAt };
    const older = [twin, b].map((one) => sharedNames(one, [b, twin])[0].older);
    expect(new Set(older)).toEqual(new Set([0, 1]));
  });
});
