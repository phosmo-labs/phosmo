// When two tokens have the same name or the same ticker: the one rule for it,
// which the token page, search and Create share and the indexer takes over.
// It is written out in docs/design/same-names.md; a change goes there too.
//
// This only says that the names are the same. Whether one poses as the other
// is a judgement and not made here.

import type { Token } from "~/lib/token";

/** What a name or ticker is compared by. Two are the same when either key is. */
export type NameKeys = {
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

/** That a token isn't the only one with its name or ticker. */
export type SharedName = {
  /** What they share; "both" when the same tokens share the name and the ticker. */
  by: "name" | "ticker" | "both";
  /** How many older tokens have it too; 0 makes this one the oldest. */
  older: number;
  /** Every token that has it, this one included. */
  total: number;
  /** The oldest of them. */
  oldest: Pick<NamedToken, "chain" | "address">;
};

/** Oldest first; the id decides between two of the same moment. */
export const byAge = (a: NamedToken, b: NamedToken) =>
  a.createdAt - b.createdAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** What a token's name or ticker says, with the tokens it speaks of. */
function sharedBy(by: "name" | "ticker", token: NamedToken, all: NamedToken[]) {
  const sharing = all
    .filter((other) => other.id === token.id || sameName(other[by], token[by]))
    .sort(byAge);
  if (sharing.length < 2) return undefined;
  const older = sharing.findIndex((other) => other.id === token.id);
  const fact: SharedName = { by, older, total: sharing.length, oldest: sharing[0] };
  // An older one matters more than a newer one, so those are left out if there is any.
  const others = older > 0 ? sharing.slice(0, older) : sharing.slice(1);
  return { fact, others: new Set(others.map((other) => other.id)) };
}

/**
 * What a token shares with others out of `all`, itself among them: nothing
 * for one whose name and ticker are its own, and two facts at most. The
 * ticker has one of its own only for tokens the name doesn't already speak
 * of. A fact about older tokens comes first.
 */
export function sharedNames(token: NamedToken, all: NamedToken[]): SharedName[] {
  const name = sharedBy("name", token, all);
  const ticker = sharedBy("ticker", token, all);
  if (!name || !ticker) return [name, ticker].flatMap((shared) => shared?.fact ?? []);
  const alike = name.fact.older > 0 === ticker.fact.older > 0;
  if (alike && [...ticker.others].every((id) => name.others.has(id))) {
    const same = ticker.others.size === name.others.size;
    return [same ? { ...name.fact, by: "both" } : name.fact];
  }
  return [name.fact, ticker.fact].sort((a, b) => Number(b.older > 0) - Number(a.older > 0));
}
