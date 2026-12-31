import { describe, expect, test } from "vite-plus/test";

import { nameKeys, type NamedToken, olderToken, sameName } from "./same-name";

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

describe("olderToken", () => {
  let made = 0;
  /** Each one a second younger than the one before it. */
  const token = (name: string, ticker: string): NamedToken => {
    made += 1_000;
    return {
      id: `monad-${name}-${ticker}`,
      chain: "monad",
      address: `${name} ${ticker}`,
      name,
      ticker,
      createdAt: made,
    };
  };

  test("a name and ticker of its own has none", () => {
    const all = [token("Fernling", "FERN"), token("Hoot", "HOOT")];
    expect(olderToken(all[1], all)).toBeUndefined();
  });

  test("the oldest is never told of the later ones; each of those leads to the oldest", () => {
    const [first, second, third] = [
      token("Fernling", "FERN"),
      token("FERNLING", "LING"),
      token("Fern Ling", "LING"),
    ];
    const all = [third, first, second];
    expect(olderToken(first, all)).toBeUndefined();
    const older = { chain: "monad", address: first.address, name: "Fernling", shares: "name" };
    expect(olderToken(second, all)).toEqual({ ...older, by: 1_000 });
    // Not to the second, whose ticker it has too: that may be a copy itself.
    expect(olderToken(third, all)).toEqual({ ...older, by: 2_000 });
  });

  test("says whether they share the name, the ticker or both", () => {
    const all = [token("Comet", "CMET"), token("Comet Pals", "CMET"), token("comet", "C0MET")];
    expect(olderToken(all[1], all)).toMatchObject({ name: "Comet", shares: "ticker" });
    expect(olderToken(all[2], all)).toMatchObject({ name: "Comet", shares: "name" });
    const hoots = [token("Hoot", "HOOT"), token("H00t", "HOOT")];
    expect(olderToken(hoots[1], hoots)).toMatchObject({ name: "Hoot", shares: "both" });
  });

  test("a name is never compared with a ticker", () => {
    const all = [token("Hoot", "OWL"), token("Owl", "HOOT")];
    expect(olderToken(all[1], all)).toBeUndefined();
  });

  test("of two from the same moment, exactly one is the older", () => {
    const [a, b] = [token("Hoot", "HOOT"), token("hoot", "OWL")];
    const twins = [a, { ...b, createdAt: a.createdAt }];
    expect(twins.filter((twin) => olderToken(twin, twins))).toHaveLength(1);
  });
});
