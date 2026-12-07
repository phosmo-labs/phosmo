# Typography decision: Phosmo Sans + Commit Mono

Decided 2026-12-04 (Timothy); UI font changed 2026-12-07. Mono font to be confirmed on real screens (see Open items).

## Decision

- **UI font: Phosmo Sans**, which is Zalando Sans with a changed 1 (see "Phosmo Sans" below). Variable, weights 400–900 in the file (400–700 in use), width fixed at 100, upright only. It replaced Instrument Sans, whose `C` and `c` close up too far and hurt readability. Picked on `/dev/ui` against Instrument Sans and Plus Jakarta Sans: Zalando Sans has an open `C`, keeps flat-cut terminals that echo the wordmark (set in Zalando Sans Expanded), and reads airiest at 12–15 px. The earlier worry that it would look like Zalando was dropped: the UI around it does not.
- **Mono font: Commit Mono**, with square dots (`cv03`) on. Used only for addresses, tx hashes, the contracts section, signature message previews and code/ABI snippets. Never for amounts, scores or prices (those use Phosmo Sans with tabular figures).
- **Display accent (optional): Instrument Serif.** One weight only (Regular, plus Italic), no tabular figures. Large sizes only: hero headline, static pages (how it works, score method, risk), launch moments. Never in data, tables, forms, buttons or live numbers. Try it on the hero first, drop it if it does not clearly help. It was picked to pair with Instrument Sans: check it still pairs with Phosmo Sans.
- **Wordmark: Zalando Sans Expanded Bold**, 17° slant, delivered as an **outlined SVG**. The Expanded font is never loaded in the app.

## Tokens

- `--font-sans`: Phosmo Sans, system sans fallback
- `--font-mono`: Commit Mono, `ui-monospace, SFMono-Regular, Menlo, Consolas` fallback
- `--font-display`: Instrument Serif, serif fallback (optional)
- Set `font-synthesis: none` so browsers never fake a bold or italic.

## Phosmo Sans

The Fontsource latin file of Zalando Sans (`@fontsource-variable/zalando-sans`), with two changes, built by `apps/web/src/styles/fonts/phosmo-sans.py`:

- **The 1** (with the tabular 1, `¹`, `½` and `¼`): Zalando's flag is a separate bar at three-quarter height, which reads as a step. It becomes a band of the same thickness from the top of the stem down to the left at 45°, to where the bar's tip was. The new points are computed from the old ones, so the flag follows every weight.
- **Tabular figures keep the normal space.** Zalando's `tnum` also swaps the space for a digit-wide one (`space.tf`), which spreads the words in a table and before a token symbol, and `tabular-nums` sits on whole tables, `data` and `time` (`base.css`). So `tabular-nums` can stay on a whole cell or amount.

It is also cut to what the app uses: the weight axis starts at 400 (light weights dropped), and the vertical-text metrics (`vhea`, `vmtx`) are gone. 29 KB instead of 38.

Everything else is the Fontsource file unchanged: checked on 2026-12-07, every other glyph renders pixel for pixel the same at weights 400–900 and 11–48 px. The upstream licence reserves the name "Zalando", so the changed font is named Phosmo Sans; its copyright notice (nameID 0) stays Zalando's.

- **Build from the Fontsource file, not the official release.** A build from the official variable font had the same outlines and metrics, yet rendered 12, 14 and 16 px text a pixel row shorter.
- **Check every cut by rendering, not only by outlines.** Two cuts that keep the outlines still changed the rendering in Chrome: dropping the glyph names (`post` format 3, which `pyftsubset` and the subsetter do by default) changed small text (most likely the shorter text of the first build, which dropped them), and ending the weight axis at 700 rescales its deltas, so rounding shifts the weights from 500 up. Ending it at 900 keeps 400–900 exact.
- **Italic:** not needed (decided 2026-12-07), so none is built. `font-synthesis: none` means italic text shows upright. If that changes: Fontsource ships `zalando-sans-latin-wght-italic.woff2`, and its 1 needs its own flag change.
- **Features:** the Fontsource file has `calt`, `ccmp`, `dnom`, `frac`, `liga`, `locl`, `numr`, `pnum`, `rvrn`, `tnum`. The official release adds `aalt`, `case`, `ordn`, `sinf`, `subs`, `sups` and three stylistic sets: `ss01` (editorial quotes), `ss02` (struck-through figures), `ss03` (`←` `→` at cap height). Not used: arrows are Lucide icons, and the Fontsource file has no `←` `→` at all. No set changes the 1.

## Commit Mono features

Commit Mono's official site lists these as toggles ("Choose download features" for `ss01`–`ss05`, "Choose download alternate characters" for `cv01`–`cv11`).

- **On:** `cv02` (alternate g), `cv03` (square dots on `. : ; i j ! ? …`).
- **Wanted, to confirm on real screens:** `cv05` (traditional @), `cv06` (different 6 and 9), `cv09` (lifted \*), `cv10` (different l), `ss04` (symbol spacing, e.g. `...` closer together; only matters if truncation uses three dots instead of the single `…` character).
- **Not used for now:** `cv01`, `cv04`, `cv07` (dotted zero; the default zero is already slashed), `cv08`, `cv11`, `ss01` (ligatures), `ss02` (arrows), `ss03` (smart case), `ss05` (smart kerning).

## Getting the Commit Mono files (two routes)

Use **Route A** while the feature set is still being tested, and switch to **Route B** once it is final.

**Route A: Fontsource + CSS feature flags + subset** (tested)

- Fontsource static files, weights **400 and 500** only. The Fontsource latin file is about 48 KB per weight (about 1,900 glyphs). Subset to printable ASCII plus `·` and `…`, keeping the layout features in use. Measured: about **11.7 KB per weight** (11,664 B for 400, 11,764 B for 500), about 23 KB for both.
  ```
  pyftsubset commit-mono-latin-400-normal.woff2 \
    --unicodes="U+0020-007E,U+00B7,U+2026" \
    --layout-features="calt,ccmp,cv02,cv03,cv05,cv06,cv09,cv10,ss04" \
    --flavor=woff2 --output-file=commit-mono-400.woff2
  ```
- CSS turns the features on: `font-feature-settings: "cv02", "cv03"`, plus whichever of the wanted ones are kept.
- Keep `calt` (letter fitting) and every `cv`/`ss` that is switched on. A feature left out of `--layout-features` is gone from the file and needs a rebuild to come back. A hex-only subset would be about 4 KB, but leaves no room for code snippets.

**Route B: custom download from commitmono.com with the features baked in** (not tested yet)

- On the download page, set **ALT** for `cv02` and `cv03` (plus any of `cv05`, `cv06`, `cv09`, `cv10` that are confirmed) under "Choose download alternate characters", and **ON** for `ss04` under "Choose download features" if it is kept. Leave everything else on DEF / OFF.
- The chosen alternates then are the default glyphs, so the CSS needs **no `font-feature-settings`**, and the subset only needs `--layout-features="calt,ccmp"`:
  ```
  pyftsubset CommitMono-400.<ttf|otf|woff2> \
    --unicodes="U+0020-007E,U+00B7,U+2026" \
    --layout-features="calt,ccmp" \
    --flavor=woff2 --output-file=commit-mono-400.woff2
  ```
- Trade-off: the alternates can no longer be switched off in the app. Changing the set means a new download and a new subset. Record the final selection below so the build can be repeated.
- Check after downloading: that both weights (400, 500) are included, whether the download has a web format (if only TTF/OTF, `--flavor=woff2` converts it), that the baked alternates really render (square dots, alternate g, etc.), and the license file that comes with it.
- **Selection to record when final:** `cv02` ALT, `cv03` ALT; `cv05`, `cv06`, `cv09`, `cv10`, `ss04`: to be decided.

## Keeping the fonts light

- Self-host, no Google CDN (privacy). Latin subset only.
- **Phosmo Sans:** the Fontsource latin file with the changes above, weight axis 400–900 (400–700 in use), 283 glyphs, 29 KB.
- `font-display: swap`. Preload only Phosmo Sans. Load Instrument Serif only on pages that use it.

### Optimisation pass (after the alternates are chosen)

The shipped files are deliberately not final: each one keeps the room needed to try alternates. Once the open items below settle the `cv`/`ss` choice for a font, do a final pass on that font:

- **Commit Mono** (now: 560 glyphs for 97 characters, about 11.7 KB per weight). Most glyphs are the alternates kept for evaluation (`cv05`, `cv06`, `cv09`, `cv10`, `ss04`). Bake in the chosen alternates (Route B), subset with `calt,ccmp` only, drop the `font-feature-settings` from `--font-mono`, and re-check the character set: printable ASCII plus `·` and `…` may be more than addresses and hashes need, but code snippets need all of it.
- **Phosmo Sans** (done 2026-12-07: 283 glyphs, weight axis 400–900, 28,908 B, from 38,312). What is left is small: the `frac`/`numr`/`dnom` glyphs and the `mark` positioning for combining accents, each well under 1 KB. Any further cut needs the pixel comparison above.
- For both: record the exact command and the before and after sizes in `apps/web/src/styles/fonts/README.md`, check the result on `/dev/ui` in both themes, and check that the subset still covers every character the UI renders.

## Why not the others

- **UI font:** Inter, Geist Sans, Manrope, Plus Jakarta Sans, Schibsted Grotesk, Figtree and Onest all had tabular figures but were less close to the wordmark than Instrument Sans. DM Sans and Hanken Grotesk lacked tabular figures in the tested builds.
- **UI font, 2026-12-07:** Instrument Sans (first choice) closes its `C` and `c` too far. Plus Jakarta Sans has the most open `C` but sets words tight at 12–15 px (word space 0.17 em against Zalando's 0.26 em) and, with a 5 % larger x-height, reads a size bigger; its rounder, geometric shapes lose the flat cuts of the wordmark.
- **Mono:** Geist Mono was the closest match on dots and terminals, but is not liked. Fragment Mono has a single, slim weight. JetBrains Mono has round dots; its official release has a slashed-zero option (`zero`), but the Fontsource build I inspected did not include it. Azeret Mono is wide and heavy, draws `x` as ×, and its Fontsource build showed no slashed-zero feature. Chivo Mono and Azeret Mono have a plain zero by default. Cousine, Kode Mono, Share Tech Mono and Anonymous Pro were seen and not preferred.

## Open items

Open items are tracked in `docs/open-tasks.md`. Pinned: `@fontsource-variable/zalando-sans` and `@fontsource/commit-mono` `5.3.0`, both dev dependencies: only the sources of the files in `apps/web/src/styles/fonts`.

## Source

Font checks on 2026-12-04 against the Fontsource builds: dot shapes measured from the outlines, feature lists read from the font files, subset sizes measured. Commit Mono feature names and download options come from its official site (screenshot from Timothy). Instrument Sans stylistic sets came from its GitHub README. Zalando Sans checks on 2026-12-07: metrics, features and glyphs read from the Fontsource file and the official release (github.com/zalando/sans, 1.800), rendering compared in Chrome on `/dev/ui`.
