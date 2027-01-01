# Fonts

`commit-mono-400.woff2` and `commit-mono-500.woff2` are Commit Mono (SIL OFL
1.1, see `LICENSE-commit-mono.txt`) from `@fontsource/commit-mono` 5.3.0,
with the chosen alternates baked in and cut to printable ASCII plus `·` and
`…`. `commit-mono.py` builds both and lists the alternates. Run from
`apps/web` (fontTools 4.x with `brotli`):

```bash
python3 src/styles/fonts/commit-mono.py
```

`phosmo-sans.woff2` is Zalando Sans (SIL OFL 1.1, see
`LICENSE-zalando-sans.txt`): the latin variable file from
`@fontsource-variable/zalando-sans` 5.3.0 with a 45° flag on the 1, a tabular
0 without its slash and the normal space kept in tabular figures, renamed
because the upstream licence reserves "Zalando". `phosmo-sans.py` builds it and says what it changes.
Run from `apps/web` (fontTools 4.x with `brotli`):

```bash
python3 src/styles/fonts/phosmo-sans.py
```

Then check on `/dev/ui` that only the 1 and the tabular 0 look different: "Phosmo Sans" in
`docs/design/typography-decision.md`.

After rebuilding either font, compare its rendering with the previous file
("Check every cut by rendering" in `docs/design/typography-decision.md`).

`twemoji.woff2` draws the emoji of a token's share picture (`src/server/preview/fonts.ts`); pages use the
visitor's own. It is the unchanged file of `twemoji-colr-font` 15.0.3 (font SIL OFL 1.1, drawings CC BY 4.0,
© Twitter and other contributors: see `LICENSE-twemoji.txt`), copied here because that package is deprecated on npm.
