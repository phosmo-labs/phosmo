// When two tokens have the same name or the same ticker: the one rule for it,
// which the token page, search and Create share and the indexer takes over.
// It is written out in docs/design/same-names.md; a change goes there too.
//
// This only says that the names are the same. Whether one poses as the other
// is a judgement and not made here.

import type { Token } from "~/lib/token";

/** What a name or ticker is compared by. Two are the same when either key is. */
type NameKeys = {
  /** Its letters and digits alone, in one case and one alphabet: "Fern-Ling" is "fernling". */
  spelled: string;
  /**
   * The same with every plain upright stroke as "1". A capital I, a small l and
   * a 1 look the same in most fonts, but only in that case: "FernIing" passes
   * for "Fernling", while "MAIL" and "MALL" are two words. So this reads the
   * strokes as written, before the case goes.
   */
  drawn: string;
};

/** Pairs two strings of the same length, letter by letter. */
const pairs = (from: string, to: string): [string, string][] => {
  const letters = Array.from(to);
  return Array.from(from, (letter, index) => [letter, letters[index]]);
};

/** Letters that are drawn like a Latin one, or are one with an extra stroke, in lower case. */
const twins = new Map([
  // Cyrillic
  ...pairs("авекмнорстухіјѕһԁԛԝӏзг", "abekmhopctyxijshdqwl3r"),
  // Greek, whose capitals are the closer twins: Η is an H, though η looks like an n
  ...pairs("αβεζηικμνορτυχ", "abezhikmnoptyx"),
  // Small capitals, which "fancy text" is made of
  ...pairs("ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘʀꜱᴛᴜᴠᴡʏᴢ", "abcdefghijklmnoprstuvwyz"),
  ...pairs("ıȷøđłħŧɑɡ", "ijodlhtag"),
  ["ß", "ss"],
  ["æ", "ae"],
  ["œ", "oe"],
  // Greek has a second small sigma, for the end of a word.
  ["ς", "σ"],
  ["0", "o"],
]);

/** I, l, 1 and |, with the capital I of Greek and Cyrillic. */
const STROKES = /[Il1|\u0399\u0406\u04c0\u04cf]/g;

/** Accents and other marks on Latin, Greek and Cyrillic letters. Other scripts' marks are vowels, and stay. */
const ACCENTS = /(?<=[\p{sc=Latin}\p{sc=Greek}\p{sc=Cyrillic}\p{N}]\p{M}*)\p{M}/gu;

/** What takes no room or only turns the text around, and the signs that would turn into letters. */
const UNSEEN = /[\p{Cc}\p{Cf}\p{Default_Ignorable_Code_Point}\u2120\u2122]/gu;

/** NFKD takes the accents off and turns wide, circled and styled letters into plain ones. */
const plain = (text: string) => text.replace(UNSEEN, "").normalize("NFKD").replace(ACCENTS, "");

function fold(text: string): string {
  const folded = Array.from(text.toLowerCase(), (letter) => twins.get(letter) ?? letter).join("");
  // A name of signs or emoji alone has nothing else to go by.
  return folded.replace(/[^\p{L}\p{M}\p{N}]/gu, "") || folded.replace(/\s/g, "");
}

export function nameKeys(text: string): NameKeys {
  const letters = plain(text);
  return { spelled: fold(letters), drawn: fold(letters.replace(STROKES, "1")) };
}

/** Whether two names, or two tickers, are the same to a reader. An empty one is like no other. */
export function sameName(a: string, b: string): boolean {
  const [one, other] = [nameKeys(a), nameKeys(b)];
  if (!one.spelled || !other.spelled) return false;
  return one.spelled === other.spelled || one.drawn === other.drawn;
}

/** A token as it takes part in the comparison. */
export type NamedToken = Pick<Token, "id" | "chain" | "address" | "name" | "ticker"> & {
  /** Unix ms its contract was made: at launch, or when its auction began. */
  createdAt: number;
};

/** The older token someone may mean instead, when a token's name or ticker was taken before. */
export type OlderToken = Pick<NamedToken, "chain" | "address" | "name"> & {
  /** What the two share. */
  shares: "name" | "ticker" | "both";
  /** How much older it is, in ms. */
  by: number;
};

/** Oldest first; the id decides between two of the same moment. */
const byAge = (a: NamedToken, b: NamedToken) =>
  a.createdAt - b.createdAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/**
 * The oldest token out of `all` with this one's name or, when the name is
 * new, with its ticker. Nothing for the oldest itself: nobody picks who copies
 * them, so it stays unmarked and is never told of the later ones. It is always
 * the oldest of several, since any other may be a copy too.
 */
export function olderToken(token: NamedToken, all: NamedToken[]): OlderToken | undefined {
  const before = all.filter((other) => byAge(other, token) < 0).sort(byAge);
  const shared = (key: "name" | "ticker") => (other: NamedToken) =>
    sameName(other[key], token[key]);
  const named = before.find(shared("name"));
  const older = named ?? before.find(shared("ticker"));
  if (!older) return undefined;
  const { chain, address, name } = older;
  const shares = !named ? "ticker" : shared("ticker")(named) ? "both" : "name";
  return { chain, address, name, shares, by: token.createdAt - older.createdAt };
}
