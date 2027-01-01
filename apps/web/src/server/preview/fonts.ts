// The fonts a picture needs, by the scripts in its text. The app's own font has
// only Latin letters, and a server has no system fonts to fall back on. Each is
// its own chunk of the server's build, loaded the first time a name needs it
// and kept: together they are 6 MB, and most names need none. `?inline` puts the
// bytes in the chunk, so this needs no files on disk and works on any host.
//
// A script that isn't here draws as boxes. To add one, install its
// @fontsource-variable/noto-sans-<script> package and give it a line.

import "server-only";
import type { Font } from "takumi-js";

type Inline = { default: string };

type Script = {
  name: string;
  /** The characters that ask for it. */
  for: RegExp;
  load: () => Promise<Inline>;
};

/** In the order they are tried. */
const scripts: Script[] = [
  {
    name: "Phosmo Sans",
    for: /^/,
    load: () => import("~/styles/fonts/phosmo-sans.woff2?inline"),
  },
  {
    name: "Noto Sans Latin",
    for: /[\u0100-\u024f\u1e00-\u1eff]/u,
    load: () =>
      import("@fontsource-variable/noto-sans/files/noto-sans-latin-ext-wght-normal.woff2?inline"),
  },
  {
    name: "Noto Sans Vietnamese",
    for: /[\u0102\u0103\u0110\u0111\u01a0-\u01b0\u1ea0-\u1ef9]/u,
    load: () =>
      import("@fontsource-variable/noto-sans/files/noto-sans-vietnamese-wght-normal.woff2?inline"),
  },
  {
    name: "Noto Sans Cyrillic",
    for: /\p{sc=Cyrillic}/u,
    load: () =>
      import("@fontsource-variable/noto-sans/files/noto-sans-cyrillic-wght-normal.woff2?inline"),
  },
  {
    name: "Noto Sans Cyrillic Extended",
    for: /[\u0460-\u052f]/u,
    load: () =>
      import("@fontsource-variable/noto-sans/files/noto-sans-cyrillic-ext-wght-normal.woff2?inline"),
  },
  {
    name: "Noto Sans Greek",
    for: /\p{sc=Greek}/u,
    load: () =>
      import("@fontsource-variable/noto-sans/files/noto-sans-greek-wght-normal.woff2?inline"),
  },
  {
    name: "Noto Sans Devanagari",
    for: /\p{sc=Devanagari}/u,
    load: () =>
      import("@fontsource-variable/noto-sans/files/noto-sans-devanagari-wght-normal.woff2?inline"),
  },
  {
    name: "Noto Sans Arabic",
    for: /\p{sc=Arabic}/u,
    load: () =>
      import("@fontsource-variable/noto-sans-arabic/files/noto-sans-arabic-arabic-wght-normal.woff2?inline"),
  },
  {
    name: "Noto Sans Hebrew",
    for: /\p{sc=Hebrew}/u,
    load: () =>
      import("@fontsource-variable/noto-sans-hebrew/files/noto-sans-hebrew-hebrew-wght-normal.woff2?inline"),
  },
  {
    name: "Noto Sans Thai",
    for: /\p{sc=Thai}/u,
    load: () =>
      import("@fontsource-variable/noto-sans-thai/files/noto-sans-thai-thai-wght-normal.woff2?inline"),
  },
  // Before Chinese, so that a Japanese name has its own forms of the characters both use.
  {
    name: "Noto Sans JP",
    for: /[\p{sc=Hiragana}\p{sc=Katakana}]/u,
    load: () =>
      import("@fontsource-variable/noto-sans-jp/files/noto-sans-jp-japanese-wght-normal.woff2?inline"),
  },
  // Simplified and traditional.
  {
    name: "Noto Sans SC",
    for: /\p{sc=Han}/u,
    load: () =>
      import("@fontsource-variable/noto-sans-sc/files/noto-sans-sc-chinese-simplified-wght-normal.woff2?inline"),
  },
  {
    name: "Noto Sans KR",
    for: /\p{sc=Hangul}/u,
    load: () =>
      import("@fontsource-variable/noto-sans-kr/files/noto-sans-kr-korean-wght-normal.woff2?inline"),
  },
  {
    name: "Twemoji",
    for: /[\p{Extended_Pictographic}\p{Regional_Indicator}\ufe0f]/u,
    load: () => import("~/styles/fonts/twemoji.woff2?inline"),
  },
];

/** The bytes of a `data:` address, as `?inline` gives them. */
export function inlineBytes(url: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(url.slice(url.indexOf(",") + 1)), (char) => char.charCodeAt(0));
}

const loaded = new Map<string, Promise<Font>>();

function load({ name, load }: Script): Promise<Font> {
  let font = loaded.get(name);
  if (!font) {
    font = load().then((module) => ({ name, data: inlineBytes(module.default) }));
    loaded.set(name, font);
    font.catch(() => loaded.delete(name));
  }
  return font;
}

/** The fonts to draw a text with, the app's own first. */
export function fontsFor(text: string): Promise<Font[]> {
  return Promise.all(scripts.filter((script) => script.for.test(text)).map(load));
}
