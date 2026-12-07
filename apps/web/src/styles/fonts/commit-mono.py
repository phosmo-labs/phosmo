"""Builds commit-mono-400.woff2 and commit-mono-500.woff2 from Fontsource's
latin files, with the chosen alternates baked in.

- On by default: cv02 (alternate g), cv03 (square dots), cv06 (straight-stem
  6 and 9), cv09 (lifted asterisk). Their lookups join a new ccmp feature,
  which browsers always apply (calt can be turned off by letter-spacing), so
  the font needs no font-feature-settings. Lookups run in the font's own
  order whichever feature turns them on, so the text shapes exactly as with
  the features switched on in CSS.
- Cut to printable ASCII plus · and …, with only ccmp and calt (Commit Mono's
  letter fitting): the other alternates and characters are gone.

Run from apps/web (fontTools 4.x with brotli): python3 src/styles/fonts/commit-mono.py
"""

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables import otTables

SRC = "node_modules/@fontsource/commit-mono/files/commit-mono-latin-{}-normal.woff2"
OUT = "src/styles/fonts/commit-mono-{}.woff2"
ALTERNATES = ["cv02", "cv03", "cv06", "cv09"]
UNICODES = "0020-007E,00B7,2026"


def bake(font):
    gsub = font["GSUB"].table
    records = gsub.FeatureList.FeatureRecord
    lookups = sorted(
        {i for r in records if r.FeatureTag in ALTERNATES for i in r.Feature.LookupListIndex}
    )
    feature = otTables.Feature()
    feature.FeatureParams = None
    feature.LookupListIndex = lookups
    feature.LookupCount = len(lookups)
    ccmp = otTables.FeatureRecord()
    ccmp.FeatureTag = "ccmp"
    ccmp.Feature = feature
    # Feature records stay sorted by tag; every language system points at
    # them by index, so remap those indices too.
    ordered = sorted(records + [ccmp], key=lambda r: r.FeatureTag)
    new_index = {id(r): i for i, r in enumerate(ordered)}
    for script in gsub.ScriptList.ScriptRecord:
        systems = [script.Script.DefaultLangSys] + [l.LangSys for l in script.Script.LangSysRecord]
        for lang in filter(None, systems):
            lang.FeatureIndex = sorted(
                [new_index[id(records[i])] for i in lang.FeatureIndex] + [new_index[id(ccmp)]]
            )
            lang.FeatureCount = len(lang.FeatureIndex)
    gsub.FeatureList.FeatureRecord = ordered
    gsub.FeatureList.FeatureCount = len(ordered)


for weight in (400, 500):
    font = TTFont(SRC.format(weight))
    bake(font)
    options = subset.Options()
    options.layout_features = ["ccmp", "calt"]
    options.glyph_names = True
    options.name_IDs = ["*"]
    options.notdef_outline = True
    options.flavor = "woff2"
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=subset.parse_unicodes(UNICODES))
    subsetter.subset(font)
    font.flavor = "woff2"
    font.save(OUT.format(weight))
    print(OUT.format(weight))
