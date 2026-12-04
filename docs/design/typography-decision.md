# Typography decision: Instrument Sans + Commit Mono

Decided 2026-12-04 (Timothy). Mono font to be confirmed on real screens (see Open items).

## Decision

- **UI font: Instrument Sans** (variable, axes wght 400–700 and wdth 75–100). Chosen because it echoes the wordmark: flat horizontal cuts on the S and c terminals, square dots on the i and the period. Legibility is solid, and tabular figures are present. Several stylistic sets are worth evaluating (see below); they need the official font files, not the Fontsource build.
- **Mono font: Commit Mono**, with square dots (`cv03`) on. Used only for addresses, tx hashes, the contracts section, signature message previews and code/ABI snippets. Never for amounts, scores or prices (those use Instrument Sans with tabular figures).
- **Display accent (optional): Instrument Serif.** One weight only (Regular, plus Italic), no tabular figures. Large sizes only: hero headline, static pages (how it works, score method, risk), launch moments. Never in data, tables, forms, buttons or live numbers. Try it on the hero first, drop it if it does not clearly help.
- **Wordmark: Zalando Sans Expanded Bold**, 17° slant, delivered as an **outlined SVG**. The Zalando font is never loaded in the app. Zalando Sans is not used as the UI font (it would risk looking like Zalando).

## Tokens

- `--font-sans`: Instrument Sans, system sans fallback
- `--font-mono`: Commit Mono, `ui-monospace, SFMono-Regular, Menlo, Consolas` fallback
- `--font-display`: Instrument Serif, serif fallback (optional)
- Set `font-synthesis: none` so browsers never fake a bold or italic.

## Instrument Sans alternates (to evaluate later, none enabled yet)

Instrument Sans has 12 stylistic sets. Descriptions are from the font's GitHub README (github.com/Instrument/instrument-sans).

**Interesting to Timothy:**

| Set    | What it does                                       | Where it would show                 |
| ------ | -------------------------------------------------- | ----------------------------------- |
| `ss03` | alternate `y` with a rounded descender             | lowercase text                      |
| `ss04` | alternate `K` with a crossed arm and leg           | capitals, tickers, headings         |
| `ss05` | alternate `R` with a straight leg                  | capitals, tickers, headings         |
| `ss08` | alternate `J` with an extended terminal            | capitals                            |
| `ss09` | alternate `Q` with an alternate tail               | capitals                            |
| `ss10` | alternate `2` with an alternate spine              | **numbers**: amounts, scores, dates |
| `ss12` | alternate `$` and `¢` with a solid vertical stroke | **currency**: any `$` amounts       |

**Not selected:** `ss01` (round punctuation, tittles and diacritics; keep **off**, it would remove the square dots that were a reason to pick this font), `ss02` (single-story `a`), `ss06` (angled `M`), `ss07` (`G` without spur), `ss11` (alternate ampersand).

**Other features in the font:** `tnum` (tabular figures, needed for amounts), `pnum`, `liga`, `case` (case-sensitive punctuation), `aalt`. The README lists no `cv` features.

Things to check when evaluating:

- `ss10` and `ss12` touch the numerals and currency signs the app shows most. Check them in tables and next to the mono font, and check that the `2` still reads clearly at 12–13 px.
- The letter sets (`ss04`, `ss05`, `ss08`, `ss09`) matter most for uppercase tickers and headings. Try them there, not in running text.
- Enable sets once, on the root: `font-feature-settings: "ss03", "ss04", ...`. Use `font-variant-numeric: tabular-nums` for numbers instead of setting `font-feature-settings` again on child elements, because a new `font-feature-settings` value replaces the parent's whole list and the sets would be lost.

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

## Getting the Instrument Sans files

- **The Fontsource build has no stylistic sets.** All its Instrument Sans files (variable and static, latin) contain only `ccmp`, `liga`, `locl`, `pnum` and `tnum`. It is fine as a starting point, but the stylistic sets need the **official font**: the `fonts/` folder of the GitHub repo (OFL-1.1) or the Google Fonts download. This differs from Commit Mono, whose Fontsource build kept its alternates.
- Once the sets are chosen: subset the official variable file to latin (keep both axes, wght and wdth) with `--layout-features="ccmp,locl,liga,pnum,tnum,<chosen ssXX>"`. Add `case` if case-sensitive punctuation is wanted. Do not drop `tnum`.
- Not verified yet: the official files were not inspected (the download was blocked in the analysis environment), so the set list above is from the README. When first downloaded, check that the `ss` features are present and render each chosen one before relying on it.

## Keeping the fonts light

- Self-host, no Google CDN (privacy). Latin subset only.
- **Instrument Sans:** Fontsource variable build, latin only, 244 glyphs, until the official file with the sets is chosen. Final subset size not measured yet.
- `font-display: swap`. Preload only Instrument Sans. Load Instrument Serif only on pages that use it.

### Optimisation pass (after the alternates are chosen)

The shipped files are deliberately not final: each one keeps the room needed to try alternates. Once the open items below settle the `cv`/`ss` choice for a font, do a final pass on that font:

- **Commit Mono** (now: 560 glyphs for 97 characters, about 11.7 KB per weight). Most glyphs are the alternates kept for evaluation (`cv05`, `cv06`, `cv09`, `cv10`, `ss04`). Bake in the chosen alternates (Route B), subset with `calt,ccmp` only, drop the `font-feature-settings` from `--font-mono`, and re-check the character set: printable ASCII plus `·` and `…` may be more than addresses and hashes need, but code snippets need all of it.
- **Instrument Sans** (now: the Fontsource latin file, weight axis only, 244 glyphs, 30,092 B). Switch to the official file, subset it to latin with only the chosen `ss` sets plus `ccmp,locl,liga,pnum,tnum` (never drop `tnum`). Keep the `wdth` axis only if a screen uses a narrow width; otherwise pin it with `fontTools.varLib.instancer`, which saves bytes. Narrow the weight range to the weights in use (now 400–700).
- For both: record the exact command and the before and after sizes in `apps/web/src/styles/fonts/README.md`, check the result on `/dev/ui` in both themes, and check that the subset still covers every character the UI renders.

## Why not the others

- **UI font:** Inter, Geist Sans, Manrope, Plus Jakarta Sans, Schibsted Grotesk, Figtree and Onest all had tabular figures but were less close to the wordmark than Instrument Sans. DM Sans and Hanken Grotesk lacked tabular figures in the tested builds.
- **Mono:** Geist Mono was the closest match on dots and terminals, but is not liked. Fragment Mono has a single, slim weight. JetBrains Mono has round dots; its official release has a slashed-zero option (`zero`), but the Fontsource build I inspected did not include it. Azeret Mono is wide and heavy, draws `x` as ×, and its Fontsource build showed no slashed-zero feature. Chivo Mono and Azeret Mono have a plain zero by default. Cousine, Kode Mono, Share Tech Mono and Anonymous Pro were seen and not preferred.

## Open items

- Evaluate the Instrument Sans sets `ss03`, `ss04`, `ss05`, `ss08`, `ss09`, `ss10`, `ss12` on real screens (uppercase tickers and headings, numerals, `$`). Keep only the ones that hold up, then subset the official file with just those.
- Compare Commit Mono against JetBrains Mono (official file with `zero`) on a real seed page: 12–13 px, dark mode, muted text colour. Check that the strokes do not look weak.
- Decide which of `cv05`, `cv06`, `cv09`, `cv10`, `ss04` stay on in Commit Mono. Then move to Route B: do the custom download with that selection, subset with `calt,ccmp` only, and record the exact selection above.
- Decide whether to use Instrument Serif at all.
- Check Instrument Sans in dense tables at 12–13 px. If it feels wide, use the wdth axis for a narrower cut.
- Measure the Instrument Sans latin subset. Record the exact package versions that get pinned.

## Source

Font checks on 2026-12-04 against the Fontsource builds: dot shapes measured from the outlines, feature lists read from the font files, subset sizes measured. Commit Mono feature names and download options come from its official site (screenshot from Timothy). Instrument Sans stylistic sets come from its GitHub README.
