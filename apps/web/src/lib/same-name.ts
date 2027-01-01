// When two tokens have the same name or the same ticker: the one rule for it,
// which the token page, search and Create share and the indexer takes over.
// It is written out in docs/design/name-checks.md; a change goes there too.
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
  // Signs that stand for a letter in a coin's name: USD₮, ₿itcoin.
  ["₮", "t"],
  ["₿", "b"],
]);

/** A dollar sign between two letters is an s, as in "U$DC". Before a name it is only a sign. */
const DOLLAR_S = /(?<=\p{L})\$(?=\p{L})/gu;

/** I, l, 1 and |, with the capital I of Greek and Cyrillic. */
const STROKES = /[Il1|\u0399\u0406\u04c0\u04cf]/g;

/**
 * A Latin, Greek or Cyrillic letter with its accents and other marks. Other
 * scripts' marks are vowels, and stay. It takes all of a letter's marks at
 * once: looking back from each mark takes seconds on a letter with thousands.
 */
const ACCENTED = /([\p{sc=Latin}\p{sc=Greek}\p{sc=Cyrillic}\p{N}])\p{M}+/gu;

/** What takes no room or only turns the text around, and the signs that would turn into letters. */
const UNSEEN = /[\p{Cc}\p{Cf}\p{Default_Ignorable_Code_Point}\u2120\u2122]/gu;

/** NFKD takes the accents off and turns wide, circled and styled letters into plain ones. */
const plain = (text: string) => text.replace(UNSEEN, "").normalize("NFKD").replace(ACCENTED, "$1");

function fold(text: string): string {
  const letters = text.toLowerCase().replace(DOLLAR_S, "s");
  const folded = Array.from(letters, (letter) => twins.get(letter) ?? letter).join("");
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
export type NamedToken = Pick<Token, "id" | "chain" | "address" | "name"> & {
  /** Unix ms its contract was made: at launch, or when its auction began. */
  createdAt: number;
  /** In one currency for all of them. */
  marketCap: number;
};

/** The token someone may mean instead of one with the same name. */
export type SimilarToken = Pick<NamedToken, "chain" | "address" | "name">;

/** How many times this one's market cap the other token needs. How it works says it in words. */
const CLEARLY_LARGER = 2;

/**
 * The token out of `all` that someone may mean instead of this one: it has the
 * same name, came first and is clearly larger; the largest of several.
 *
 * Each condition keeps an honest token unmarked. A copy that outgrows the
 * original never marks it, since the original came first. A name grabbed early
 * marks nobody: every launch starts at the same market cap, so its token has
 * to be bought up with real money before it counts.
 */
export function similarToken(token: NamedToken, all: NamedToken[]): SimilarToken | undefined {
  let similar: NamedToken | undefined;
  for (const other of all) {
    if (
      other.createdAt < token.createdAt &&
      other.marketCap >= CLEARLY_LARGER * token.marketCap &&
      other.marketCap > (similar?.marketCap ?? 0) &&
      sameName(other.name, token.name)
    ) {
      similar = other;
    }
  }
  return similar && { chain: similar.chain, address: similar.address, name: similar.name };
}
