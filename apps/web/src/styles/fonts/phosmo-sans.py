"""Builds phosmo-sans.woff2: Zalando Sans with three changes, cut to what the
app uses.

- The 1 (and the tabular 1, ¹, ½, ¼) has a 45° flag from the top of its stem,
  in place of a bar at three-quarter height that reads as a step.
- The tabular 0 has no slash: it is the plain 0, centred in the tabular
  width, so it still lines up. Mono (Commit Mono) keeps its slashed zero.
- Tabular figures keep the normal space. Zalando's swaps in a digit-wide one,
  which spreads the words in a table or before a token symbol.
- Cut to weights 400–900 (the app uses 400–700), without the vertical-text
  metrics: 29 KB instead of 38.

Everything else is the Fontsource latin file: every other glyph renders pixel
for pixel the same at 400–900. Run from apps/web (fontTools 4.x with
brotli): python3 src/styles/fonts/phosmo-sans.py
"""

import copy
import math

from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

SRC = "node_modules/@fontsource-variable/zalando-sans/files/zalando-sans-latin-wght-normal.woff2"
OUT = "src/styles/fonts/phosmo-sans.woff2"
# The upstream licence reserves "Zalando", so a changed font takes a new name.
FAMILY = "Phosmo Sans"
R2 = math.sqrt(2)

font = TTFont(SRC)
glyf, gvar = font["glyf"], font["gvar"]


def flag_rect(p, stem, flag):
    """The stem's top-left corner is p[stem]; the flag is a separate bar,
    p[flag] to p[flag + 3]: bottom-left, top-left, top-right, bottom-right.
    It becomes a band of the bar's thickness, from that corner down at 45°
    to where the bar's tip was."""
    sx, top = p[stem]
    bl, tl, tr = p[flag], p[flag + 1], p[flag + 2]
    t = (tl[1] - bl[1]) * R2
    run = sx - bl[0]
    overlap = tr[0] - sx
    q = list(p)
    q[flag] = (bl[0], top - run - t)
    q[flag + 1] = (bl[0], top - run)
    q[flag + 2] = (sx, top)
    q[flag + 3] = (sx + overlap, top - t + overlap)
    return q


def flag_notch(p):
    """¹ is one contour: the flag is a notch in the stem's left side."""
    sx, top = p[5]
    t = (p[3][1] - p[2][1]) * R2
    run = sx - p[2][0]
    q = list(p)
    q[1] = (sx, top - t)
    q[2] = (p[2][0], top - run - t)
    q[3] = (p[2][0], top - run)
    q[4] = ((p[2][0] + sx) / 2, top - run / 2)  # on the top edge
    return q


# ½ and ¼ are built from ¹.
EDITS = {
    "one": lambda p: flag_rect(p, 1, 4),
    "one.tf": lambda p: flag_rect(p, 5, 8),
    "uni00B9": flag_notch,
}

# Every new point is a linear function of the old ones, so the same function,
# with its constants cancelled out, moves each weight's deltas.
for name, move in EDITS.items():
    g = glyf[name]
    coords, ends, _ = g.getCoordinates(glyf)
    n = len(coords)
    zero = move([(0, 0)] * n)
    for var in gvar.variations[name]:
        var.calcInferredDeltas(list(coords) + [(0, 0)] * 4, ends)
        deltas = [d or (0, 0) for d in var.coordinates]
        moved = [(x - zx, y - zy) for (x, y), (zx, zy) in zip(move(deltas[:n]), zero)]
        var.coordinates = [(round(x), round(y)) for x, y in moved] + deltas[n:]
    g.coordinates = type(g.coordinates)([(round(x), round(y)) for x, y in move(list(coords))])
    g.recalcBounds(glyf)

# The tabular 0 is its own glyph, the only slashed one. It takes the plain 0's
# outline and keeps its own width, which is the same at every weight. The plain
# 0 widens with the weight, so half of that comes off each point's delta and
# it stays centred.
hmtx = font["hmtx"]
plain = copy.deepcopy(glyf["zero"])
width = hmtx["zero.tf"][0]
plain.coordinates.translate((round((width - hmtx["zero"][0]) / 2), 0))
plain.recalcBounds(glyf)
points = list(plain.coordinates)
variations = copy.deepcopy(gvar.variations["zero"])
for var in variations:
    widening = (var.coordinates[len(points) + 1] or (0, 0))[0]
    var.calcInferredDeltas(points + [(0, 0), (width, 0), (0, 0), (0, 0)], plain.endPtsOfContours)
    moved = [(round(x - widening / 2), y) for x, y in var.coordinates[: len(points)]]
    var.coordinates = moved + [(0, 0)] * 4
glyf["zero.tf"] = plain
hmtx["zero.tf"] = (width, plain.xMin)
gvar.variations["zero.tf"] = variations

for lookup in font["GSUB"].table.LookupList.Lookup:
    for st in lookup.SubTable:
        mapping = getattr(getattr(st, "ExtSubTable", st), "mapping", None)
        if mapping and mapping.get("space") == "space.tf":
            del mapping["space"]

# Rendering checks against the untouched file decided these cuts:
# - The axis keeps 900 as its end. Ending it at 700 rescales the deltas, and
#   rounding shifts the weights from 500 up.
# - The glyph names stay: Chrome draws small text differently without them,
#   though no outline changes.
font = instancer.instantiateVariableFont(font, {"wght": (400, 900)})
for table in ("vhea", "vmtx"):
    del font[table]

# The names, not the copyright notice (nameID 0), which the licence keeps.
for rec in font["name"].names:
    if rec.nameID != 0:
        text = rec.toUnicode()
        rec.string = text.replace("Zalando Sans", FAMILY).replace(
            "ZalandoSans", FAMILY.replace(" ", "")
        )

font.save(OUT)
print(OUT)
