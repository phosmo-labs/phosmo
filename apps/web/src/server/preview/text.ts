// Names and tickers as a picture can draw them. Anyone can launch a token under
// any text, so nothing here trusts its length or its characters.

import "server-only";

/** Past this nothing is read, however long the text: no name needs it. In UTF-16 units. */
const READ = 300;

/** Marks on one letter: the most a real script stacks. More would climb over the rest of the picture. */
const MARKS = 4;
const tooManyMarks = new RegExp(`(\\p{M}{${MARKS}})\\p{M}+`, "gu");

/**
 * Accents written as marks of their own, less the one of the keycap emoji. Most
 * names have none left once they are composed ("e" and "´" become "é"), and the
 * fonts have no letters for the rest: they would draw as boxes.
 */
const looseAccents =
  /(?!\ufe0f|\u20e3)[\p{M}&&[\p{scx=Inherited}\p{scx=Latin}\p{scx=Greek}\p{scx=Cyrillic}]]/gv;

/**
 * Characters that draw nothing but can turn the text around or hide in it. Kept:
 * the two joiners, which some scripts and emoji need, and the sign that picks an
 * emoji's colour form.
 */
const invisible = /(?!\u200c|\u200d|\ufe0f)[\p{Cf}\p{Default_Ignorable_Code_Point}]/gu;

const graphemes = new Intl.Segmenter("en", { granularity: "grapheme" });

/** The text on one line, without what can't be drawn, and cut to `length` characters as a reader counts them. */
export function drawable(text: string, length: number): string {
  const clean = text
    .slice(0, READ)
    // Half a character, which the cut can leave, becomes the one for "unknown".
    .toWellFormed()
    .replace(/[\ufffd\p{Cc}\p{Co}\p{Cn}\p{Zl}\p{Zp}]/gu, " ")
    .replace(invisible, "")
    .normalize("NFC")
    .replace(looseAccents, "")
    .replace(tooManyMarks, "$1")
    .replace(/\s+/g, " ")
    .trim();
  const letters = Array.from(graphemes.segment(clean), ({ segment }) => segment);
  return letters.length > length
    ? `${letters
        .slice(0, length - 1)
        .join("")
        .trimEnd()}…`
    : clean;
}

/** The first character as a reader counts them. */
export function firstLetter(text: string): string {
  for (const { segment } of graphemes.segment(text)) return segment;
  return "";
}

/** About how wide a text is, in Latin letters: Chinese, Japanese and Korean ones and emoji take two. */
export function textWidth(text: string): number {
  let width = 0;
  for (const { segment } of graphemes.segment(text)) {
    width += /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}\p{RGI_Emoji}]/v.test(segment)
      ? 2
      : 1;
  }
  return width;
}
