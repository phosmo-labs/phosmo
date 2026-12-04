# Fonts

`commit-mono-400.woff2` and `commit-mono-500.woff2` are subsets of Commit Mono
(SIL OFL 1.1, see `LICENSE-commit-mono.txt`) from `@fontsource/commit-mono`
5.3.0, built per Route A of `docs/design/typography-decision.md`: printable
ASCII plus `·` and `…`, keeping only the layout features in use or under
evaluation. A feature left out here is gone from the file.

```bash
pyftsubset node_modules/@fontsource/commit-mono/files/commit-mono-latin-400-normal.woff2 \
  --unicodes="U+0020-007E,U+00B7,U+2026" \
  --layout-features="calt,ccmp,cv02,cv03,cv05,cv06,cv09,cv10,ss04" \
  --flavor=woff2 --output-file=src/styles/fonts/commit-mono-400.woff2
```

Same for 500. Run from `apps/web` (fontTools 4.x with `brotli`).

Instrument Sans is not copied: `src/styles/fonts.css` loads the latin
variable file straight from `@fontsource-variable/instrument-sans`.

These files are not final. Once the alternates are chosen, both fonts get an
optimisation pass: see "Optimisation pass" in `docs/design/typography-decision.md`.
