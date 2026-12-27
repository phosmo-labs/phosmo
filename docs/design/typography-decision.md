# Typography decision: Phosmo Sans + Commit Mono

Decided 2026-12-04 (Timothy); UI font changed 2026-12-07. Commit Mono confirmed 2026-12-07, without the planned side-by-side with JetBrains Mono.

## Decision

- **UI font: Phosmo Sans**, which is Zalando Sans with a changed 1 and a plain tabular 0 (see "Phosmo Sans" below). Variable, weights 400–900 in the file (400–700 in use), width fixed at 100, upright only. It replaced Instrument Sans, whose `C` and `c` close up too far and hurt readability. Picked on `/dev/ui` against Instrument Sans and Plus Jakarta Sans: Zalando Sans has an open `C`, keeps flat-cut terminals that echo the wordmark (set in Zalando Sans Expanded), and reads airiest at 12–15 px. The earlier worry that it would look like Zalando was dropped: the UI around it does not.
- **Mono font: Commit Mono**, with square dots (`cv03`) on. Used only for addresses, tx hashes, the contracts section, signature message previews and code/ABI snippets. Never for amounts, scores or prices (those use Phosmo Sans with tabular figures).
- **Display accent (optional): Instrument Serif.** One weight only (Regular, plus Italic), no tabular figures. Large sizes only: hero headline, static pages (how it works, score method, risk), launch moments. Never in data, tables, forms, buttons or live numbers. Try it on the hero first, drop it if it does not clearly help. It was picked to pair with Instrument Sans: check it still pairs with Phosmo Sans.
- **Wordmark: Zalando Sans Expanded Bold**, 17° slant, delivered as an **outlined SVG**. The Expanded font is never loaded in the app.

## Tokens

- `--font-sans`: Phosmo Sans, system sans fallback
- `--font-mono`: Commit Mono, `ui-monospace, SFMono-Regular, Menlo, Consolas` fallback
- Commit Mono has `size-adjust: 102%`: its capitals are 700 of 1000 units tall to Phosmo Sans's 714, so an address beside a word looked short. An address takes the size of its line; never shrink it to save width.
- `--font-display`: Instrument Serif, serif fallback (optional)
- Set `font-synthesis: none` so browsers never fake a bold or italic.

## Phosmo Sans

The Fontsource latin file of Zalando Sans (`@fontsource-variable/zalando-sans`), with three changes, built by `apps/web/src/styles/fonts/phosmo-sans.py`:

- **The 1** (with the tabular 1, `¹`, `½` and `¼`): Zalando's flag is a separate bar at three-quarter height, which reads as a step. It becomes a band of the same thickness from the top of the stem down to the left at 45°, to where the bar's tip was. The new points are computed from the old ones, so the flag follows every weight.
- **The tabular 0 has no slash** (since 2026-12-27). Zalando slashes only this one, and it can't be switched off: the tabular 0 is a glyph of its own (`zero.tf`). It takes the plain 0's outline, centred in the tabular width, so figures still line up. The slash was noise in amounts and prices, where nothing is mistaken for an O; addresses keep it, in Commit Mono.
- **Tabular figures keep the normal space.** Zalando's `tnum` also swaps the space for a digit-wide one (`space.tf`), which spreads the words in a table and before a token symbol, and `tabular-nums` sits on whole tables, `data` and `time` (`base.css`). So `tabular-nums` can stay on a whole cell or amount.

It is also cut to what the app uses: the weight axis starts at 400 (light weights dropped), and the vertical-text metrics (`vhea`, `vmtx`) are gone. 29 KB instead of 38.

Everything else is the Fontsource file unchanged: checked on 2026-12-07, every other glyph renders pixel for pixel the same at weights 400–900 and 11–48 px, and again on 2026-12-27 for the 0 (weights 400–700, on 1× and 2× screens). The upstream licence reserves the name "Zalando", so the changed font is named Phosmo Sans; its copyright notice (nameID 0) stays Zalando's.

- **Build from the Fontsource file, not the official release.** A build from the official variable font had the same outlines and metrics, yet rendered 12, 14 and 16 px text a pixel row shorter.
- **Check every cut by rendering, not only by outlines.** Two cuts that keep the outlines still changed the rendering in Chrome: dropping the glyph names (`post` format 3, which `pyftsubset` and the subsetter do by default) changed small text (most likely the shorter text of the first build, which dropped them), and ending the weight axis at 700 rescales its deltas, so rounding shifts the weights from 500 up. Ending it at 900 keeps 400–900 exact.
- **Dense tables:** width 100 holds up (checked 2026-12-18). Discover's token table sets 12 px headers and 13–14 px cells with tabular figures, and fits all ten columns at 1280 px and eight at 1024 without crowding, so no narrower `wdth` build is needed.
- **Italic:** not needed (decided 2026-12-07), so none is built. `font-synthesis: none` means italic text shows upright. If that changes: Fontsource ships `zalando-sans-latin-wght-italic.woff2`, and its 1 needs its own flag change.
- **Features:** the Fontsource file has `calt`, `ccmp`, `dnom`, `frac`, `liga`, `locl`, `numr`, `pnum`, `rvrn`, `tnum`. The official release adds `aalt`, `case`, `ordn`, `sinf`, `subs`, `sups` and three stylistic sets: `ss01` (editorial quotes), `ss02` (struck-through figures), `ss03` (`←` `→` at cap height). Not used: arrows are Lucide icons, and the Fontsource file has no `←` `→` at all. No set changes the 1.

## Commit Mono features

Commit Mono's official site lists these as toggles ("Choose download features" for `ss01`–`ss05`, "Choose download alternate characters" for `cv01`–`cv11`).

- **On:** `cv02` (alternate g), `cv03` (square dots on `. : ; i j ! ? …`), `cv06` (6 and 9 with straight stems, more distinct in hex), `cv09` (asterisk lifted toward cap height, as in code).
- **Decided off (2026-12-07):** `cv05` (traditional @: both read as @ at 11–15 px, and the default is the more stylish one), `cv10` (the l with a flat foot looks more like the 1). `ss04` (symbol spacing): it changes nothing in this build, because its rule already runs as part of `calt`.
- **Not used:** `cv01`, `cv04`, `cv07` (dotted zero; the default zero is already slashed), `cv08`, `cv11`, `ss01` (ligatures), `ss02` (arrows), `ss03` (smart case), `ss05` (smart kerning).

## Building the Commit Mono files

`apps/web/src/styles/fonts/commit-mono.py`, from the Fontsource static files (`@fontsource/commit-mono`, weights 400 and 500):

- **Alternates baked in.** The lookups of `cv02`, `cv03`, `cv06` and `cv09` join a new `ccmp` feature, which browsers always apply. Lookups run in the font's own order whichever feature turns them on, so the text shapes exactly as with the features switched on in CSS, and `--font-mono` needs no `font-feature-settings`. `ccmp` rather than `calt`, because a browser can turn `calt` off (with letter-spacing).
- **Cut** to printable ASCII plus `·` and `…`, with only `ccmp` and `calt`: the other alternates are gone. 551 glyphs, 11,696 B (400) and 11,924 B (500), about the same as before: most glyphs are `calt`'s letter-fitting variants, about five per character, not alternates.
- **Checked 2026-12-07:** renders pixel for pixel like the Fontsource file with the four features on in CSS, every character at 11–20 px in both weights (a control without the features did differ).
- **`calt` stays** (decided 2026-12-07). Without it each weight would be 6.2 KB (111 glyphs), but Commit Mono loses its letter fitting: narrow letters (`i`, `l`, `r`) no longer shift in their cells to even out the spacing.
- This replaces the custom download from commitmono.com ("Route B" in earlier versions of this doc): same result, built from the pinned package, repeatable.

## Keeping the fonts light

- Self-host, no Google CDN (privacy). Latin subset only.
- **Phosmo Sans:** the Fontsource latin file with the changes above, weight axis 400–900 (400–700 in use), 283 glyphs, 29 KB.
- `font-display: swap`. Preload only Phosmo Sans. Load Instrument Serif only on pages that use it.

### Optimisation pass

Done for both fonts on 2026-12-07: Phosmo Sans in "Phosmo Sans" above, Commit Mono in "Building the Commit Mono files". Any further cut gets the same rendering check against the file it replaces.

## Why not the others

- **UI font:** Inter, Geist Sans, Manrope, Plus Jakarta Sans, Schibsted Grotesk, Figtree and Onest all had tabular figures but were less close to the wordmark than Instrument Sans. DM Sans and Hanken Grotesk lacked tabular figures in the tested builds.
- **UI font, 2026-12-07:** Instrument Sans (first choice) closes its `C` and `c` too far. Plus Jakarta Sans has the most open `C` but sets words tight at 12–15 px (word space 0.17 em against Zalando's 0.26 em) and, with a 5 % larger x-height, reads a size bigger; its rounder, geometric shapes lose the flat cuts of the wordmark.
- **Mono:** Geist Mono was the closest match on dots and terminals, but is not liked. Fragment Mono has a single, slim weight. JetBrains Mono has round dots; its official release has a slashed-zero option (`zero`), but the Fontsource build I inspected did not include it. Azeret Mono is wide and heavy, draws `x` as ×, and its Fontsource build showed no slashed-zero feature. Chivo Mono and Azeret Mono have a plain zero by default. Cousine, Kode Mono, Share Tech Mono and Anonymous Pro were seen and not preferred.

## Open items

Open items are tracked in `docs/open-tasks.md`. Pinned: `@fontsource-variable/zalando-sans` and `@fontsource/commit-mono` `5.3.0`, both dev dependencies: only the sources of the files in `apps/web/src/styles/fonts`.

## Source

Font checks on 2026-12-04 against the Fontsource builds: dot shapes measured from the outlines, feature lists read from the font files, subset sizes measured. Commit Mono feature names and download options come from its official site (screenshot from Timothy). Instrument Sans stylistic sets came from its GitHub README. Zalando Sans checks on 2026-12-07: metrics, features and glyphs read from the Fontsource file and the official release (github.com/zalando/sans, 1.800), rendering compared in Chrome on `/dev/ui`.
